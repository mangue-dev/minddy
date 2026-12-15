"use client";

import { PageHeading } from "@/components/page-heading";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, Cancel01Icon, Clock01Icon, PencilEdit02Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ReauthDialog, SaveError, useGuardedWrite } from "@/components/admin/admin-guarded-write";
import {
  RestartButton,
  RestartFallback,
  ServiceLink,
  StateMark,
  useInstanceOperations,
  variableRowId,
  type InstanceOperations,
} from "@/components/admin/admin-instance-status";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import type { MessageKey } from "@/lib/i18n-keys";
import { INSTANCE_VARIABLE_THEMES, adminListIncludes, type InstanceVariableTheme } from "@/lib/instance-variables";
import { ADMIN_SECTIONS, adminSectionAnchor } from "@/lib/admin-sections";
import { themeCapabilities, variableThemeAnchor } from "@/lib/admin-tabs";
import type { CapabilityStatus } from "@/lib/capabilities";
import { useAdminCapabilities } from "@/lib/use-admin-capabilities";
import { isImeComposing } from "@/lib/keyboard/ime";
import { useSecondFactorWaived } from "@/lib/use-mfa-status";

/**
 * `/admin` → “Variables” (MIN-1185, formerly a section of the Instance tab):
 * the instance variables an administrator overrides from here, grouped by the
 * service they configure (MIN-847). Each group's header says whether its
 * service works, and an incomplete one names the variables it misses.
 *
 * A value set here WINS over the environment file; removing it brings the
 * file value back. Secrets are never sent back to the browser, only their
 * last characters. The variables exist only on a self-hosted instance whose
 * environment file sets `MINDDY_CONFIG_OVERRIDES=1`; without it, the tab says
 * how to turn editing on and still shows each service's state. Every request
 * is checked again on the server.
 */

type AdminKey = MessageKey<"Admin">;

/**
 * Whether this `ADMIN_EMAILS` value would lock the signed-in administrator
 * out. An administrator by role keeps access whatever the list says, as on
 * the server (lib/server/instance-variables.ts); everyone else must stay in
 * it. Checked before saving so a typo in one's own address never reaches the
 * server.
 */
function useLocksSelfOut(): (list: string | null) => boolean {
  const { user } = useAuth();
  return useCallback((list) => {
    if ((user?.app_metadata as { role?: string } | undefined)?.role === "admin") return false;
    return !adminListIncludes(list, user?.email);
  }, [user]);
}

/**
 * A variable's help text. On the desktop app's local instance, administrators
 * need no second factor (MIN-1164), so the administrator addresses' help says
 * nothing about one.
 */
function useVariableDescription(): (key: string) => string {
  const t = useTranslations("Admin");
  const waived = useSecondFactorWaived();
  return useCallback((key) => waived && key === "ADMIN_EMAILS"
    ? t("instance.adminEmailsLocalDesc")
    : t(`instance.vars.${key}.desc` as AdminKey), [t, waived]);
}

