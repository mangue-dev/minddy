"use client";

import { useAiRoleAvailable } from "@/lib/use-ai-availability";
import { projectPath } from "@/lib/app-urls";
import { allowInputAutoFocus } from "@/lib/mobile-sheet-focus";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, FileUploadIcon, UserAdd01Icon } from "@hugeicons/core-free-icons";
import { createUuid } from "@/lib/create-uuid";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAppRouter } from "@/lib/use-app-router";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Github, Gitlab } from "@/components/git/provider-icons";
import { useAuth } from "@/lib/auth-context";
import { useProjects } from "@/lib/projects-context";
import {
  isValidKey,
  normalizeKey,
  suggestKeyFromName,
} from "@/lib/project-key";
import { bindGitRepoApi } from "@/lib/git-integration-api";
import {
  importProjectIconApi,
  previewProjectIconApi,
  uploadProjectIconDataUrlApi,
} from "@/lib/projects-api";
import {
  clearPendingDraftId,
  setPendingDraftId,
  stepIndexOf,
  PROJECT_WIZARD_STEPS,
  type DraftRepo,
  type DraftSeed,
  type ProjectDraft,
  type ProjectDraftInput,
  type ProjectWizardStep,
} from "@/lib/project-draft";
import { putSeedHandoff } from "@/lib/project-seed-handoff";
import { announceProjectCreated } from "@/lib/project-created";
import { MAX_IMPORT_CSV_BYTES } from "@/lib/import/types";
import { getRepoProvider } from "@/lib/repo-providers";
import { GitConnectWizard } from "@/components/git/git-connect-wizard";
import { useGitAvailable } from "@/lib/use-capability";
import { ProjectOrb } from "@/components/project-orb";
import {
  ProjectIconPicker,
  type ProjectIconChoice,
} from "@/components/project-icon-picker";
import {
  WizardDialog,
  type WizardStep,
} from "@/components/wizard/wizard-dialog";
import { ImportGuideBlock } from "@/components/import/import-guide";
import { HelpHint } from "@/components/settings/help-hint";
import { CloseProjectDraftDialog } from "@/components/close-project-draft-dialog";
import { OnboardingJoinDialog } from "@/components/home/onboarding-join-dialog";
import { useAnalytics } from "@/lib/use-analytics";
import { useCanInvite } from "@/lib/use-public-reachability";
import { useTrackView } from "@/lib/use-track-view";
import { TruncatedText } from "@/components/ui/truncated-text";
import { CODE_DEVICES_KEY, PROJECTS_KEY } from "@/lib/query-keys";
import { WizardCodeFolderPicker, type WizardCodeFolders } from "@/components/code-agent/wizard-code-folders";
import { askCodeMachineApi } from "@/lib/code-sessions-api";
import { linkCodeRepoHere, useCodeBridge } from "@/lib/code-agent/use-code-desktop";

/**
 * Project creation wizard (MIN-62, MIN-171): Project → Icon → Git
 * repository → Import → Finishings.
 * The form is that of all minddy wizards — modal, progression,
 * animation, and buttons: `WizardDialog` (components/wizard/wizard-dialog.tsx).
 * This file only describes its steps and what they trigger.
 *
 * The project is only created at the LAST step: everything above is a
 * DRAFT (name, key, favicon resolved but not stored, repository chosen but not
 * related). Closing the wizard en route therefore does not leave a project half empty
 * configured behind you. In return, each step must know how to work
 * without project:
 * - the icon only resolves the favicon (`/api/account/project-icon`),
 * the actual import follows the creation;
 * - the deposit is chosen at the ACCOUNT level (`/api/account/git-connections`), the
 * connection follows creation;
 * - the project id is pulled here, so that the orb shown in the wizard is
 * that of the created project.
 *
 * This draft is no longer lost when closed: as soon as it has a name, it
 * is registered on the server side (lib/project-draft.ts, table `project_drafts`) and
 * takes a line in the sidebar, in place of the project it will become.
 * We return to the stage where we left off, from one session to the next.
 *
 * The GitHub installation / GitLab OAuth leaves the page in full screen: the
 * draft is saved before leaving, `sessionStorage` only keeps
 * the id, and the callback returns to `/home?setup=git` where `ProjectDraftResume`
 * reopens the wizard to the “Deposit” step.
 *
 * The import step collects a CSV without writing anything; after project
 * creation the import continues on the new project board through
 * `?setup=import`.
 *
 * Inviting people is not a step here (MIN-1105): the getting-started tour
 * and the project's Share button do it once the project exists.
 */

