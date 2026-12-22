import "server-only";
import {
  ASSISTANT_MENTION_TYPES,
  ASSISTANT_PINNED_KINDS,
  ASSISTANT_SELECTED_ITEM_KINDS,
  CLIENT_NUMO_INTENT_SOURCES,
  NUMO_INTENT_ACTIONS,
  type AssistantChatRequest,
  type AssistantMention,
  type AssistantPageContext,
  type AssistantPinnedContext,
  type AssistantSelectedItem,
  type AssistantSelectedItemKind,
} from "@/lib/assistant-types";
import { parseSelfHostingHelpContext } from "@/lib/self-hosting-help-context";
import { normalizeSelectionText } from "@/lib/assistant-selection";
import { supportedLocaleForTag } from "@/i18n/config";

function isOneOf<T extends string>(values: readonly T[], value: unknown): value is T {
  return (values as readonly unknown[]).includes(value);
}

/** The voluntary entry provenance a client may send. */
export function parseNumoIntent(raw: unknown): AssistantChatRequest["intent"] {
  if (!raw || typeof raw !== "object") return undefined;
  const { source, action } = raw as Record<string, unknown>;
  if (!isOneOf(CLIENT_NUMO_INTENT_SOURCES, source) || !isOneOf(NUMO_INTENT_ACTIONS, action)) return undefined;
  return { source, action };
}

/** Validate the untrusted client-sent page context (prompt-only trust: every
 *  write it could lead to is access-gated in executeTool / lib/server). */