/** Case- and accent-insensitive, so « adresse » finds « Adresses ». */
function normalizeSearch(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export interface VariableView {
  key: string;
  theme: InstanceVariableTheme;
  kind: "secret" | "text" | "url" | "email" | "emailList" | "choice" | "boolean";
  applies: "live" | "restart";
  choices?: string[];
  multiline?: boolean;
  sensitive?: boolean;
  source: "database" | "file" | "both" | "unset";
  value: string | null;
  fileValue: string | null;
  history: Array<{ index: number; action: "set" | "clear" | "rollback"; actorName: string | null; at: string; value: string | null }>;
}

async function call(method: "PATCH" | "DELETE" | "POST", body: Record<string, unknown>): Promise<void> {
  const url = method === "DELETE"
    ? `/api/admin/instance-variables?key=${encodeURIComponent(String(body.key))}`
    : "/api/admin/instance-variables";
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(method === "DELETE" ? {} : { body: JSON.stringify(body) }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { code?: string; error?: string } | null;
    throw new SaveError(data?.code ?? null, data?.error ?? `HTTP ${res.status}`);
  }
}

/** Writes one instance variable (MIN-1167 writes several from the onboarding). */
export function writeInstanceVariable(key: string, value: string): Promise<void> {
  return call("PATCH", { key, value });
}

export const INSTANCE_VARIABLE_ERROR_KEYS: Record<string, AdminKey> = {
  invalid: "instance.errors.invalid",
  invalid_email: "instance.errors.invalid_email",
  invalid_url: "instance.errors.invalid_url",
  invalid_choice: "instance.errors.invalid_choice",
  too_short: "instance.errors.too_short",
  empty: "instance.errors.empty",
  not_overridable: "instance.errors.not_overridable",
  disabled: "instance.errors.disabled",
  cannot_remove_self: "instance.errors.cannot_remove_self",
  no_such_version: "instance.errors.no_such_version",
};

export const INSTANCE_VARIABLES_QUERY_KEY = ["admin", "instance-variables"] as const;

/** The instance variables, read only where they can be overridden. */
export function useInstanceVariablesQuery(enabled: boolean): UseQueryResult<VariableView[]> {
  return useQuery({
    queryKey: INSTANCE_VARIABLES_QUERY_KEY,
    queryFn: async (): Promise<VariableView[]> => {
      const res = await fetch("/api/admin/instance-variables", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return ((await res.json()) as { variables: VariableView[] }).variables;
    },
    staleTime: 60 * 1000,
    enabled,
  });
}

export function AdminVariablesDashboard() {
  const t = useTranslations("Admin");
  const { instanceOverrides, statuses } = useAdminCapabilities();
  const ops = useInstanceOperations();
  const variablesQuery = useInstanceVariablesQuery(instanceOverrides);

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        as="h2"
        title={t("tabs.variables")}
        description={statuses && !instanceOverrides ? undefined : t("instance.subtitle")}
      />
      {!statuses ? (
        <Skeleton className="h-40 rounded-xl" />
      ) : instanceOverrides ? (
        <InstanceVariables variablesQuery={variablesQuery} ops={ops} />
      ) : (
        <ServicesWithoutVariables />
      )}
    </div>
  );
}

/**
 * The features of a group that do not work, in its header: an incomplete one
 * needs attention, an off one says why its variables are unset. A feature
 * that works shows nothing.
 */
function ThemeStates({ theme }: { theme: InstanceVariableTheme }) {
  const t = useTranslations("Admin");
  const { statuses } = useAdminCapabilities();
  const entries = themeCapabilities(theme)
    .map((id) => statuses?.[id])
    .filter((entry): entry is CapabilityStatus & { state: "incomplete" | "disabled" } =>
      entry?.state === "incomplete" || entry?.state === "disabled");
  if (entries.length === 0) return null;
  return (
    <span className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
      {entries.map((entry) => (
        <StateMark
          key={entry.id}
          tone={entry.state === "incomplete" ? "warn" : "ok"}
          label={t("health.featureStateOf", {
            feature: t(`health.capabilities.${entry.id}`),
            state: t(`health.featureState.${entry.state}`),
          })}
        />
      ))}
    </span>
  );
}

/**
 * What an incomplete service of the group misses, first in its group: each
 * variable the tab edits links to its row.
 */
function MissingRows({ theme, variableKeys }: { theme: InstanceVariableTheme; variableKeys: ReadonlySet<string> }) {
  const t = useTranslations("Admin");
  const { statuses } = useAdminCapabilities();
  const incomplete = themeCapabilities(theme)
    .map((id) => statuses?.[id])
    .filter((entry): entry is CapabilityStatus => entry?.state === "incomplete");
  return incomplete.map((entry) => {
    const feature = t(`health.capabilities.${entry.id}`);
    return (
      <SettingsRow
        key={entry.id}
        label={entry.missing.length > 0 ? t("health.featureIncomplete", { feature }) : feature}
        orientation="vertical"
      >
        {entry.missing.length > 0 ? (
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            {entry.missing.map((key) => variableKeys.has(key) ? (
              <a
                key={key}
                href={`#${variableRowId(key)}`}
                className="rounded font-mono text-foreground underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById(variableRowId(key))?.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
              >
                {key}
              </a>
            ) : (
              <code key={key} className="font-mono text-foreground/80">{key}</code>
            ))}
          </span>
        ) : (
          <span className="select-text text-xs text-muted-foreground">{entry.diagnostic}</span>
        )}
      </SettingsRow>
    );
  });
}

/** The themes that configure a service: what the tab shows without variables. */
const SERVICE_THEMES = INSTANCE_VARIABLE_THEMES.filter((theme) => themeCapabilities(theme).length > 0);

/**
 * Editing is off: how to turn it on, then each feature that needs attention
 * or is off, in its group, with what to set in the configuration file
 * (MIN-1185). The features that work are listed in the Instance tab.
 */
function ServicesWithoutVariables() {
  const t = useTranslations("Admin");
  const tCapabilities = useTranslations("Capabilities");
  const { statuses } = useAdminCapabilities();
  return (
    <>
      <SettingsGroup id={adminSectionAnchor(ADMIN_SECTIONS.instanceVariables)} title={t("health.variablesOff")} variant="block">
        <p className="text-sm text-muted-foreground">{t("health.variablesOffHint")}</p>
      </SettingsGroup>
      {SERVICE_THEMES.map((theme) => {
        const pending = themeCapabilities(theme)
          .map((id) => statuses?.[id])
          .filter((entry): entry is CapabilityStatus => !!entry && !entry.configured);
        if (pending.length === 0) return null;
        return (
          <SettingsGroup
            key={theme}
            id={variableThemeAnchor(theme)}
            title={t(`instance.themes.${theme}.title`)}
            help={t(`instance.themes.${theme}.desc`)}
          >
            <MissingRows theme={theme} variableKeys={NO_KEYS} />
            {pending.filter((entry) => entry.state === "disabled").map((entry) => (
              <SettingsRow
                key={entry.id}
                label={t(`health.capabilities.${entry.id}`)}
                control={<ServiceLink id={entry.id}>{tCapabilities("howToEnable")}</ServiceLink>}
              />
            ))}
          </SettingsGroup>
        );
      })}
    </>
  );
}

const NO_KEYS: ReadonlySet<string> = new Set();

function InstanceVariables({
  variablesQuery,
  ops,
}: {
  variablesQuery: UseQueryResult<VariableView[]>;
  ops: InstanceOperations;
}) {
  const t = useTranslations("Admin");
  const queryClient = useQueryClient();
  const [restartNeeded, setRestartNeeded] = useState(false);
  const [query, setQuery] = useState("");
  const { run, reauth, closeReauth } = useGuardedWrite(INSTANCE_VARIABLE_ERROR_KEYS);
  const variables = variablesQuery.data ?? null;
  const failed = variablesQuery.isError;
  const variableKeys = useMemo(() => new Set((variables ?? []).map((variable) => variable.key)), [variables]);
  // A link to a group or a row (from the Instance tab, or one of an earlier
  // release) lands on it once the variables are there.
  const loaded = variables !== null;
  useEffect(() => {
    if (!loaded || !window.location.hash) return;
    document.getElementById(decodeURIComponent(window.location.hash.slice(1)))
      ?.scrollIntoView({ block: "center" });
  }, [loaded]);
  // Resolves once the refetch has landed, so a write is reported done only
  // when the list shows it.
  const load = useCallback(
    () => queryClient.invalidateQueries({ queryKey: INSTANCE_VARIABLES_QUERY_KEY }),
    [queryClient],
  );

  const describe = useVariableDescription();
  // A variable matches by its name, its label, its help or its theme.
  const byTheme = useMemo(() => {
    const needle = normalizeSearch(query.trim());
    const map = new Map<InstanceVariableTheme, VariableView[]>();
    for (const variable of variables ?? []) {
      if (needle) {
        const haystack = normalizeSearch([
          variable.key,
          t(`instance.vars.${variable.key}.label` as AdminKey),
          describe(variable.key),
          t(`instance.themes.${variable.theme}.title`),
        ].join(" "));
        if (!haystack.includes(needle)) continue;
      }
      map.set(variable.theme, [...(map.get(variable.theme) ?? []), variable]);
    }
    return map;
  }, [describe, query, t, variables]);

  const write = useCallback(async (variable: VariableView, perform: () => Promise<void>, success: string) => {
    const done = await run(async () => {
      await perform();
      await load();
      if (variable.applies === "restart") setRestartNeeded(true);
    }, success);
    return done;
  }, [load, run]);

  return (
    <>
      <div id={adminSectionAnchor(ADMIN_SECTIONS.instanceVariables)} className="relative max-w-sm scroll-mt-20 rounded-lg">
        <HugeiconsIcon icon={Search01Icon} className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && query) {
              event.preventDefault();
              setQuery("");
            }
          }}
          placeholder={t("instance.searchPlaceholder")}
          aria-label={t("instance.searchPlaceholder")}
          autoComplete="off"
          className="pr-8 pl-8 [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <AppTooltip label={t("instance.clearSearch")}>
            <button type="button" onClick={() => setQuery("")} aria-label={t("instance.clearSearch")}
              className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <HugeiconsIcon icon={Cancel01Icon} className="size-3.5" />
            </button>
          </AppTooltip>
        ) : null}
      </div>

      {restartNeeded ? <RestartNotice ops={ops} /> : null}

      {failed ? (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {t("instance.loadError")}
        </div>
      ) : variables === null ? (
        <div className="space-y-4">
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
        </div>
      ) : byTheme.size === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          {t("instance.searchEmpty", { query: query.trim() })}
        </p>
      ) : (
        INSTANCE_VARIABLE_THEMES.filter((theme) => byTheme.has(theme)).map((theme) => (
          <SettingsGroup
            key={theme}
            id={variableThemeAnchor(theme)}
            title={t(`instance.themes.${theme}.title`)}
            help={t(`instance.themes.${theme}.desc`)}
            action={<ThemeStates theme={theme} />}
          >
            {query.trim() ? null : <MissingRows theme={theme} variableKeys={variableKeys} />}
            {byTheme.get(theme)!.map((variable) => (
              <VariableRow key={variable.key} variable={variable} write={write} />
            ))}
          </SettingsGroup>
        ))
      )}

      <ReauthDialog request={reauth} onClose={closeReauth} errorKeys={INSTANCE_VARIABLE_ERROR_KEYS} />
    </>
  );
}

