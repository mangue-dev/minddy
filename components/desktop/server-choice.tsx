"use client";

import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  CloudIcon,
  ComputerIcon,
  Folder01Icon,
  LinkSquare02Icon,
  ServerStack01Icon,
} from "@hugeicons/core-free-icons";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  ExpectedPrompts,
  InstallProgress,
  StateDot,
  say,
  withInstallProgress,
  type InstallProgressEntries,
} from "@/components/desktop/install-progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { MinddyLogo } from "@/components/minddy-logo";
import { CARD_TONES } from "@/components/marketing/card-tones";
import type { Locale } from "@/i18n/config";
import type { DesktopServerChoiceBridge } from "@/lib/desktop/bridge";
import { getDesktopBridge } from "@/lib/desktop/bridge";
import {
  LOCAL_PREREQUISITES,
  LOCAL_PREREQUISITE_INFO,
  stoppedByPerson,
  type InstallMessage,
  type LocalPrerequisiteResult,
} from "@/lib/desktop/local-installer";
import { DOCKER_ENGINE_MINIMUM } from "@/lib/desktop/local-docker";
import { UPDATE_STEPS, type UpdateStep } from "@/lib/desktop/local-instance";
import {
  serverGuideUrl,
  type DesktopServerChoiceState,
  type LocalRuntimeStatus,
  type ServerChoiceView,
} from "@/lib/desktop/server-choice";
import type { UpdateAnswer } from "@/lib/desktop/update-choice";
import { isPrivateHttpOrigin } from "@/lib/desktop/server-origin";
import { ENV_LOGO_TINT, type AppEnv } from "@/lib/env";
import type { MessageKey } from "@/lib/i18n-keys";
import { cn } from "@/lib/utils";
import { MetaList } from "@/components/ui/meta-list";

type Step = "selfhost" | "existing" | "install" | "progress" | "remove";
type T = ReturnType<typeof useTranslations<"DesktopWelcome">>;

/** The steps of an update of the local instance (MIN-1147). */
const UPDATE_STEP_LABEL: Record<UpdateStep, MessageKey<"DesktopWelcome">> = {
  backup: "updateStepBackup",
  pull: "stepImage",
  migrate: "updateStepMigrate",
  start: "stepStart",
  check: "updateStepCheck",
};

/** The button of a start that failed on something the app can fix. */
const FIX_LABEL: Record<NonNullable<LocalRuntimeStatus["fix"]>, MessageKey<"DesktopWelcome">> = {
  install: "stepDocker",
  start: "stepDockerStart",
  upgrade: "stepDockerUpgrade",
  grant: "stepDockerGrant",
  retry: "retry",
};

/** What the app will do about a tool, as its line in the requirements list says it. */
function requirementLabel(t: T, result: LocalPrerequisiteResult): ReactNode {
  const version = result.version ?? "?";
  switch (result.state) {
    case "ready":
      return <MetaList className="justify-end" items={[t("requirementReady"), result.version]} />;
    case "outdated":
      return result.id === "docker"
        ? t("requirementDockerOutdated", { version, minimum: DOCKER_ENGINE_MINIMUM })
        : t("requirementWillReplace", { version });
    case "stopped":
      return t("requirementWillStart");
    case "unresponsive":
      return t("requirementWillWait");
    case "permission":
      return t("requirementWillGrant");
    case "missing":
      return t("requirementWillInstall");
  }
}

/** Opens the local instance's logs, where a failure's details are. */
function LogLink({ t, bridge }: { t: T; bridge: DesktopServerChoiceBridge }) {
  return (
    <button
      type="button"
      onClick={() => bridge.openLog()}
      className="justify-self-start text-xs font-medium underline-offset-4 hover:underline"
    >
      {t("viewLog")}
    </button>
  );
}