export function parsePageContext(raw: unknown): AssistantPageContext | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (obj.documentation && typeof obj.documentation === "object") {
    const documentation = obj.documentation as Record<string, unknown>;
    const locale = typeof documentation.locale === "string" ? supportedLocaleForTag(documentation.locale) : null;
    const selfHosting = documentation.selfHosting === undefined ? undefined : parseSelfHostingHelpContext(documentation.selfHosting);
    if (selfHosting === null) return null;
    if (locale && (documentation.articleId === null || typeof documentation.articleId === "string" && /^[a-z0-9-]{1,100}$/.test(documentation.articleId))) {
      return { documentation: { articleId: documentation.articleId as string | null, locale, ...(selfHosting ? { selfHosting } : {}) } };
    }
  }
  const pick = (key: string): string | undefined =>
    typeof obj[key] === "string" && (obj[key] as string).length <= 500
      ? (obj[key] as string)
      : undefined;
  // Bulk selection: a board hands over up to a few dozen tickets. Same string
  // budget per entry, and a hard cap so a forged payload can't bloat the prompt.
  const pickList = (key: string): string[] | undefined => {
    const raw = obj[key];
    if (!Array.isArray(raw)) return undefined;
    const list = raw
      .filter((v): v is string => typeof v === "string" && v.length <= 500)
      .slice(0, 50);
    return list.length > 0 ? list : undefined;
  };
  // Context pinned by hand (the composer's @ button): a few entries with
  // short labels. The ids are only quoted in the prompt; each tool reads
  // through the user's RLS, so nothing opens here.
  const pinned = ((): AssistantPinnedContext[] | undefined => {
    if (!Array.isArray(obj.pinned)) return undefined;
    const list = obj.pinned
      .filter((v): v is Record<string, unknown> => !!v && typeof v === "object")
      .filter(
        (v) =>
          isOneOf(ASSISTANT_PINNED_KINDS, v.kind) &&
          typeof v.id === "string" &&
          v.id.length <= 100 &&
          typeof v.label === "string" &&
          v.label.length <= 200,
      )
      .slice(0, 20)
      .map((v) => ({
        kind: v.kind as AssistantPinnedContext["kind"],
        id: v.id as string,
        label: v.label as string,
        ...(typeof v.projectId === "string" && v.projectId.length <= 100 ? { projectId: v.projectId } : {}),
        ...(typeof v.detail === "string" && v.detail.length <= 500
          ? { detail: v.detail }
          : {}),
        ...(typeof v.avatarSeed === "string" && v.avatarSeed.length <= 100
          ? { avatarSeed: v.avatarSeed }
          : {}),
        ...(typeof v.color === "string" && v.color.length <= 32
          ? { color: v.color }
          : {}),
        ...(typeof v.icon === "string" && v.icon.length <= 32
          ? { icon: v.icon }
          : {}),
      }));
    return list.length > 0 ? list : undefined;
  })();

  // Records selected together on a list surface (MIN-873): one kind, the
  // same cap as a board's ticket selection. Only quoted in the prompt; every
  // tool re-checks access.
  const selectedItems = ((): AssistantSelectedItem[] | undefined => {
    if (!Array.isArray(obj.selectedItems)) return undefined;
    const list = obj.selectedItems
      .filter((v): v is Record<string, unknown> => !!v && typeof v === "object")
      .filter(
        (v) =>
          isOneOf(ASSISTANT_SELECTED_ITEM_KINDS, v.kind) &&
          typeof v.id === "string" &&
          v.id.length <= 100 &&
          typeof v.label === "string" &&
          v.label.length <= 500,
      )
      .slice(0, 50)
      .map((v) => ({
        kind: v.kind as AssistantSelectedItemKind,
        id: v.id as string,
        label: v.label as string,
      }));
    const kind = list[0]?.kind;
    const sameKind = list.filter((item) => item.kind === kind);
    return sameKind.length > 0 ? sameKind : undefined;
  })();

  const ctx: AssistantPageContext = {
    projectId: pick("projectId"),
    inbox: obj.inbox === true ? true : undefined,
    settings:
      obj.settings === "account" || obj.settings === "project"
        ? obj.settings
        : undefined,
    admin:
      obj.admin === "accounts" || obj.admin === "costs" || obj.admin === "ai" || obj.admin === "instance"
        || obj.admin === "variables"
        ? obj.admin
        // A page opened before the Models tab became AI (MIN-852).
        : obj.admin === "models" ? "ai" : undefined,
    pinned,
    onglet: obj.onglet === "my" || obj.onglet === "all" ? obj.onglet : undefined,
    issueId: pick("issueId"),
    issueIds: pickList("issueIds"),
    issueIdentifiers: pickList("issueIdentifiers"),
    issueTitles: pickList("issueTitles"),
    issueIdentifier: pick("issueIdentifier"),
    issueTitle: pick("issueTitle"),
    prNumber:
      typeof obj.prNumber === "number" && Number.isInteger(obj.prNumber) && obj.prNumber >= 0
        ? obj.prNumber
        : undefined,
    prState: pick("prState"),
    objectiveId: pick("objectiveId"),
    objectiveName: pick("objectiveName"),
    objectiveColor: pick("objectiveColor"),
    feedbackId: pick("feedbackId"),
    feedbackTitle: pick("feedbackTitle"),
    routineId: pick("routineId"),
    routineTitle: pick("routineTitle"),
    codeSessionId: pick("codeSessionId"),
    codeSessionTitle: pick("codeSessionTitle"),
    newRoutine: obj.newRoutine === true ? true : undefined,
    viewId: pick("viewId"),
    viewName: pick("viewName"),
    cycleId: pick("cycleId"),
    cycleLabel: pick("cycleLabel"),
    pageId: pick("pageId"),
    pageTitle: pick("pageTitle"),
    pageIcon: pick("pageIcon"),
    selectedItems,
    pullRequestId: pick("pullRequestId"),
    prHeadRef: pick("prHeadRef"),
    prBaseRef: pick("prBaseRef"),
    // A quoted editor selection: normalized and capped again here, whatever
    // the client did. It is only quoted in the prompt, as data.
    selection: ((): AssistantPageContext["selection"] => {
      const raw = obj.selection;
      if (!raw || typeof raw !== "object") return undefined;
      const text = normalizeSelectionText((raw as Record<string, unknown>).text);
      return text ? { text } : undefined;
    })(),
  };
  const hasAnything = Object.values(ctx).some((v) => v !== undefined);
  return hasAnything ? ctx : null;
}

/** The "@" mentions written in the message, resolved by the client. Trusted
 * like the page context: they only name things, never grant access. */
export function parseMentions(raw: unknown): AssistantMention[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((v): v is Record<string, unknown> => !!v && typeof v === "object")
    .filter(
      (v) =>
        isOneOf(ASSISTANT_MENTION_TYPES, v.type) &&
        typeof v.id === "string" &&
        v.id.length <= 100 &&
        typeof v.label === "string" &&
        v.label.length > 0 &&
        v.label.length <= 200,
    )
    .slice(0, 20)
    .map((v) => ({
      type: v.type as AssistantMention["type"],
      id: v.id as string,
      label: v.label as string,
      ...(typeof v.projectId === "string" && v.projectId.length <= 100 ? { projectId: v.projectId } : {}),
      ...(typeof v.avatarSeed === "string" && v.avatarSeed.length <= 100
        ? { avatarSeed: v.avatarSeed }
        : {}),
      ...(typeof v.color === "string" && v.color.length <= 32
        ? { color: v.color }
        : {}),
      ...(typeof v.icon === "string" && v.icon.length <= 32
        ? { icon: v.icon }
        : {}),
    }));
}