/** Where the value comes from; the tooltip says what that means. */
function SourceBadge({ source }: { source: VariableView["source"] }) {
  const t = useTranslations("Admin");
  return (
    <AppTooltip label={<span className="block max-w-72">{t(`instance.sourceHelp.${source}`)}</span>}>
      <Badge
        tabIndex={0}
        variant={source === "unset" ? "outline" : "secondary"}
        className={cn(
          "h-5 shrink-0 cursor-help text-[0.625rem] outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
          (source === "database" || source === "both") && "bg-violet-500/12 text-violet-700 dark:text-violet-300",
        )}
      >
        {t(`instance.source.${source}`)}
      </Badge>
    </AppTooltip>
  );
}

function VariableRow({
  variable,
  write,
}: {
  variable: VariableView;
  write: (variable: VariableView, perform: () => Promise<void>, success: string) => Promise<boolean>;
}) {
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const overridden = variable.source === "database" || variable.source === "both";
  const locksSelfOut = useLocksSelfOut();
  // Removing the override brings the file list back: it must still name you.
  const removalLocksOut = variable.key === "ADMIN_EMAILS" && locksSelfOut(variable.fileValue);
  const label = t(`instance.vars.${variable.key}.label` as AdminKey);
  const describe = useVariableDescription();
  const shown = variable.kind === "boolean" && variable.value
    ? t(variable.value === "1" ? "instance.on" : "instance.off")
    : variable.value;

  return (
    <SettingsRow
      id={variableRowId(variable.key)}
      label={
        <span className="flex flex-wrap items-center gap-2">
          {label}
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.6875rem] text-muted-foreground">{variable.key}</code>
          <SourceBadge source={variable.source} />
        </span>
      }
      hint={describe(variable.key)}
      control={
        <div className="flex items-center gap-1">
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <HugeiconsIcon icon={PencilEdit02Icon} className="size-3.5" />
            {tCommon("edit")}
          </Button>
          {overridden ? (
            removalLocksOut ? (
              <AppTooltip label={<span className="block max-w-72">{t("instance.keepOwnAddressRemove")}</span>}>
                {/* A disabled button gets no pointer events: the span carries the tooltip. */}
                <span tabIndex={0} className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
                  <Button variant="ghost" size="sm" disabled>
                    {tCommon("remove")}
                  </Button>
                </span>
              </AppTooltip>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setRemoving(true)}>
                {tCommon("remove")}
              </Button>
            )
          ) : null}
        </div>
      }
      orientation="responsive"
    >
      <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
        {shown ? <span className="break-all font-mono text-foreground/80">{shown}</span> : null}
        {variable.source === "both" ? (
          <span>{t("instance.fileValue", { value: variable.fileValue ?? "" })}</span>
        ) : null}
        {/* Most changes apply within a minute: only the exception is said here. */}
        {variable.applies === "restart" ? <span>{t("instance.applies.restart")}</span> : null}
        {variable.history.length > 0 ? <History variable={variable} write={write} /> : null}
      </div>

      <EditDialog
        open={editing}
        onOpenChange={setEditing}
        variable={variable}
        label={label}
        onSave={async (value) => {
          const done = await write(variable, () => call("PATCH", { key: variable.key, value }), t("instance.saved"));
          if (done) setEditing(false);
        }}
      />
      <ConfirmDeleteDialog
        open={removing}
        onOpenChange={setRemoving}
        title={t("instance.removeTitle", { name: label })}
        description={variable.source === "both" ? t("instance.removeDescriptionFile") : t("instance.removeDescriptionUnset")}
        confirmLabel={tCommon("remove")}
        cancelLabel={tCommon("cancel")}
        onConfirm={async () => {
          await write(variable, () => call("DELETE", { key: variable.key }), t("instance.removed"));
        }}
      />
    </SettingsRow>
  );
}

