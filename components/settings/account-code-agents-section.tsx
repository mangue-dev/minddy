"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { BotIcon, Delete02Icon, MoreHorizontalIcon, PencilEdit02Icon, UserAdd01Icon } from "@hugeicons/core-free-icons";

import { FormDialog } from "@/components/form-dialog";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MetaList } from "@/components/ui/meta-list";
import { CODE_ACCOUNT_NAME_MAX, CODE_ACCOUNTS_MAX, hasCodeAccounts } from "@/lib/code-agent/accounts";
import { CODE_AGENT_CLI_LABELS, type CodeAgentCli } from "@/lib/code-agent/capabilities";
import { CUSTOM_AGENT_COMMAND_MAX, parseCustomAgentCommand, splitAgentArguments, type CustomAgentCommand } from "@/lib/code-agent/custom-agents";
import type { CodeAgentAdded, CodeCliAccount, CodeCliStatus } from "@/lib/code-agent/desktop";
import { useCodeClis } from "@/lib/code-agent/use-code-desktop";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";

/** An account added to a CLI, with the CLI it belongs to. */
type AddedAccount = CodeCliAccount & { cli: CodeAgentCli };

/**
 * Account → Code, in the desktop app only (MIN-1132): the coding CLIs on this
 * computer that the code agent runs, and their sign-in. Signing in happens in
 * the CLI's own flow, in a terminal; minddy sees no credential. OpenCode has
 * no account of its own: its command adds a model provider, and it works
 * without one (free models, a local server), so it never reads as signed out;
 * a stored provider reads as signed in.
 *
 * Claude Code and Codex take more accounts (MIN-1280), listed under the one
 * the CLI is signed in with: each is named, then signed in the same way.
 *
 * The last row takes any other agent that speaks the Agent Client Protocol
 * (MIN-1281), by its command, which the app's own dialog shows before it is
 * kept. minddy does not know how those sign in: their person does it with them.
 */
