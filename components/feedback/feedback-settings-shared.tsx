"use client";

import { useAiRoleAvailable } from "@/lib/use-ai-availability";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert01Icon, ArrowDown01Icon } from "@hugeicons/core-free-icons";
import {useEffect, useRef, useState} from "react";
import type {ReactNode} from "react";
import {useLocale, useTranslations} from "next-intl";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import { ColorInput } from "@/components/ui/color-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {defaultLocale} from "@/i18n/config";
import {DEFAULT_BOARD_ACCENT} from "@/lib/feedback/accent";
import {FEEDBACK_LANGUAGES, languageLabel, normalizeLanguage} from "@/lib/feedback/languages";
import type {FeedbackLanguage} from "@/lib/feedback/languages";
import {useProjects} from "@/lib/projects-context";
import {PICKER_FIELD_TRIGGER, SearchMultiSelect} from "@/components/search-select";
import {FieldGroup} from "@/components/ui/field";
import {SettingsGroup, SettingsRow} from "@/components/settings/settings-ui";
import type { SettingsSectionId } from "@/lib/settings-sections";

/**
 * Feedback settings, rendered TWICE: in the Feedback tab
 * project parameters, and in the configuration wizard which has become the
 * entry point ([feedback-setup-wizard.tsx](feedback-setup-wizard.tsx)).
 *
 * Both surfaces show the same switches and write by the same
 * road — copying them down meant accepting that one day one of the two would lie. Gentle
 * module: the page and the wizard only add their layout.
 *
 * What is shared is divided into two forms, depending on what the page does with it:
 *
 * - **rows** (`BoardFeedbackRows`, `BoardAccentRow`) for what, in
 * the page, lives inside a larger card (that of the board, which
 * also carries the public URL and SSO);
 * - **entire cards** (`NumoReviewGroup`, `FeedbackTranslationGroup`)
 * for what already IS a card, master switch included.
 *
 * The `SETTINGS_SECTIONS` anchor is optional and is only passed through the page:
 * two cards mounted at the same time (the page behind, the wizard in front)
 * would pose the same `id` twice in the document, and ⌘K would unroll the
 * mauvaise.
 */

export interface BoardSettings {
  /** The project's public address is on. */
  enabled: boolean;
  /** The address carries the "Feedback" tab. */
  show_feedback: boolean;
  /** Tab keys in display order: "feedback" or a share id. */
  tab_order: string[];
  show_categories: boolean;
  allow_comments: boolean;
  accent_light: string | null;
  accent_dark: string | null;
  token: string;
  sso_secret: string | null;
  sso_configured: boolean;
}

export interface FeedbackSettingsData {
  board: BoardSettings | null;
}

export const feedbackSettingsKey = (projectId: string) =>
  ["feedback-settings", projectId] as const;

export async function feedbackApi<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  });
  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;
  if (!response.ok) throw new Error(data?.error || "error");
  return data as T;
}

export const feedbackSettingsQueryOptions = (projectId: string) => ({
  queryKey: feedbackSettingsKey(projectId),
  queryFn: () => feedbackApi<FeedbackSettingsData>(`/api/projects/${projectId}/feedback/settings`),
});

/**
 * The state of the board and the gestures that write it — for the page as for the
 * wizard. Both ride this hook at the same time; React Query deduplicates on
 * the key, so they read the same board and see each other move.
 */