function History({
  variable,
  write,
}: {
  variable: VariableView;
  write: (variable: VariableView, perform: () => Promise<void>, success: string) => Promise<boolean>;
}) {
  const t = useTranslations("Admin");
  const format = useFormatter();
  const [open, setOpen] = useState(false);
  const locksSelfOut = useLocksSelfOut();
  // Restoring a removal brings the file value back.
  const restoreLocksOut = (entry: VariableView["history"][number]) =>
    variable.key === "ADMIN_EMAILS" && locksSelfOut(entry.value ?? variable.fileValue);
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="flex items-center gap-1 rounded text-xs font-medium text-foreground/80 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
        <HugeiconsIcon icon={Clock01Icon} className="size-3.5" />
        {t("instance.history", { count: variable.history.length })}
        <HugeiconsIcon icon={ArrowDown01Icon} className={cn("size-3.5 transition-transform", open && "rotate-180")} />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="mt-2 flex flex-col gap-1.5">
          {variable.history.map((entry) => (
            <li key={entry.index} className="flex flex-wrap items-center gap-2 rounded-lg border border-border px-2.5 py-1.5">
              <span className="min-w-0 flex-1">
                {t("instance.historyEntry", {
                  action: t(`instance.action.${entry.action}`),
                  actor: entry.actorName ?? t("instance.someone"),
                  date: format.dateTime(new Date(entry.at), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
                })}
                {entry.value ? <span className="ml-1.5 font-mono text-foreground/70">{entry.value}</span> : null}
              </span>
              {entry.index > 0 && restoreLocksOut(entry) ? (
                <AppTooltip label={<span className="block max-w-72">{t("instance.keepOwnAddressRestore")}</span>}>
                  <span tabIndex={0} className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
                    <Button variant="ghost" size="sm" className="h-6 px-2" disabled>
                      {t("instance.restore")}
                    </Button>
                  </span>
                </AppTooltip>
              ) : entry.index > 0 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2"
                  onClick={() => void write(variable, () => call("POST", { key: variable.key, index: entry.index }), t("instance.restored"))}
                >
                  {t("instance.restore")}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}

function EditDialog({
  open,
  onOpenChange,
  variable,
  label,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  variable: VariableView;
  label: string;
  onSave: (value: string) => Promise<void>;
}) {
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const describe = useVariableDescription();
  const waived = useSecondFactorWaived();
  // A secret never comes back to the browser: its field always starts empty.
  const initial = variable.kind === "secret" ? "" : variable.value ?? "";
  const [draft, setDraft] = useState(initial);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setDraft(initial);
  }, [initial, open]);
  const { user } = useAuth();
  const locksSelfOut = useLocksSelfOut();
  const selfOut = variable.key === "ADMIN_EMAILS" && draft.trim() !== "" && locksSelfOut(draft);
  const blocked = busy || !draft.trim() || selfOut;

  const save = async () => {
    setBusy(true);
    try {
      await onSave(draft);
    } finally {
      setBusy(false);
    }
  };

  const field = variable.kind === "choice" || variable.kind === "boolean" ? (
    <Select value={draft} onValueChange={setDraft}>
      <SelectTrigger aria-label={label}>
        <SelectValue placeholder={t("instance.choose")} />
      </SelectTrigger>
      <SelectContent>
        {(variable.kind === "boolean" ? ["1", "0"] : variable.choices ?? []).map((choice) => (
          <SelectItem key={choice} value={choice}>
            {variable.kind === "boolean"
              ? t(choice === "1" ? "instance.on" : "instance.off")
              : t(`instance.choices.${variable.key}.${choice}` as AdminKey)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ) : variable.multiline ? (
    <Textarea
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      rows={6}
      spellCheck={false}
      className="font-mono text-xs"
      placeholder={t("instance.secretPlaceholder")}
      aria-label={label}
    />
  ) : (
    <Input
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      type={variable.kind === "secret" ? "password" : "text"}
      autoComplete="off"
      spellCheck={false}
      placeholder={variable.kind === "secret" ? t("instance.secretPlaceholder") : variable.kind === "emailList" ? "ops@example.com, lead@example.com" : undefined}
      aria-label={label}
      aria-invalid={selfOut || undefined}
      aria-describedby={selfOut ? "instance-variable-error" : undefined}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !blocked && !isImeComposing(event)) void save();
      }}
    />
  );

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader icon={PencilEdit02Icon}>
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>{describe(variable.key)}</DialogDescription>
        </DialogHeader>
        {field}
        {selfOut ? (
          <p id="instance-variable-error" role="alert" className="text-sm text-destructive">
            {t("instance.keepOwnAddress", { email: user?.email ?? "" })}
          </p>
        ) : null}
        <div className="flex flex-col gap-1 text-xs text-muted-foreground">
          {variable.source === "file" || variable.source === "both" ? <span>{t("instance.overridesFile")}</span> : null}
          <span>{t(`instance.applies.${variable.applies}`)}</span>
          {/* No code to ask for on the local instance: the app signs its account in again (MIN-857). */}
          {variable.sensitive && !waived ? <span>{t("instance.sensitiveNote")}</span> : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            {tCommon("cancel")}
          </Button>
          <Button onClick={() => void save()} disabled={blocked}>
            {busy ? <Spinner /> : null}
            {tCommon("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * A change that applies after a restart: the Maintenance section's restart,
 * or the command to run on the server.
 */
export function RestartNotice({ ops }: { ops: InstanceOperations }) {
  const t = useTranslations("Admin");
  return (
    <div role="status" className="flex flex-col gap-2 rounded-xl border border-warning/40 bg-surface-warning px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span>{t("instance.restartNeeded")}</span>
        <RestartButton ops={ops} />
      </div>
      <RestartFallback ops={ops} />
    </div>
  );
}