export function AccountCodeAgentsSection() {
  const t = useTranslations("Account");
  const tc = useTranslations("Common");
  const { bridge, statuses, checking, refresh } = useCodeClis();
  const [signingIn, setSigningIn] = useState(false);
  const [adding, setAdding] = useState<CodeAgentCli | null>(null);
  const [addingAgent, setAddingAgent] = useState(false);
  const [renaming, setRenaming] = useState<AddedAccount | null>(null);
  const [toRemove, setToRemove] = useState<AddedAccount | null>(null);

  if (!bridge) return null;
  const { accounts: accountBridge } = bridge;

  const signIn = async (cli: CodeAgentCli, accountId: string | null = null) => {
    setSigningIn(true);
    try {
      const result = await bridge.login(cli, accountId);
      if (!result) return;
      if (result.opened) toast.info(t(cli === "opencode" ? "codeAgentProviderOpened" : "codeAgentSignInOpened"));
      else toast.info(t("codeAgentSignInCommand", { command: result.command }), { duration: 15_000 });
    } finally {
      setSigningIn(false);
    }
  };

  const add = async (cli: CodeAgentCli, name: string) => {
    const accountId = await accountBridge?.add(cli, name);
    if (!accountId) return false;
    void refresh();
    void signIn(cli, accountId);
    return true;
  };

  const addAgent = async (name: string, agent: CustomAgentCommand): Promise<CodeAgentAdded["status"]> => {
    const result = await bridge.addAgent!({ name, agent });
    if (result.status === "added") {
      toast.success(t("addedAgentAdded", { name }));
      void refresh();
    } else if (result.status === "failed") {
      toast.error(result.reason === "not_found" ? t("addedAgentNotFound", { command: agent.command }) : t("addedAgentAddFailed"));
    }
    return result.status;
  };

  const rename = async (account: AddedAccount, name: string) => {
    if (!await accountBridge?.rename(account.cli, account.id, name)) return false;
    void refresh();
    return true;
  };

  const remove = async () => {
    if (!toRemove) return;
    if (await accountBridge?.remove(toRemove.cli, toRemove.id)) toast.success(t(toRemove.cli === "acp" ? "addedAgentRemovedToast" : "codeAccountRemoved", { name: toRemove.name }));
    else toast.error(t(toRemove.cli === "acp" ? "addedAgentRemoveFailed" : "codeAccountRemoveFailed"));
    void refresh();
  };

  const signInState = ({ signedIn, email }: Pick<CodeCliAccount, "signedIn" | "email">, cli: CodeAgentCli) => [
    signedIn === true && (email ? t("codeAgentSignedInAs", { email }) : t("codeAgentSignedIn")),
    cli !== "opencode" && signedIn === false && t("codeAgentSignedOut"),
  ];

  const signInButton = (cli: CodeAgentCli, accountId: string | null = null) => (
    <Button type="button" variant="outline" size="sm" disabled={signingIn} onClick={() => void signIn(cli, accountId)}>
      {t(cli === "opencode" ? "codeAgentAddProvider" : "codeAgentSignIn")}
    </Button>
  );

  const accountRow = (account: AddedAccount) => (
    <SettingsRow
      key={account.id}
      orientation="horizontal"
      // Under its CLI's name, past the logo.
      className="pl-6"
      label={account.name}
      hint={<MetaList items={account.cli === "acp"
        ? [account.command, account.signedIn === false && t("addedAgentMissing")] : signInState(account, account.cli)} />}
      control={(
        <span className="flex items-center gap-1">
          {account.cli === "acp" || account.signedIn === true ? null : signInButton(account.cli, account.id)}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={t("codeAccountManage", { name: account.name })}>
                <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setRenaming(account)}>
                <HugeiconsIcon icon={PencilEdit02Icon} />
                {t("codeAccountRename")}
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={() => setToRemove(account)}>
                <HugeiconsIcon icon={Delete02Icon} />
                {tc("remove")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </span>
      )}
    />
  );

  const addedAgentsRow = (count: number) => (
    <SettingsRow
      key="acp"
      label={
        <span className="flex items-center gap-2">
          <McpAgentLogo agent="acp" size={16} />
          {t("addedAgentsLabel")}
        </span>
      }
      hint={t("addedAgentsHint")}
      control={count < CODE_ACCOUNTS_MAX ? (
        <Button type="button" variant="ghost" size="sm" onClick={() => setAddingAgent(true)}>{t("addedAgentAdd")}</Button>
      ) : undefined}
    />
  );

  const cliRow = (status: CodeCliStatus) => {
    const { cli, accounts = [] } = status;
    const takesAccounts = accountBridge !== undefined && status.installed && hasCodeAccounts(cli) && accounts.length < CODE_ACCOUNTS_MAX;
    const signsIn = status.installed && (cli === "opencode" || status.signedIn !== true);
    return (
      <SettingsRow
        key={cli}
        label={
          <span className="flex items-center gap-2">
            <McpAgentLogo agent={cli} size={16} />
            {CODE_AGENT_CLI_LABELS[cli]}
          </span>
        }
        hint={status.installed
          ? <MetaList items={[status.version && t("codeAgentVersion", { version: status.version }), ...signInState(status, cli)]} />
          : t("codeAgentNotInstalled")}
        control={takesAccounts || signsIn ? (
          <span className="flex flex-wrap items-center gap-2">
            {takesAccounts ? (
              <Button type="button" variant="ghost" size="sm" onClick={() => setAdding(cli)}>{t("codeAccountAdd")}</Button>
            ) : null}
            {signsIn ? signInButton(cli) : null}
          </span>
        ) : undefined}
      />
    );
  };

  return (
    <>
      <SettingsGroup
        anchor={SETTINGS_SECTIONS.accountCodeAgents}
        title={t("codeAgentsTitle")}
        help={t("codeAgentsHelp")}
        action={
          <Button type="button" variant="ghost" size="sm" disabled={checking} onClick={() => void refresh()}>
            {t(checking ? "codeAgentsChecking" : "codeAgentsRefresh")}
          </Button>
        }
      >
        {(statuses ?? []).flatMap((status) => [
          status.cli === "acp" ? (bridge.addAgent ? addedAgentsRow(status.accounts?.length ?? 0) : null) : cliRow(status),
          ...(accountBridge ? status.accounts ?? [] : []).map((account) => accountRow({ ...account, cli: status.cli })),
        ])}
      </SettingsGroup>
      {adding ? (
        <AccountNameDialog
          title={t("codeAccountAddTitle", { cli: CODE_AGENT_CLI_LABELS[adding] })}
          description={t("codeAccountAddDescription")}
          submitLabel={t("codeAgentSignIn")}
          failure={t("codeAccountAddFailed")}
          onSubmit={(name) => add(adding, name)}
          onClose={() => setAdding(null)}
        />
      ) : null}
      {addingAgent ? <AddAgentDialog onSubmit={addAgent} onClose={() => setAddingAgent(false)} /> : null}
      {renaming ? (
        <AccountNameDialog
          title={t(renaming.cli === "acp" ? "addedAgentRenameTitle" : "codeAccountRenameTitle")}
          label={renaming.cli === "acp" ? t("addedAgentName") : undefined}
          submitLabel={tc("save")}
          initial={renaming.name}
          failure={t("codeAccountRenameFailed")}
          onSubmit={(name) => rename(renaming, name)}
          onClose={() => setRenaming(null)}
        />
      ) : null}
      <ConfirmDeleteDialog
        open={toRemove !== null}
        onOpenChange={(open) => !open && setToRemove(null)}
        title={t("codeAccountRemoveTitle", { name: toRemove?.name ?? "" })}
        description={toRemove?.cli === "acp" ? t("addedAgentRemoveDescription")
          : t("codeAccountRemoveDescription", { cli: toRemove ? CODE_AGENT_CLI_LABELS[toRemove.cli] : "" })}
        confirmLabel={tc("remove")}
        cancelLabel={tc("cancel")}
        onConfirm={remove}
      />
    </>
  );
}