/** One staggered entrance, the landing's blur and fade (`hero-reveal`). */
function Enter({ index, className, children }: { index: number; className?: string; children: ReactNode }) {
  return (
    <div className={cn("hero-reveal", className)} style={{ "--hero-d": index * 0.07 } as CSSProperties}>
      {children}
    </div>
  );
}

/**
 * A choice in the pastel of its landing card (`CARD_TONES`): the same soft
 * tints the public site and the sign-in showcase give minddy's features, so
 * the first screen of the app already looks like the rest of it.
 */
function Choice({
  icon,
  title,
  body,
  onClick,
  large,
  tone,
  external,
}: {
  icon: IconSvgElement;
  title: string;
  body: string;
  onClick: () => void;
  large?: boolean;
  tone: keyof typeof CARD_TONES;
  /** Opens a page in the browser rather than a next step. */
  external?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex w-full items-center gap-4 rounded-lg p-4 text-left transition-[filter,transform] hover:brightness-[0.97] active:scale-[0.995] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:brightness-110",
        CARD_TONES[tone],
        large && "h-full flex-col items-start gap-0 p-6",
      )}
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-background/70">
        <HugeiconsIcon icon={icon} className="size-5" />
      </span>
      <span className={cn("min-w-0 flex-1", large && "mt-10")}>
        <span className={cn("block font-semibold tracking-tight", large ? "text-lg" : "text-sm")}>{title}</span>
        <span className="mt-1 block text-sm leading-relaxed opacity-70">{body}</span>
      </span>
      <HugeiconsIcon
        icon={external ? LinkSquare02Icon : ArrowRight01Icon}
        className={cn(
          "size-4 shrink-0 opacity-60 transition-[transform,opacity] group-hover:translate-x-0.5 group-hover:opacity-100",
          large && "absolute top-6 right-6",
        )}
      />
    </button>
  );
}

/**
 * Self-hosting from the desktop app (MIN-781): install minddy on this
 * computer, install it on a server, or use an existing installation (a local
 * folder or a server address). The app itself starts on minddy Cloud. Shipped inside the desktop app and served from
 * `minddy-app://welcome/` (`server-choice-entry.tsx`), so it works offline and
 * before any server; every action goes through the closed `serverChoice`
 * bridge. No Next.js API here: this page runs without the Next runtime.
 */