export function useFeedbackBoardSettings(projectId: string) {
  const queryClient = useQueryClient();
  const settingsPath = `/api/projects/${projectId}/feedback/settings`;
  const key = feedbackSettingsKey(projectId);
  const [busy, setBusy] = useState(false);

  const { data, isPending } = useQuery(feedbackSettingsQueryOptions(projectId));

  /**
   * Optimist (MIN-40): patch it immediately so that the switch follows
   * the finger, then persists; revert + toast to failure.
   *
   * The server's response is written back to the cache — this is what gives the
   * wizard the NEW board (its token, its public URL) just after having
   * activated: the optimistic patch does not know how to invent anything about a board that
   * did not exist yet.
   */
  const patchBoard = async (body: Partial<BoardSettings>): Promise<boolean> => {
    const previous = queryClient.getQueryData<FeedbackSettingsData>(key);
    queryClient.setQueryData<FeedbackSettingsData>(key, (old) =>
      old && old.board ? { ...old, board: { ...old.board, ...body } } : old,
    );
    try {
      const fresh = await feedbackApi<FeedbackSettingsData>(settingsPath, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      queryClient.setQueryData(key, fresh);
      // The feedback list carries `board_enabled`, which decides whether a
      // post can be made public: a list read before the switch would keep
      // refusing it until its cache expires.
      if ("enabled" in body || "show_feedback" in body) void queryClient.invalidateQueries({ queryKey: ["feedback", projectId] });
      return true;
    } catch (e) {
      queryClient.setQueryData(key, previous);
      toast.error((e as Error).message);
      return false;
    }
  };

  // Accent (MIN-59): picker `ColorInput` emits continuously during drag. We
  // patch the cache right away (the swatch follows the finger) but we debounce
  // the network call so as not to spam the DB. Failed → resync from server.
  const accentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const patchBoardDebounced = (body: Partial<BoardSettings>) => {
    queryClient.setQueryData<FeedbackSettingsData>(key, (old) =>
      old && old.board ? { ...old, board: { ...old.board, ...body } } : old,
    );
    if (accentTimer.current) clearTimeout(accentTimer.current);
    accentTimer.current = setTimeout(() => {
      feedbackApi(settingsPath, {
        method: "PATCH",
        body: JSON.stringify(body),
      }).catch((e) => {
        toast.error((e as Error).message);
        void queryClient.invalidateQueries({ queryKey: key });
      });
    }, 350);
  };

  /** Actions that are not simple toggles (SSO secret): spinner. */
  const post = async (action: string): Promise<boolean> => {
    setBusy(true);
    try {
      await feedbackApi(settingsPath, {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      await queryClient.invalidateQueries({ queryKey: key });
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  return {
    board: data?.board ?? null,
    isPending,
    busy,
    patchBoard,
    patchBoardDebounced,
    post,
  };
}

/**
 * The body of a settings card, without its header — the form the settings take
 * stored in the wizard, where the step title already says what they are adjusting.
 * The `FieldGroup` is not decorative: it carries the container query
 * of which the `responsive` rows live.
 */
export function SettingsRows({ children }: { children: ReactNode }) {
  return (
    <FieldGroup className="divide-y divide-border rounded-xl border border-border bg-card px-4">
      {children}
    </FieldGroup>
  );
}

/**
 * What the feedback tab of the collaboration board lets the public do and
 * see: comments first (a word, not a display), then the categories. Two rows,
 * placed in a settings card (page) or in `SettingsRows` (wizard).
 *
 * Which shared views and pages sit next to "Feedback" is not decided here:
 * each link says so itself, in the Sharing settings and in its own dialog.
 */
export function BoardFeedbackRows({
  board,
  isOwner,
  onPatch,
}: {
  board: BoardSettings;
  isOwner: boolean;
  onPatch: (body: Partial<BoardSettings>) => void | Promise<unknown>;
}) {
  const t = useTranslations("Settings");
  return (
    <>
      {/* Public Comments (MIN-196) — the only row on the board that opens a
          WORD and not a display: it therefore comes before those which regulate
          what we show. When off, the thread already written remains readable; this is what
          que dit son hint. */}
      <SettingsRow
        label={t("feedbackAllowComments")}
        hint={t("feedbackAllowCommentsDesc")}
        control={
          <Switch
            checked={board.allow_comments}
            disabled={!isOwner}
            onCheckedChange={(v) => void onPatch({ allow_comments: v })}
            aria-label={t("feedbackAllowComments")}
          />
        }
      />

      {/* Categories of posts on the public board (MIN-52) — off by default:
          the categories remain internal to the team dashboard. */}
      <SettingsRow
        label={t("feedbackShowCategories")}
        hint={t("feedbackShowCategoriesDesc")}
        control={
          <Switch
            checked={board.show_categories}
            disabled={!isOwner}
            onCheckedChange={(v) => void onPatch({ show_categories: v })}
            aria-label={t("feedbackShowCategories")}
          />
        }
      />
    </>
  );
}

/** Board accent color (MIN-59): optional switch that reveals two
 * `ColorInput` (light/dark). Off = accents null → minddy blue by default.
 * Enable boots both colors on the default to give a starting point. */
export function BoardAccentRow({
  board,
  isOwner,
  onToggle,
  onColorChange,
}: {
  board: BoardSettings;
  isOwner: boolean;
  onToggle: (body: Partial<BoardSettings>) => void | Promise<unknown>;
  onColorChange: (body: Partial<BoardSettings>) => void;
}) {
  const t = useTranslations("Settings");
  const custom = board.accent_light !== null || board.accent_dark !== null;

  return (
    <SettingsRow
      label={t("feedbackAccentTitle")}
      hint={t("feedbackAccentDesc")}
      control={
        <Switch
          checked={custom}
          disabled={!isOwner}
          aria-label={t("feedbackAccentTitle")}
          onCheckedChange={(v) =>
            void onToggle(
              v
                ? {
                    accent_light: board.accent_light ?? DEFAULT_BOARD_ACCENT,
                    accent_dark: board.accent_dark ?? DEFAULT_BOARD_ACCENT,
                  }
                : { accent_light: null, accent_dark: null },
            )
          }
        />
      }
    >
      {custom && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t("feedbackAccentLight")}
            </span>
            <ColorInput
              value={board.accent_light ?? DEFAULT_BOARD_ACCENT}
              onChange={(next) => onColorChange({ accent_light: next })}
              label={t("feedbackAccentLight")}
              disabled={!isOwner}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t("feedbackAccentDark")}
            </span>
            <ColorInput
              value={board.accent_dark ?? DEFAULT_BOARD_ACCENT}
              onChange={(next) => onColorChange({ accent_dark: next })}
              label={t("feedbackAccentDark")}
              disabled={!isOwner}
            />
          </div>
        </div>
      )}
    </SettingsRow>
  );
}

/**
 * Review by Numo — the step that categorizes, filters and moderates every feedback before
 * publication. Two switches, on the project (not on the board: the review
 * also covers API and internal input).
 *
 * The second only exists as long as the first is armed: it only responds to
 * question “what if the AI ​​budget is exhausted?” ". Disarming the review is possible
 * but not recommended, hence the warning in clear rather than simple wording.
 */
export function NumoReviewGroup({
  projectId,
  isOwner,
  anchor,
}: {
  projectId: string;
  isOwner: boolean;
  anchor?: SettingsSectionId;
}) {
  const t = useTranslations("Settings");
  const { projects, updateProject } = useProjects();
  const project = projects.find((p) => p.id === projectId);

  // Local mirroring so that the switches follow the finger, then reconciliation
  // from the project (refetch) — the SmartAssignSection pattern.
  const [reviewOn, setReviewOn] = useState(
    project?.feedback_review_enabled !== false,
  );
  const [skipOn, setSkipOn] = useState(
    project?.feedback_review_skip_over_budget === true,
  );
  useEffect(() => {
    if (!project) return;
    setReviewOn(project.feedback_review_enabled !== false);
    setSkipOn(project.feedback_review_skip_over_budget === true);
  }, [project]);
  // Numo's review is AI: no card without it (MIN-851). It needs the LLM and
  // the embeddings of the duplicate search; without both the server skips it.
  const hasLlm = useAiRoleAvailable("llm");
  const hasEmbedding = useAiRoleAvailable("embedding");
  const hasAi = hasLlm && hasEmbedding;

  if (!project || !hasAi) return null;

  const patch = async (
    field: "feedback_review_enabled" | "feedback_review_skip_over_budget",
    next: boolean,
    revert: (value: boolean) => void,
  ) => {
    revert(next);
    try {
      await updateProject(projectId, { [field]: next });
    } catch (e) {
      revert(!next);
      toast.error((e as Error).message);
    }
  };

  return (
    <SettingsGroup
      anchor={anchor}
      title={t("feedbackReviewTitle")}
      help={t("feedbackReviewHelp")}
      action={
        <Switch
          checked={reviewOn}
          disabled={!isOwner}
          onCheckedChange={(v) =>
            void patch("feedback_review_enabled", v, setReviewOn)
          }
          aria-label={t("feedbackReviewTitle")}
        />
      }
    >
      {!reviewOn && (
        <div className="py-3.5">
          <p className="flex items-start gap-2 text-xs leading-relaxed text-amber-600 dark:text-amber-500">
            <HugeiconsIcon icon={Alert01Icon} className="mt-0.5 size-3.5 shrink-0" />
            {t("feedbackReviewOffWarning")}
          </p>
        </div>
      )}
      {reviewOn && (
        <SettingsRow
          label={t("feedbackReviewSkipLabel")}
          hint={t("feedbackReviewSkipDesc")}
          control={
            <Switch
              checked={skipOn}
              disabled={!isOwner}
              onCheckedChange={(v) =>
                void patch("feedback_review_skip_over_budget", v, setSkipOn)
              }
              aria-label={t("feedbackReviewSkipLabel")}
            />
          }
        />
      )}
    </SettingsGroup>
  );
}

/**
 * Automatic translation of feedback (in the same pass as the review).
 *
 * Two settings, and a third which is not one:
 *
 * - **the language of the team** — the one we translate into. It is sown
 * when creating the project with the language of the creator's interface, because
 * that this is the only moment where we can read it: the app holds it in a
 * cookie, never on the account, and a review pass that runs for three days
 * later would have no way of finding her;
 * - **languages ​​that we read without help** — a French team does not need
 *   have the English translated for it;
 * - the language of the team itself, which is in the second automatic list and
 * is therefore not offered: we do not translate into our own language, and
 * offering the box would suggest that we can ask for the opposite.
 */
export function FeedbackTranslationGroup({
  projectId,
  isOwner,
  anchor,
}: {
  projectId: string;
  isOwner: boolean;
  anchor?: SettingsSectionId;
}) {
  const t = useTranslations("Settings");
  const locale = useLocale();
  const { projects, updateProject } = useProjects();
  const project = projects.find((p) => p.id === projectId);

  // Local mirror so that the switch follows the finger, then reconciliation from
  // the project — the `NumoReviewGroup` pattern just above.
  const [on, setOn] = useState(project?.feedback_translate_enabled !== false);
  useEffect(() => {
    if (project) setOn(project.feedback_translate_enabled !== false);
  }, [project]);
  // Translation is AI, done by the review pass: no card without the AI that
  // pass needs (MIN-851).
  const hasLlm = useAiRoleAvailable("llm");
  const hasEmbedding = useAiRoleAvailable("embedding");
  const hasAi = hasLlm && hasEmbedding;

  if (!project || !hasAi) return null;

  // NULL in base = never entered: the review falls back to the local by
  // default of the app, and the selector therefore shows the same thing as it.
  const teamLanguage =
    normalizeLanguage(project.feedback_team_language) ??
    normalizeLanguage(project.ai_language) ??
    (normalizeLanguage(defaultLocale) as FeedbackLanguage);
  const skipped = new Set(
    (project.feedback_no_translate_languages ?? [])
      .map(normalizeLanguage)
      .filter((code): code is FeedbackLanguage => code !== null),
  );

  const patch = async (input: Parameters<typeof updateProject>[1]) => {
    try {
      await updateProject(projectId, input);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const selectedSkip = FEEDBACK_LANGUAGES.filter(
    (code) => code !== teamLanguage && skipped.has(code),
  );

  const label = (code: string) => languageLabel(code, locale);
  // Two surfaces can mount this card at the same time (the page behind, the
  // wizard in front): a hard `id` would do the same thing twice in the document,
  // and the selector label would point to the wrong field.
  const selectId = `feedback-team-language-${anchor ?? "wizard"}`;

  return (
    <SettingsGroup
      anchor={anchor}
      title={t("feedbackTranslationTitle")}
      help={t("feedbackTranslationHelp")}
      action={
        <Switch
          checked={on}
          disabled={!isOwner}
          onCheckedChange={(v) => {
            setOn(v);
            void patch({ feedback_translate_enabled: v }).catch(() =>
              setOn(!v),
            );
          }}
          aria-label={t("feedbackTranslationTitle")}
        />
      }
    >
      {on && (
        <>
          {/* The settings selector, that of the interface language just
              next to it in the account — same control, same width. */}
          <SettingsRow
            htmlFor={selectId}
            label={t("feedbackTeamLanguageLabel")}
            hint={t("feedbackTeamLanguageDesc")}
            control={
              <Select
                value={teamLanguage}
                disabled={!isOwner}
                onValueChange={(value) =>
                  void patch({ feedback_team_language: value })
                }
              >
                <SelectTrigger id={selectId} className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FEEDBACK_LANGUAGES.map((code) => (
                    <SelectItem key={code} value={code}>
                      {label(code)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />
          {/* Multiple choice: the searchable combobox of the app (that of
              categories of a ticket), and not a grid of boxes — fourteen
              check boxes in a row of settings make a wall that we
              looks around instead of looking for a tongue.
              The language of the team is not there: it is automatically excluded, and
              l'offrir laisserait croire qu'on peut demander l'inverse. */}
          <SettingsRow
            label={t("feedbackNoTranslateLabel")}
            hint={t("feedbackNoTranslateDesc")}
            control={
              <SearchMultiSelect
                values={[...skipped]}
                onChange={(codes) =>
                  void patch({ feedback_no_translate_languages: codes })
                }
                options={FEEDBACK_LANGUAGES.filter(
                  (code) => code !== teamLanguage,
                ).map((code) => ({ value: code, label: label(code) }))}
                align="end"
                searchPlaceholder={t("feedbackNoTranslateSearch")}
                trigger={
                  <button
                    type="button"
                    disabled={!isOwner}
                    aria-label={t("feedbackNoTranslateLabel")}
                    className={cn(
                      PICKER_FIELD_TRIGGER,
                      "w-48 disabled:pointer-events-none disabled:opacity-50",
                    )}
                  >
                    <span className="min-w-0 truncate">
                      {selectedSkip.length === 0
                        ? t("feedbackNoTranslateNone")
                        : selectedSkip.length === 1
                          ? label(selectedSkip[0])
                          : t("feedbackNoTranslateCount", {
                              count: selectedSkip.length,
                            })}
                    </span>
                    <HugeiconsIcon icon={ArrowDown01Icon} className="size-4 shrink-0 text-muted-foreground" />
                  </button>
                }
              />
            }
          />
        </>
      )}
    </SettingsGroup>
  );
}