function AccountNameDialog({ title, label, description, submitLabel, initial = "", failure, onSubmit, onClose }: {
  title: string;
  /** What the name is of; an account without it. */
  label?: string;
  description?: string;
  submitLabel: string;
  initial?: string;
  failure: string;
  /** False when the name could not be saved. */
  onSubmit: (name: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const t = useTranslations("Account");
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      if (await onSubmit(name.trim())) onClose();
      else toast.error(failure);
    } finally {
      setBusy(false);
    }
  };
  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      icon={initial ? PencilEdit02Icon : UserAdd01Icon}
      title={title}
      description={description}
      onSubmit={submit}
      submitLabel={submitLabel}
      submitDisabled={!name.trim()}
      submitting={busy}
    >
      <Input
        autoFocus
        value={name}
        maxLength={CODE_ACCOUNT_NAME_MAX}
        onChange={(event) => setName(event.target.value)}
        placeholder={label ? undefined : t("codeAccountNamePlaceholder")}
        aria-label={label ?? t("codeAccountNameLabel")}
      />
    </FormDialog>
  );
}

function AddAgentDialog({ onSubmit, onClose }: {
  /** Asks for the person's agreement in the app's own dialog; "cancelled" when they decline. */
  onSubmit: (name: string, agent: CustomAgentCommand) => Promise<CodeAgentAdded["status"]>;
  onClose: () => void;
}) {
  const t = useTranslations("Account");
  const id = useId();
  const [name, setName] = useState("");
  const [command, setCommand] = useState("");
  const [args, setArgs] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const agent = parseCustomAgentCommand({ command, args: splitAgentArguments(args) });
    if (!agent) {
      toast.error(t("addedAgentInvalid"));
      return;
    }
    setBusy(true);
    try {
      if (await onSubmit(name.trim(), agent) === "added") onClose();
    } finally {
      setBusy(false);
    }
  };
  const field = { autoComplete: "off", autoCapitalize: "off", autoCorrect: "off", spellCheck: false, maxLength: CUSTOM_AGENT_COMMAND_MAX };
  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && !busy && onClose()}
      icon={BotIcon}
      title={t("addedAgentAdd")}
      description={t("addedAgentDescription")}
      onSubmit={submit}
      submitLabel={t("addedAgentSubmit")}
      submitDisabled={!name.trim() || !command.trim()}
      submitting={busy}
    >
      <Field>
        <FieldLabel htmlFor={`${id}-name`}>{t("addedAgentName")}</FieldLabel>
        <Input id={`${id}-name`} autoFocus value={name} maxLength={CODE_ACCOUNT_NAME_MAX} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-command`}>{t("addedAgentCommand")}</FieldLabel>
        <Input id={`${id}-command`} {...field} value={command} aria-describedby={`${id}-command-hint`}
          onChange={(event) => setCommand(event.target.value)} />
        <FieldDescription id={`${id}-command-hint`}>{t("addedAgentCommandHint")}</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-arguments`}>{t("addedAgentArguments")}</FieldLabel>
        <Input id={`${id}-arguments`} {...field} value={args} aria-describedby={`${id}-arguments-hint`}
          onChange={(event) => setArgs(event.target.value)} />
        <FieldDescription id={`${id}-arguments-hint`}>{t("addedAgentArgumentsHint")}</FieldDescription>
      </Field>
    </FormDialog>
  );
}