export function DesktopServerChoice({ env, view = "choice" }: { env: AppEnv; view?: ServerChoiceView }) {
  const t = useTranslations("DesktopWelcome");
  const locale = useLocale() as Locale;
  const [bridge, setBridge] = useState<DesktopServerChoiceBridge | null | undefined>(undefined);
  const [choice, setChoice] = useState<DesktopServerChoiceState | null>(null);
  const [step, setStep] = useState<Step>(view === "remove" ? "remove" : "selfhost");
  // Nothing is drawn before the main process answers: the choice of a server
  // would show for an instant over an instance that is starting (MIN-1297).
  const [ready, setReady] = useState(false);

  const [serverAddress, setServerAddress] = useState("");
  // An unencrypted address on the local network connects on the second
  // submit, once its warning has been shown for this exact address.
  const [insecureAddress, setInsecureAddress] = useState<string | null>(null);
  // What the "existing installation" step says: nothing, a step in progress,
  // or a refusal. One value, so a progress line never shows in red and a
  // refusal never shows in grey.
  const [serverNotice, setServerNotice] = useState<
    null | { tone: "progress" | "error"; text: string }
  >(null);
  // One way in at a time: a second click on the local folder or Connect
  // while the first request runs is ignored. The ref answers before React
  // commits the state.
  const [serverPending, setServerPending] = useState(false);
  const serverPendingRef = useRef(false);
  const runServerChoice = async (run: () => Promise<void>) => {
    if (serverPendingRef.current) return;
    serverPendingRef.current = true;
    setServerPending(true);
    try {
      await run();
    } finally {
      serverPendingRef.current = false;
      setServerPending(false);
    }
  };
  /** Numbers each requirements check: only the latest one may answer. */
  const requirementsRequest = useRef(0);
  const [requirements, setRequirements] = useState<LocalPrerequisiteResult[] | null>(null);
  const [progress, setProgress] = useState<InstallProgressEntries>({});
  const [installing, setInstalling] = useState(false);
  const [installError, setInstallError] = useState<InstallMessage | null>(null);
  // The local instance starting, updating or failed to (MIN-1147). The person
  // can leave a failure for the other choices; a new status brings it back.
  const [runtime, setRuntime] = useState<LocalRuntimeStatus | null>(null);
  const [runtimeDismissed, setRuntimeDismissed] = useState(false);
  // On the way to minddy Cloud the instance stops; the page stays as it is
  // until Cloud replaces it, rather than show the choice of a server.
  const leaving = useRef(false);

  useEffect(() => {
    const serverChoice = getDesktopBridge()?.serverChoice ?? null;
    setBridge(serverChoice);
    if (!serverChoice) return;
    void serverChoice.state().catch(() => null).then((state) => {
      setReady(true);
      if (!state) return;
      setChoice(state);
      setRuntime(state.runtime);
      if (state.isCustomServer) setServerAddress(state.origin);
      // A reload during an installation shows its progress again, with Cancel.
      if (state.installRunning) {
        setStep("progress");
        setInstalling(true);
      }
    });
    const stopProgress = serverChoice.onInstallProgress((update) => {
      setProgress((previous) => withInstallProgress(previous, update));
      // Also ends an installation this page did not start (after a reload).
      if (update.state === "failed") {
        setInstalling(false);
        setInstallError(update.detail ?? { code: "localStartFailed" });
      }
    });
    const stopRuntime = serverChoice.onRuntimeStatus((status) => {
      if (leaving.current && status?.phase !== "failed") return;
      setRuntime(status);
      if (status) setRuntimeDismissed(false);
    });
    return () => {
      stopProgress();
      stopRuntime();
    };
  }, []);

  const checkRequirements = useCallback(async () => {
    if (!bridge) return;
    const request = ++requirementsRequest.current;
    setRequirements(null);
    let result: LocalPrerequisiteResult[];
    try {
      result = await bridge.prerequisites();
    } catch {
      // Unknown states: Install still offers to install what is missing.
      result = [];
    }
    // A newer check (Recheck, or the step reopened) owns the list.
    if (request === requirementsRequest.current) setRequirements(result);
  }, [bridge]);

  useEffect(() => {
    if (step === "install") void checkRequirements();
  }, [step, checkRequirements]);

  const install = async () => {
    if (!bridge) return;
    setProgress({});
    setInstallError(null);
    setStep("progress");
    setInstalling(true);
    try {
      const result = await bridge.install();
      if (result.error) setInstallError(result.error);
    } catch {
      setInstallError({ code: "localStartFailed" });
    } finally {
      setInstalling(false);
    }
  };

  // Served only inside the desktop app, whose preload always brings it.
  if (!bridge || !ready) return null;

  const openGuide = () => {
    if (choice) getDesktopBridge()?.openExternal(serverGuideUrl(choice.cloudOrigin, locale));
  };
  const useCloud = () => {
    leaving.current = true;
    void bridge.useCloud();
  };
  const dockerRequirement = requirements?.find((entry) => entry.id === "docker");
  const paused = stoppedByPerson(installError);

  if (runtime && !runtimeDismissed && !installing) {
    return (
      <Frame env={env} crumbs={[{ label: t("runtimeCrumb") }]}>
        {runtime.phase === "confirm-update" ? (
          <UpdateQuestion
            t={t}
            release={runtime.release ?? ""}
            installedRelease={runtime.installedRelease ?? ""}
            onAnswer={(answer) => bridge.answerUpdate(answer)}
          />
        ) : (
          <RuntimeView
            t={t}
            status={runtime}
            release={runtime.release ?? choice?.release ?? ""}
            accountName={choice?.accountName ?? null}
            bridge={bridge}
            onUseCloud={useCloud}
            onOtherOptions={() => {
              setRuntimeDismissed(true);
              setStep("selfhost");
            }}
          />
        )}
      </Frame>
    );
  }

  return (
    <Frame
      env={env}
      onHome={installing ? undefined : () => bridge.close()}
      crumbs={[
        { label: t("selfHostHeading"), onSelect: step === "selfhost" || installing ? undefined : () => setStep("selfhost") },
        ...(step === "existing" ? [{ label: t("existingTitle") }] : []),
        ...(step === "install" || step === "progress" ? [{ label: t("installTitle") }] : []),
        ...(step === "remove" ? [{ label: t("removeTitle") }] : []),
      ]}
    >
      {step === "selfhost" && (
        <div key="selfhost">
          <StepHeader index={0} title={t("selfHostHeading")} lead={t("selfHostLead")} />
          {/* The ways back first: minddy Cloud from another server, and the
              minddy this app installed (MIN-1163). */}
          {(choice?.isCustomServer || choice?.localInstance) && (
            <Enter index={2} className="mt-8 grid gap-3">
              {choice.isCustomServer && (
                <Choice tone="lavender" icon={CloudIcon} title={t("cloudTitle")} body={t("cloudBody")} onClick={useCloud} />
              )}
              {choice.localInstance && (
                <Choice
                  tone="sky"
                  icon={ComputerIcon}
                  title={t("openLocalTitle")}
                  body={t("openLocalBody")}
                  onClick={() => void runServerChoice(async () => {
                    // A failed start shows on the runtime screen, with its fix.
                    await bridge.useLocal();
                  })}
                />
              )}
            </Enter>
          )}
          <div className={cn("grid gap-3 sm:grid-cols-3", choice?.isCustomServer || choice?.localInstance ? "mt-3" : "mt-8")}>
            <Enter index={3}>
              <Choice large tone="mint" icon={ComputerIcon} title={t("installTitle")} body={t("installBody")} onClick={() => setStep("install")} />
            </Enter>
            <Enter index={4}>
              <Choice large external tone="peach" icon={ServerStack01Icon} title={t("serverInstallTitle")} body={t("serverInstallBody")} onClick={openGuide} />
            </Enter>
            <Enter index={5}>
              <Choice large tone="lavender" icon={Folder01Icon} title={t("existingTitle")} body={t("existingBody")} onClick={() => setStep("existing")} />
            </Enter>
          </div>
          {choice?.localInstance && (
            <Enter index={6}>
              <div className="mt-4 flex justify-end">
                <Button variant="ghost" size="sm" className="rounded-full" onClick={() => setStep("remove")}>
                  {t("removeTitle")}
                </Button>
              </div>
            </Enter>
          )}
        </div>
      )}

      {/* Every way to reach an installation that already exists, local or
          remote, in one place. */}
      {step === "existing" && (
        <div key="existing">
          <StepHeader index={0} title={t("existingHeading")} lead={t("existingLead")} />
          <Enter index={3}>
            <div className="mt-6">
              <Choice
                tone="lavender"
                icon={Folder01Icon}
                title={t("localFolderTitle")}
                body={t("localFolderBody")}
                onClick={() => void runServerChoice(async () => {
                  setServerNotice({ tone: "progress", text: t("startingLocal") });
                  const result = await bridge.useExistingInstallation();
                  setServerNotice(result.error ? { tone: "error", text: say(t, result.error) } : null);
                })}
              />
            </div>
          </Enter>
          <Enter index={4}>
            <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
              <div className="h-px flex-1 bg-border" />
              {t("serverDivider")}
              <div className="h-px flex-1 bg-border" />
            </div>
          </Enter>
          <Enter index={5}>
            <form
              className={cn("rounded-lg p-5", CARD_TONES.sky)}
              onSubmit={async (event) => {
                event.preventDefault();
                await runServerChoice(async () => {
                  setServerNotice(null);
                  const address = serverAddress.trim().replace(/\/$/, "");
                  if (isPrivateHttpOrigin(address) && insecureAddress !== address) {
                    setInsecureAddress(address);
                    return;
                  }
                  const result = await bridge.connect(serverAddress);
                  if (result.error) setServerNotice({ tone: "error", text: say(t, result.error) });
                });
              }}
            >
              <label htmlFor="server-address" className="text-sm font-semibold">
                {t("serverLabel")}
              </label>
              <div className="mt-2 flex gap-2">
                <Input
                  id="server-address"
                  type="url"
                  required
                  spellCheck={false}
                  className="h-10 bg-background/80 text-foreground"
                  placeholder={t("serverPlaceholder")}
                  value={serverAddress}
                  onChange={(event) => {
                    setServerAddress(event.target.value);
                    setInsecureAddress(null);
                  }}
                  aria-describedby="server-help server-message"
                />
                <Button type="submit" disabled={serverPending} className="h-10 rounded-full px-4">
                  {insecureAddress ? t("connectAnyway") : t("connect")}
                </Button>
              </div>
              {insecureAddress ? (
                <p id="server-help" role="alert" className="mt-2 text-xs text-warning-strong">
                  {t("serverInsecureWarning")}
                </p>
              ) : (
                <p id="server-help" className="mt-2 text-xs opacity-70">
                  {t("serverHelp")}
                </p>
              )}
            </form>
          </Enter>
          <p id="server-message" role="alert" className={cn("mt-2 min-h-4 text-xs", serverNotice?.tone === "progress" ? "text-muted-foreground" : "text-destructive")}>
            {serverNotice?.text}
          </p>
        </div>
      )}

      {step === "remove" && <RemoveView t={t} bridge={bridge} installed={choice?.localInstance === true} />}

      {step === "install" && (
        <div key="install">
          <StepHeader index={0} title={t("installHeading")} lead={t("installLead")} />
          <Enter index={3}>
            <div className={cn("mt-6 rounded-lg", CARD_TONES.mint)}>
              <div className="flex items-center justify-between px-4 pt-3 pb-1">
                <span className="text-sm font-semibold">{t("requirementsTitle")}</span>
                <Button variant="outline" size="sm" className="rounded-full" disabled={requirements === null} onClick={() => void checkRequirements()}>
                  {t("recheck")}
                </Button>
              </div>
              <ul aria-live="polite">
                {LOCAL_PREREQUISITES.map((id) => {
                  const result = requirements?.find((entry) => entry.id === id);
                  const state = result?.state ?? "checking";
                  const label = !result ? t("checking") : requirementLabel(t, result);
                  return (
                    <li key={id} className="flex min-h-10 items-center gap-2.5 border-t border-current/10 px-4 py-1.5 text-sm first:border-t-0">
                      <StateDot state={state} />
                      <span className="flex-1 font-medium">{LOCAL_PREREQUISITE_INFO[id].name}</span>
                      <span className="text-right text-xs opacity-70">{label}</span>
                    </li>
                  );
                })}
              </ul>
              {requirements?.some((entry) => entry.state !== "ready") && (
                <p className="px-4 pt-1 pb-3 text-xs leading-relaxed opacity-70">
                  {t("requirementsAutomatic")}
                  {/* Install is the consent: what it does to Docker is said first. */}
                  {dockerRequirement?.state === "outdated" && ` ${t("dockerUpdateRestarts")}`}
                  {dockerRequirement?.state === "missing" && getDesktopBridge()?.platform !== "linux" && ` ${t("dockerLicenseNote")}`}
                </p>
              )}
            </div>
          </Enter>
          {/* Installing, updating or granting access to Docker all open a window. */}
          {dockerRequirement && ["missing", "outdated", "permission"].includes(dockerRequirement.state) && (
            <Enter index={4} className="mt-3">
              <ExpectedPrompts platform={getDesktopBridge()?.platform} />
            </Enter>
          )}
          <Enter index={4}>
            <p className="mt-5 text-xs leading-relaxed text-muted-foreground">{t("accountNote")}</p>
          </Enter>
          <Enter index={5}>
            <div className="mt-6 flex justify-end">
              <Button
                className="h-10 rounded-full px-5"
                disabled={requirements === null || installing}
                onClick={() => void install()}
              >
                {t("install")}
              </Button>
            </div>
          </Enter>
        </div>
      )}

      {step === "progress" && (
        <div key="progress">
          <Enter index={0}>
            <h1 className="font-display text-2xl font-semibold tracking-tight">{t("progressHeading")}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{t("progressLead")}</p>
          </Enter>
          <Enter index={1}>
            <InstallProgress
              entries={progress}
              release={choice?.release ?? ""}
              failureActions={(tool) => (
                <>
                  {tool && (
                    <button
                      type="button"
                      onClick={() => bridge.openToolDownload(tool)}
                      className="text-xs font-medium underline-offset-4 hover:underline"
                    >
                      {t("installManually")}
                    </button>
                  )}
                  <LogLink t={t} bridge={bridge} />
                </>
              )}
            />
          </Enter>
          {installError && (
            <p role="alert" className={cn("mt-3 text-sm", paused ? "text-muted-foreground" : "text-destructive")}>
              {t(paused ? "installPaused" : "installFailed")}
              {/* A failed step already shows its own line; an install refused
                  before any step (folder, already running) says why here. */}
              {!Object.values(progress).some((entry) => entry?.state === "failed") && ` — ${say(t, installError)}`}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            {installing ? (
              <Button variant="outline" className="rounded-full" onClick={() => bridge.cancelInstall()}>
                {t("cancel")}
              </Button>
            ) : (
              <>
                <Button variant="outline" className="rounded-full" onClick={() => setStep("install")}>
                  {t("back")}
                </Button>
                {installError && (
                  <Button className="rounded-full" onClick={() => void install()}>
                    {t("retry")}
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </Frame>
  );
}

/**
 * The update the local instance waits on (MIN-1368). Nothing has started yet:
 * any answer starts the instance, on the release it runs unless the person
 * updates.
 */
function UpdateQuestion({ t, release, installedRelease, onAnswer }: {
  t: T;
  release: string;
  installedRelease: string;
  onAnswer: (answer: UpdateAnswer) => void;
}) {
  return (
    <div key="update-question">
      <StepHeader
        index={0}
        title={t("updateQuestionHeading", { version: release })}
        lead={t("updateQuestionLead", { current: installedRelease })}
      />
      <Enter index={2}>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{t("updateQuestionHint")}</p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button variant="ghost" className="rounded-full" onClick={() => onAnswer("skip")}>
            {t("updateSkip")}
          </Button>
          <Button variant="outline" className="rounded-full" onClick={() => onAnswer("later")}>
            {t("updateLater")}
          </Button>
          <Button className="rounded-full" onClick={() => onAnswer("update")}>
            {t("updateNow")}
          </Button>
        </div>
      </Enter>
    </div>
  );
}

/**
 * The local instance while it starts or updates, and what to do when it
 * cannot (MIN-1147): the failure in plain words, the fix the app can run
 * (start, install or update Docker, give the account access), or a retry.
 */
function RuntimeView({
  t,
  status,
  release,
  accountName,
  bridge,
  onUseCloud,
  onOtherOptions,
}: {
  t: T;
  status: LocalRuntimeStatus;
  release: string;
  accountName: string | null;
  bridge: DesktopServerChoiceBridge;
  onUseCloud: () => void;
  onOtherOptions: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<InstallMessage | null>(null);
  const failed = status.phase === "failed";
  const updating = status.phase === "updating" || (failed && status.step !== undefined);
  const current = status.step ? UPDATE_STEPS.indexOf(status.step) : -1;
  const stopping = status.phase === "stopping";
  const heading = failed
    ? t("runtimeFailedHeading")
    : updating
      ? t("runtimeUpdatingHeading")
      : stopping
        ? t("runtimeStoppingHeading")
        : status.phase === "opening"
          ? t("runtimeOpeningHeading")
          : t("runtimeStartingHeading");
  const activity = stopping ? t("stoppingLocal") : status.phase === "opening" ? t("openingLocal") : t("startingLocal");
  // Starting says nothing the heading does not: only an update explains itself.
  const lead = updating && !failed ? t("runtimeUpdatingLead", { version: release }) : undefined;
  const fix = status.fix;
  const act = async () => {
    if (!fix) return;
    setBusy(true);
    setError(null);
    try {
      const result = fix === "retry" ? await bridge.retryRuntime() : await bridge.fixDocker(fix);
      if (result.error) setError(result.error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div key="runtime">
      <Enter index={0}>
        <h1 className="font-display text-2xl font-semibold tracking-tight">{heading}</h1>
        {/* Whose minddy this is: the person's own, on this computer. */}
        <MetaList className="mt-2 text-sm text-muted-foreground" items={[accountName, t("localFolderTitle")]} />
        {lead && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{lead}</p>}
      </Enter>
      {updating ? (
        <Enter index={1}>
          <ol className="mt-6 grid gap-1" aria-live="polite">
            {UPDATE_STEPS.map((id, index) => {
              const state = index < current ? "done" : index > current ? "pending" : failed ? "failed" : "running";
              return (
                <li key={id} className="grid grid-cols-[18px_1fr] items-center gap-x-3 py-2.5 text-sm">
                  <StateDot state={state} />
                  <span className={cn(state === "pending" && "text-muted-foreground")}>
                    {t(UPDATE_STEP_LABEL[id], { version: release })}
                  </span>
                  {index === current && status.detail && (
                    <span className={cn("col-start-2 mt-1 text-xs leading-relaxed break-words select-text", failed ? "text-destructive" : "text-muted-foreground")}>
                      {say(t, status.detail)}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </Enter>
      ) : (
        <Enter index={1}>
          <div className="mt-6 flex min-h-10 items-start gap-3 text-sm" aria-live="polite">
            {failed ? <StateDot state="failed" /> : <Spinner className="mt-0.5 size-[18px]" />}
            <span className={cn("leading-relaxed break-words select-text", failed ? "text-destructive" : "text-muted-foreground")}>
              {say(t, status.detail) || activity}
            </span>
          </div>
        </Enter>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {say(t, error)}
        </p>
      )}
      {/* Not during an update, which changes the data, nor while closing. */}
      {(status.phase === "starting" || status.phase === "opening") && (
        <Enter index={2}>
          <div className="mt-6 flex justify-end">
            <Button variant="outline" className="rounded-full" onClick={onUseCloud}>
              {t("useCloud")}
            </Button>
          </div>
        </Enter>
      )}
      {failed && (
        <Enter index={2}>
          {/* The update button is the consent: the restart is said first. */}
          {fix === "upgrade" && <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{t("dockerUpdateRestarts")}</p>}
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" className="rounded-full" disabled={busy} onClick={onUseCloud}>
              {t("useCloud")}
            </Button>
            <Button variant="outline" className="rounded-full" disabled={busy} onClick={onOtherOptions}>
              {t("runtimeOtherOptions")}
            </Button>
            {fix && (
              <Button className="rounded-full" disabled={busy} onClick={() => void act()}>
                {busy && <Spinner className="size-4" />}
                {t(FIX_LABEL[fix], { version: release })}
              </Button>
            )}
          </div>
        </Enter>
      )}
      {failed && (
        <Enter index={3}>
          <div className="mt-4 grid gap-2">
            <LogLink t={t} bridge={bridge} />
            <p className="text-xs leading-relaxed text-muted-foreground">{t("runtimeDiagnosticHint")}</p>
          </div>
        </Enter>
      )}
    </div>
  );
}

/**
 * Removes the instance the app installed (MIN-1297). The app's own page asks,
 * never one the instance serves, and the main process confirms in a native
 * dialog where the data can be kept.
 */
function RemoveView({ t, bridge, installed }: { t: T; bridge: DesktopServerChoiceBridge; installed: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<InstallMessage | null>(null);
  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await bridge.uninstall();
      if (result.error) setError(result.error);
    } catch {
      setError({ code: "uninstallFailed" });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div key="remove">
      <StepHeader index={0} title={t("removeTitle")} lead={t(installed ? "removeLead" : "removeNone")} />
      {error && (
        <div className="mt-6 grid gap-1.5">
          <p role="alert" className="text-sm leading-relaxed text-destructive">{say(t, error)}</p>
          <LogLink t={t} bridge={bridge} />
        </div>
      )}
      {installed && (
        <Enter index={2}>
          <div className="mt-6 flex items-center justify-end gap-3">
            {busy && <span role="status" className="text-sm text-muted-foreground">{t("removing")}</span>}
            <Button variant="destructive" className="rounded-full" disabled={busy} onClick={() => void remove()}>
              {busy && <Spinner className="size-4" />}
              {t("removeAction")}
            </Button>
          </div>
        </Enter>
      )}
    </div>
  );
}

function StepHeader({ index, title, lead }: { index: number; title: string; lead: string }) {
  return (
    <>
      <Enter index={index}>
        <h1 className="font-display text-2xl font-semibold tracking-tight">{title}</h1>
      </Enter>
      <Enter index={index + 1}>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{lead}</p>
      </Enter>
    </>
  );
}

interface Crumb {
  label: string;
  /** Absent on the current step, and while an installation runs. */
  onSelect?: () => void;
}

/**
 * The page around the steps. The brand sits top left, after the macOS window
 * buttons (`.auth-logo-row`), in the environment's colour. The breadcrumb
 * grows from it: the mark leads back to the app, each crumb to its
 * step. The colour of the page is in the choices, in minddy's pastels.
 */
function Frame({ env, crumbs, onHome, children }: { env: AppEnv; crumbs: Crumb[]; onHome?: () => void; children: ReactNode }) {
  const t = useTranslations("DesktopWelcome");
  const crumbClass = "rounded-full px-2 py-1 text-sm transition-colors [-webkit-app-region:no-drag]";
  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-background p-8">
      {/* Also the window's drag strip: this page has no app chrome around it. */}
      <nav aria-label={t("breadcrumbLabel")} className="auth-logo-row flex min-w-0 items-center gap-1 [-webkit-app-region:drag]">
        <button
          type="button"
          onClick={onHome}
          disabled={!onHome}
          aria-label={t("backToApp")}
          className="inline-flex shrink-0 items-center gap-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-100 [-webkit-app-region:no-drag]"
        >
          <MinddyLogo className={cn("h-7 w-auto text-foreground", ENV_LOGO_TINT[env])} />
        </button>
        <ol className="flex min-w-0 items-center gap-1">
          {crumbs.map((crumb, index) => {
            const current = index === crumbs.length - 1;
            return (
              <li key={crumb.label} className="flex min-w-0 items-center gap-1">
                <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden className={cn("size-3.5 shrink-0 text-muted-foreground/60", index === 0 && "ml-2")} />
                {crumb.onSelect && !current ? (
                  <button type="button" onClick={crumb.onSelect} className={cn(crumbClass, "text-muted-foreground hover:bg-control-hover hover:text-foreground")}>
                    {crumb.label}
                  </button>
                ) : (
                  <span
                    aria-current={current ? "page" : undefined}
                    className={cn(crumbClass, "truncate", current ? "font-medium text-foreground" : "text-muted-foreground")}
                  >
                    {crumb.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <main className="relative mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center py-10">{children}</main>
    </div>
  );
}