/** Resumption of the wizard on a draft — resumed manually, or after a redirect. */
export interface ProjectSetupResumeState {
  draft: ProjectDraft;
  /** Connection freshly created by callback — opens the repository selector. */
  connectionId: string | null;
  /**
   * Return from a round trip to the git provider: we reopen at the stage
   * “Deposit”, where we started from, and not at the recorded stage — the exit
   * of the app was not an abandonment, it was the middle of a gesture.
   */
  fromGit?: boolean;
}

const PROVIDER_ICON = { github: Github, gitlab: Gitlab } as const;

export function CreateProjectWizard({
  open,
  onOpenChange,
  resume,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** New object on each restart — triggers initialization at the git stage. */
  resume: ProjectSetupResumeState | null;
}) {
  const router = useAppRouter();
  const t = useTranslations("Projects");
  const tSettings = useTranslations("Settings");
  const tCommon = useTranslations("Common");
  const tIssue = useTranslations("Issue");
  const tCode = useTranslations("CodeMachines");
  const locale = useLocale();
  const codeBridge = useCodeBridge();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const {
    projects,
    createProject,
    updateProject,
    saveProjectDraft,
    deleteProjectDraft,
  } = useProjects();
  const { track } = useAnalytics();
  // Nobody else reaches a local instance (MIN-1166): no team to join there.
  const canJoin = useCanInvite();
  const createdProjectRef = useRef<Awaited<ReturnType<typeof createProject>> | null>(null);
  /** One number per opening of the wizard, bumped by `reset()`. The close
      button stays live while `finish()` runs: a result that comes back after
      the wizard was closed belongs to an opening that no longer exists, and
      must not write into the fresh one. */
  const sessionRef = useRef(0);

  const [stepIndex, setStepIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Does the draft already have a baseline? What decides, at the exit, if it
  // is something to delete — not if there is something to record,
  // which depends only on the name.
  const [draftExists, setDraftExists] = useState(false);
  const [closePromptOpen, setClosePromptOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  // “Project” stage. `draftId` is the id of the future project: the seed of the orb
  // must be known before creation, otherwise the preview lies.
  const [draftId, setDraftId] = useState<string>(() => createUuid());
  // The seed of the orb if we relaunched it here - otherwise the id acts, like
  // for a project that never relaunched its own.
  const [orbSeed, setOrbSeed] = useState<string | null>(null);
  const previewOrbSeed = orbSeed ?? draftId;
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [keyTouched, setKeyTouched] = useState(false);
  // The last PROPOSED name. What distinguishes “the field carries a proposition”
  // of “the field bears a chosen name”: as long as it holds, we offer to draw from it
  // another ; as soon as the user writes, the name is theirs.

  // “Icon” step: nothing is stored until the project exists — we
  // keep enough to replay the choice at creation (favicon to re-import, or
  // already compressed image to send).
  const [icon, setIcon] = useState<ProjectIconChoice>({ kind: "none" });
  const iconPreviewUrl = icon.kind === "none" ? null : icon.previewUrl;
  // The website address as typed. It is kept apart from the choice, which only
  // changes once the site's icon was found.
  const [siteUrl, setSiteUrl] = useState("");
  const [siteRefused, setSiteRefused] = useState(false);

  // “Git repository” step — everything counts, no project involved.
  // The repository is chosen in the shared Git wizard, which opens over this
  // one; `gitResumeConnectionId` is the connection the forge just created,
  // when the user comes back from it.
  const [gitWizardOpen, setGitWizardOpen] = useState(false);
  const [gitResumeConnectionId, setGitResumeConnectionId] = useState<string | null>(null);
  const [repo, setRepo] = useState<DraftRepo | null>(null);
  // The repository folder on each computer, linked once the project exists.
  // Kept out of the draft: a local path never reaches the server's copy.
  const [codeFolders, setCodeFolders] = useState<WizardCodeFolders>({});

  // “Import” stage. It collects, it does not write: the CSV remains a `File`
  // in memory, no network call here, the project does not exist yet.
  const [csvFile, setCsvFile] = useState<File | null>(null);
  // A CSV does not fit in sessionStorage: the detour via the git provider
  // forget it. We ask it again, and we SAY it — otherwise the empty drop zone
  // looks like a bug.
  const [csvLost, setCsvLost] = useState(false);
  const csvInputRef = useRef<HTMLInputElement>(null);

  // “Finishing” stage. Automatic assignment is proposed ENABLED: this is the setting
  // that we want by default on a new project, and unchecking it remains one click away.
  const [smartAssignChoice, setSmartAssignEnabled] = useState(true);
  // Without AI (MIN-851) the switch is not offered and assignment stays manual.
  const aiAvailable = useAiRoleAvailable("llm");
  const smartAssignEnabled = aiAvailable && smartAssignChoice;

  // Without GitHub or GitLab on this instance (MIN-863), no repository can be
  // chosen, so the Git step is not part of the wizard.
  const gitAvailable = useGitAvailable();
  const steps = useMemo<readonly ProjectWizardStep[]>(
    () => gitAvailable ? PROJECT_WIZARD_STEPS : PROJECT_WIZARD_STEPS.filter((id) => id !== "git"),
    [gitAvailable],
  );
  const step: ProjectWizardStep = steps[Math.min(stepIndex, steps.length - 1)];

  /** The primer as it is at this moment — deduced, never stored two
   * times: this is what the draft carries and what `finish()` replays. */
  const seed: DraftSeed | null = useMemo(() => (csvFile ? { kind: "import" } : null), [csvFile]);

  /** An OPTIONAL step where nothing has been placed says "Skip", not
   * " Continue ". Both progress the same — but “Continue” on one step
   *  empty step would imply that something has been added. */
  const skipLabel = (empty: boolean) =>
    empty ? tCommon("skip") : undefined;

  const reset = useCallback(() => {
    sessionRef.current += 1;
    createdProjectRef.current = null;
    setStepIndex(0);
    setSubmitting(false);
    setError(null);
    setDraftExists(false);
    setClosePromptOpen(false);
    setJoinOpen(false);
    setDraftId(createUuid());
    setOrbSeed(null);
    setName("");
    setKey("");
    setKeyTouched(false);
    setIcon({ kind: "none" });
    setSiteUrl("");
    setSiteRefused(false);
    setGitWizardOpen(false);
    setGitResumeConnectionId(null);
    setRepo(null);
    setCodeFolders({});
    setCsvFile(null);
    setCsvLost(false);
    setSmartAssignEnabled(true);
  }, []);

  // Resumption of a draft: it takes its place again, and we reopen where we
  // had left it — at the saved step, or at the git step if we return
  // a round trip to the provider (deposit selector open if the
  // connection has been created).
  useEffect(() => {
    if (!resume) return;
    const { draft } = resume;
    createdProjectRef.current = null;
    setDraftId(draft.id);
    setOrbSeed(draft.orbSeed);
    setName(draft.name);
    setKey(draft.key);
    setKeyTouched(draft.keyTouched);
    setIcon(draft.icon);
    setSiteUrl(draft.icon.kind === "site" ? draft.icon.siteUrl : "");
    setSiteRefused(false);
    setRepo(draft.repo);
    // The CSV did not make the trip (see `DraftSeed`): the drop zone
    // leaves empty, with the note that explains why.
    setCsvFile(null);
    setCsvLost(draft.seed?.kind === "import");
    setSmartAssignEnabled(draft.smartAssignEnabled);
    setDraftExists(true);
    // A draft saved at the Git step resumes at the next one when this
    // instance no longer offers Git.
    const saved: ProjectWizardStep = resume.fromGit ? "git" : PROJECT_WIZARD_STEPS[stepIndexOf(draft)];
    const index = steps.indexOf(saved);
    setStepIndex(index >= 0 ? index : steps.indexOf("seed"));
    setGitResumeConnectionId(resume.connectionId);
    setGitWizardOpen(resume.connectionId !== null);
  }, [resume, steps]);

  // Wizard's Funnel (MIN-78): opening, step seen, abandonment. Without
  // “abandoned”, we would only see the projects created — never the step that
  // made you drop out (the AutoKap lesson: it was the obligatory GitHub step).
  useTrackView(open, "opened", () =>
    track("project_wizard_opened", {
      source: resume?.fromGit ? "resume" : resume ? "draft" : "sidebar",
    }),
  );
  // Key = step: each step reached is counted once, go back
  // back does not count it again (“how many people reached step N”).
  useTrackView(open, step, () => track("project_wizard_step_viewed", { step }));

  /** The complete state of the wizard, as it is saved. */
  const snapshot = (): ProjectDraftInput => ({
    id: draftId,
    orbSeed,
    name: name.trim(),
    key,
    keyTouched,
    step,
    seed,
    icon,
    repo,
    smartAssignEnabled,
  });

  /** Closes for good: nothing left waiting, everything reset. */
  const closeWizard = useCallback(() => {
    clearPendingDraftId();
    setClosePromptOpen(false);
    reset();
    onOpenChange(false);
  }, [onOpenChange, reset]);

  /** “I will resume” output: the draft goes to the base, the modal closes. */
  const saveAndClose = async () => {
    try {
      await saveProjectDraft(snapshot());
    } catch (err) {
      // Nothing is recorded and the modal remains open: the entry is still
      // there, and closing now would lose it for good.
      setClosePromptOpen(false);
      toast.error((err as Error).message);
      return;
    }
    track("project_wizard_draft_saved", { step });
    closeWizard();
  };

  /** “I give it up” output: the draft already recorded goes with it. */
  const discardAndClose = () => {
    track("project_wizard_abandoned", { last_step: step });
    if (draftExists) {
      void deleteProjectDraft(draftId).catch((err: Error) => {
        console.error("[create-project-wizard] draft delete failed:", err);
      });
    }
    closeWizard();
  };

  const handleOpenChange = (next: boolean) => {
    if (next) {
      onOpenChange(true);
      return;
    }
    // As soon as there is a name, there is a draft to propose: we do not close
    // on entering without asking. Without a name, there is nothing to show in the
    // sidebar — and nothing to keep.
    if (name.trim()) {
      setClosePromptOpen(true);
      return;
    }
    discardAndClose();
  };

  /** Return to steps already validated only (stepper + return link). */
  const goToStep = (target: number) => {
    if (submitting) return;
    if (target < 0 || target >= stepIndex) return;
    setError(null);
    setStepIndex(target);
  };


  // ── “Prime” step ─────────────────────────── ───────────────────────────
  const handleCsvFile = (file: File) => {
    if (file.size > MAX_IMPORT_CSV_BYTES) {
      toast.error(tSettings("importErrorTooLarge"));
      return;
    }
    setCsvFile(file);
    setCsvLost(false);
  };

  /** Exit the bootstrap step, regardless of the path ("Continue",
   * “Skip”, the link to Numo): the choice is counted once, there. */
  const leaveSeedStep = (chosen: DraftSeed | null) => {
    track("project_wizard_seed_chosen", { seed: chosen?.kind ?? "none" });
    setStepIndex((i) => i + 1);
  };

  // ── “Project” stage ─────────────────────────── ───────────────────────────
  const handleNameChange = (value: string) => {
    setName(value);
    if (!keyTouched) setKey(suggestKeyFromName(value));
  };


  /**
   * The emergency exit of the “name” step, on the existing project side: this is not
   * a project to create that we had is that of the team to join. THE
   * wizard remains open underneath — we haven't decided anything, we came to read how
   * on s'y prend.
   */
  const openJoin = () => {
    // An abandonment which is not one: without this event, these accounts will
    // read like dropouts at the name stage.
    track("project_wizard_join_opened");
    setJoinOpen(true);
  };

  const submitProjectStep = () => {
    setError(null);
    const finalKey = normalizeKey(key);
    if (!name.trim()) {
      setError(t("nameRequired"));
      return;
    }
    if (!isValidKey(finalKey)) {
      setError(t("keyInvalid"));
      return;
    }
    // The key is unique per owner: checking it here avoids discovering the
    // conflict three steps later, at the time of creation. The server remains the judge
    // (another tab, another device) — it's just an advanced safeguard.
    if (projects.some((p) => p.owner_id === user?.id && p.key === finalKey)) {
      setError(t("keyTaken", { key: finalKey }));
      return;
    }
    setKey(finalKey);
    setStepIndex((i) => i + 1);
  };

  // ── "Icon" step ────────────────────────────────────────────────────────
  const changeSiteUrl = (next: string) => {
    setSiteUrl(next);
    setSiteRefused(false);
    setError(null);
  };

  /** Another source was chosen: an address left in the field no longer counts. */
  const changeIcon = (choice: ProjectIconChoice) => {
    setIcon(choice);
    changeSiteUrl("");
  };

  /** Resolves `true` once the site's icon is the project's; says why otherwise. */
  const importSiteIcon = async (): Promise<boolean> => {
    const url = siteUrl.trim();
    const session = sessionRef.current;
    setSubmitting(true);
    setSiteRefused(false);
    setError(null);
    try {
      const { icon_url } = await previewProjectIconApi(url);
      if (session !== sessionRef.current) return false;
      setIcon({ kind: "site", previewUrl: icon_url, siteUrl: url });
      return true;
    } catch (err) {
      if (session !== sessionRef.current) return false;
      setSiteRefused(true);
      setError(t("iconSiteFailed", { reason: (err as Error).message }));
      return false;
    } finally {
      if (session === sessionRef.current) setSubmitting(false);
    }
  };

  /** An address typed and not imported is a choice too (MIN-1297): Continue
      imports it, and stays on the step when the site gives no icon. */
  const leaveIconStep = async () => {
    if (submitting) return;
    const url = siteUrl.trim();
    const imported = icon.kind === "site" && icon.siteUrl === url;
    if (url && !imported && !(await importSiteIcon())) return;
    setSiteRefused(false);
    setError(null);
    setStepIndex((i) => i + 1);
  };

  // ── “Git repository” step ────────────────────────────────────────────────
  /** The forge is about to take the page: the draft goes to the database
      first, and sessionStorage keeps its id. The callback returns to
      /home?setup=git, where ProjectDraftResume reopens the wizard here. */
  const saveDraftBeforeLeaving = async () => {
    await saveProjectDraft(snapshot());
    setDraftExists(true);
    setPendingDraftId(draftId);
  };

  // ── Creation (last step) ────────────────────── ───────────────────────
  const finish = async () => {
    if (submitting) return;
    /**
     * Closing the wizard while this runs (its close button stays live) ends
     * this opening: nothing below may write into the fresh wizard. What still
     * happens depends on how far it got. Closed before the create request is
     * sent: no project is created, the close wins. Closed after: the project
     * exists whatever the wizard does, so its setup (icon, repository,
     * settings, invitations the user confirmed with Finish) still completes
     * and the success toast says it exists, but the user is not navigated
     * away from where they chose to stay.
     */
    const session = sessionRef.current;
    const stale = () => session !== sessionRef.current;
    setSubmitting(true);
    setError(null);


    // A failed page write may be retried here or resumed from its saved draft.
    let created = createdProjectRef.current ?? projects.find((p) => p.id === draftId);
    try {
      // The language of the interface leaves WITH the creation: it becomes the
      // language of the project team, the one into which Numo will translate the
      // foreign returns. This is the only time you can read it — the app
      // fits in a cookie, never on the account.
      if (!created) {
        if (stale()) return;
        created = await createProject({
          id: draftId,
          orb_seed: orbSeed,
          name: name.trim(),
          key,
          locale,
        });
        track("project_created", {
          has_icon: icon.kind !== "none",
          has_git_link: !!repo,
        });
      }
      if (!stale()) createdProjectRef.current = created;
    } catch (err) {
      if (stale()) {
        toast.error((err as Error).message);
        return;
      }
      // Name, key already taken, plan limit: everything is settled in the first step,
      // and the draft remains intact — nothing has been lost.
      setStepIndex(0);
      setError((err as Error).message);
      setSubmitting(false);
      return;
    }

    // The project exists: its draft has nothing left to keep.
    clearPendingDraftId();
    if (draftExists) {
      void deleteProjectDraft(draftId).catch((err: Error) => {
        console.error("[create-project-wizard] draft delete failed:", err);
      });
    }

    // From here the project EXISTS: each of the finishes can fail without
    // call creation into question. We say it, we continue, we don't cancel anything.
    const enrich = async (label: string, run: () => Promise<unknown>) => {
      try {
        await run();
        return true;
      } catch (err) {
        console.error(`[create-project-wizard] ${label} failed:`, err);
        toast.error((err as Error).message);
        return false;
      }
    };

    if (icon.kind === "site") {
      await enrich("icon", () =>
        importProjectIconApi(created.id, icon.siteUrl),
      );
    } else if (icon.kind === "file") {
      // The preview is the compressed image itself: placing it on the project does not
      // asks for nothing more than to send it back as is.
      await enrich("icon", () =>
        uploadProjectIconDataUrlApi(created.id, icon.previewUrl),
      );
    }
    if (repo) {
      const linked = await enrich("git bind", () =>
        bindGitRepoApi(created.id, repo.connectionId, repo.externalRepoId),
      );
      if (linked) track("project_git_linked", { provider: repo.provider });
    }
    for (const folder of Object.values(codeFolders)) {
      await enrich("code folder", async () => {
        if (folder.deviceId === null) {
          const choice = codeBridge ? await linkCodeRepoHere(codeBridge, created.id, folder.path) : null;
          if (choice?.status === "not_git") throw new Error(tSettings("codeRepoNotGit"));
          if (choice?.status !== "chosen") throw new Error(tCode("folderFailed"));
          return;
        }
        const answer = await askCodeMachineApi(folder.deviceId, {
          kind: "link_repo", projectId: created.id, path: folder.path,
        });
        if (answer.status === "failed") {
          throw new Error(answer.reason === "device_offline"
            ? tCode("folderOffline", { machine: folder.machineName })
            : answer.reason === "not_git" ? tSettings("codeRepoNotGit") : tCode("folderFailed"));
        }
      });
    }
    if (Object.values(codeFolders).some((folder) => folder.deviceId !== null)) {
      void queryClient.invalidateQueries({ queryKey: CODE_DEVICES_KEY });
    }
    if (smartAssignEnabled) {
      await enrich("assign settings", () =>
        updateProject(created.id, { smart_assign_enabled: smartAssignEnabled }),
      );
    }
    // The icon and settings are applied after creation: the cached list
    // already dates back before.
    void queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
    track("project_wizard_completed", {
      has_git_link: !!repo,
      smart_assign_enabled: smartAssignEnabled,
    });
    toast.success(t("wizardDoneToast", { name: created.name }));
    if (stale()) return;
    setSubmitting(false);
    // `closeWizard` and not `handleOpenChange`: the project is created, there is no
    // no more draft to offer to keep.
    closeWizard();

    const importFile = seed?.kind === "import" ? csvFile : null;
    announceProjectCreated({ projectId: created.id, seeded: importFile !== null });
    // A CSV import continues on the new project's board.
    if (importFile) {
      putSeedHandoff({ kind: "import", file: importFile });
      router.push(`${projectPath(created)}?setup=import`);
    } else {
      router.push(projectPath(created));
    }
  };

  const RepoIcon = repo ? PROVIDER_ICON[repo.provider] : null;

  /**
   * The steps, described, in the order of `PROJECT_WIZARD_STEPS`.
   */
  const stepDefs: Record<
    ProjectWizardStep,
    WizardStep<ProjectWizardStep>
  > = {
    project: {
      id: "project",
      title: t("wizardProjectTitle"),
      // Not a project to create but a team to join: the way there sits with
      // the step's buttons, between Continue and Back (MIN-907).
      secondaryAction: canJoin
        ? { label: t("wizardJoinLink"), icon: UserAdd01Icon, onClick: openJoin }
        : undefined,
      subtitle: t("dialogDescription", {
        entityPlural: tIssue("entityPlural").toLowerCase(),
      }),
      content: (
        <div className="flex flex-col gap-2">
          {/* Side by side on a computer, stacked on a phone (MIN-907). */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <label htmlFor="project-name" className="text-sm font-medium">
                {t("nameLabel")}
              </label>
              <Input
                id="project-name"
                autoFocus={allowInputAutoFocus()}
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder={t("namePlaceholder")}
              />
            </div>
            <div className="flex w-full shrink-0 flex-col gap-1.5 sm:w-28">
              {/* The key requires an explanation, not a permanent hint under the
 field: it fits in a tooltip when hovering over the "i", and the
 subtitle of the step talks about the project. */}
              <div className="flex items-center gap-1">
                <label htmlFor="project-key" className="text-sm font-medium">
                  {t("keyLabel")}
                </label>
                {/* A tap opens it as well as a hover: a tooltip never opened on
                    a phone (MIN-907). */}
                <HelpHint label={t("keyTooltipLabel")}>
                  {t("keyTooltip", {
                    entityPlural: tIssue("entityPlural").toLowerCase(),
                    key: key || "MIND",
                  })}
                </HelpHint>
              </div>
              <Input
                id="project-key"
                required
                value={key}
                onChange={(e) => {
                  setKeyTouched(true);
                  setKey(normalizeKey(e.target.value));
                }}
                className="font-mono uppercase tracking-wide"
                maxLength={5}
              />
            </div>
          </div>

        </div>
      ),
    },

    icon: {
      id: "icon",
      title: t("wizardIconTitle"),
      subtitle: t("wizardIconDesc"),
      content: (
        <ProjectIconPicker
          seed={previewOrbSeed}
          iconUrl={iconPreviewUrl}
          siteUrl={siteUrl}
          siteInvalid={siteRefused}
          importing={submitting}
          onSiteUrlChange={changeSiteUrl}
          onImportSite={() => void importSiteIcon()}
          onChanged={changeIcon}
          onSeedChanged={setOrbSeed}
        />
      ),
    },

    git: {
      id: "git",
      title: t("wizardGitTitle"),
      subtitle: t("wizardGitDesc"),
      submitLabel: skipLabel(!repo && Object.keys(codeFolders).length === 0),
      content: (
        <div className="flex flex-col gap-3">
          {repo && RepoIcon ? (
            <>
              <div className="flex items-center gap-3 rounded-2xl border border-border p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <RepoIcon className="size-5" strokeWidth={1.5} />
                </span>
                <div className="min-w-0 flex-1 text-left">
                  <TruncatedText text={repo.fullName} className="truncate text-sm font-medium" />
                  <p className="truncate text-xs text-muted-foreground">
                    {getRepoProvider(repo.provider).displayName}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="self-center bg-transparent text-xs text-muted-foreground hover:bg-transparent hover:text-foreground"
                onClick={() => setRepo(null)}
              >
                {tCommon("remove")}
              </Button>
            </>
          ) : (
            <Button type="button" variant="outline" className="h-10 w-full" onClick={() => setGitWizardOpen(true)}>
              {tSettings("gitChooseRepo")}
            </Button>
          )}
          <WizardCodeFolderPicker projectName={name.trim()} folders={codeFolders} onChange={setCodeFolders} />
        </div>
      ),
    },

    seed: {
      id: "seed",
      title: t("wizardSeedImportTitle"),
      subtitle: t("wizardSeedImportDesc"),
      submitLabel: skipLabel(!seed),
      content: (
        <div className="flex flex-col gap-3">
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleCsvFile(file);
            }}
          />
          {csvFile ? (
            // Second time: the file is here, and imported once the project exists.
            <div className="flex items-center gap-3 rounded-2xl border border-border p-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <HugeiconsIcon icon={FileUploadIcon} className="size-5" strokeWidth={1.5} />
              </span>
              <div className="min-w-0 flex-1 text-left">
                <TruncatedText text={csvFile.name} className="truncate text-sm font-medium" />
                <p className="truncate text-xs text-muted-foreground">{t("wizardSeedFileReady")}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={tCommon("remove")}
                onClick={() => {
                  setCsvFile(null);
                  if (csvInputRef.current) csvInputRef.current.value = "";
                }}
              >
                <HugeiconsIcon icon={Cancel01Icon} />
              </Button>
            </div>
          ) : (
            // First time: where the issues come from, how to export them
            // there, and the file.
            <>
              <ImportGuideBlock foldSteps />
              <Button type="button" variant="outline" className="h-11 w-full gap-2" onClick={() => csvInputRef.current?.click()}>
                <HugeiconsIcon icon={FileUploadIcon} />
                {t("wizardSeedChooseFile")}
              </Button>
              {csvLost && (
                <p className="text-center text-xs text-muted-foreground">{t("wizardSeedFileLost")}</p>
              )}
            </>
          )}
        </div>
      ),
    },

    finish: {
      id: "finish",
      title: t("wizardFinishTitle"),
      subtitle: t("wizardFinishSubtitle"),
      submitLabel: t("wizardFinish"),
      content: (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3 rounded-2xl border border-border p-4">
            {/* Square rounded to the ratio of the project cards (≈ 0.28 — 11px @ 40px),
 bordered to remain readable when the imported favicon is round or
 transparent. */}
            <ProjectOrb
              seed={previewOrbSeed}
              iconUrl={iconPreviewUrl}
              className="size-10 rounded-[11px] border border-border"
            />
            <div className="min-w-0 flex-1 text-left">
              <TruncatedText text={name} className="truncate text-sm font-medium" />
              <p className="truncate text-xs text-muted-foreground">
                <span className="mr-2 font-mono">{key}</span>{" "}
                {repo ? repo.fullName : gitAvailable ? t("wizardNoRepo") : null}
              </p>
            </div>
          </div>
          {aiAvailable ? (
          <label className="flex items-start justify-between gap-4 rounded-2xl border border-border p-4">
            <span className="flex min-w-0 flex-col gap-0.5 text-left">
              <span className="text-sm font-medium">
                {t("wizardSmartAssignLabel")}
              </span>
              <span className="text-xs leading-relaxed text-muted-foreground">
                {t("wizardSmartAssignDesc")}
              </span>
            </span>
            <Switch
              checked={smartAssignEnabled}
              onCheckedChange={setSmartAssignEnabled}
            />
          </label>
          ) : null}
        </div>
      ),
    },
  };

  return (
    <>
      <WizardDialog
        open={open}
        onOpenChange={handleOpenChange}
        label={t("newProject")}
        steps={steps.map((id) => stepDefs[id])}
        stepIndex={stepIndex}
        onStepIndexChange={goToStep}
        submitting={submitting}
        error={error}
        onSubmit={(id) => {
          if (id === "project") submitProjectStep();
          else if (id === "icon") void leaveIconStep();
          else if (id === "seed") leaveSeedStep(seed);
          else if (id === "finish") void finish();
          else setStepIndex((i) => i + 1);
        }}
      />
      {/* What we ask at closing: keep, give up, or return. Mounted
 in brother of the wizard (and not inside) — the wizard remains open under
 until we decide, and "Continue configuration" makes it
 as we left it. */}
      <CloseProjectDraftDialog
        open={closePromptOpen}
        onOpenChange={setClosePromptOpen}
        onSave={() => void saveAndClose()}
        onDiscard={discardAndClose}
      />

      {/* The procedure to follow to get invited — the same as in step 1 of
 onboarding, except for one word: the wizard opens from anywhere, so
 the invitation is announced where it is waiting from everywhere, the inbox. */}
      <GitConnectWizard
        open={gitWizardOpen}
        onOpenChange={(next) => {
          setGitWizardOpen(next);
          if (!next) setGitResumeConnectionId(null);
        }}
        target={{
          kind: "draft",
          onPicked: setRepo,
          onConnectStart: (provider) => track("git_connection_started", { provider }),
          beforeLeave: saveDraftBeforeLeaving,
        }}
        resumeConnectionId={gitResumeConnectionId}
      />

      {canJoin && <OnboardingJoinDialog open={joinOpen} onOpenChange={setJoinOpen} />}
    </>
  );
}
