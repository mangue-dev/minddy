import { projectPath } from "./app-urls";
import { useAiRoleAvailable } from "@/lib/use-ai-availability";
import type { AppIcon } from "@/components/icon";
import { useMemo } from "react";
import { BrainIcon, Mic01Icon, AppWindowIcon as AppWindow, AiAutoRotateIcon as CycleIcon, Analytics01Icon, BlurIcon, ChartLineData01Icon, Copy01Icon, LaptopIcon, ServerStack01Icon, Link01Icon, Moon02Icon, PlayIcon, SearchList01Icon, Sun01Icon, UserCheck01Icon, BellRingIcon as BellRing, Mail01Icon as Mail, CalendarClockIcon, CodeSimpleIcon as Code2, Download, Folder01Icon, GitBranchIcon as GitBranch, GitPullRequestIcon as GitPullRequest, ImportIcon, InboxIcon as Inbox, KeyRoundIcon as KeyRound, Languages, ListPlus, Target01Icon, LockIcon, LogOut, MessageMultiple01Icon as MessagesSquare, Palette, PlugIcon as Plug, RepeatIcon as Repeat, Settings02Icon as Settings2, Shield01Icon, ShieldOff, Sparkles, TagsIcon as Tags, TicketIcon as Ticket, Trash2, TriangleAlertIcon, Upload01Icon as Upload, ViewOffIcon, UserGroupIcon as Users, UserIcon as User } from "@hugeicons/core-free-icons";
import { useTranslations } from "next-intl";
import { useDesktopWindowMaterial } from "@/lib/desktop/use-window-material";
import { useCanShareLinks } from "@/lib/use-public-reachability";
import { useCodeBridge } from "@/lib/code-agent/use-code-desktop";
import { useRuntimeConfig } from "@/lib/runtime-config-provider";
import { SECRET_ICON, SMART_FILL_ICON } from "@/components/feature-icons";

/**
 * The catalog of settings sections — the table that the ⌘K palette reads and
 * the settings screens themselves.
 *
 * A settings section lives in three places: the `<SettingsGroup>` card that
 * renders it, the tab which contains it, and the pallet line which leads to it. The
 * full path (page → tab → anchor → highlight) only makes sense if the
 * three say the same thing, hence a single table: `SETTINGS_SECTIONS` gives
 * the identifiers (placed in DOM anchor by `SettingsGroup anchor=…`, typed, so
 * a typo doesn't compile), `useSettingsSections()` gives the
 * palette lines, and `lib/settings-sections.test.ts` checks that each entry in the
 * catalog is actually rendered somewhere — otherwise the line would exist
 * in ⌘K and wouldn't take you anywhere.
 */

/** The default open tab for each screen (the one that `?tab=` can omit).
 * "Account settings" opens on the preferences; the profile has its own entry
 * (`?tab=profile`) under the user's name. */
export const ACCOUNT_SETTINGS_DEFAULT_TAB = "preferences";
export const PROJECT_SETTINGS_DEFAULT_TAB = "general";

/** `/settings` tabs — keys are `?tab=` values. */
export type AccountSettingsTab =
  | "profile"
  | "security"
  | "preferences"
  | "hidden-projects"
  | "issues"
  | "smart-fill"
  | "cycles"
  | "inbox"
  | "numo"
  | "code"
  | "ai"
  | "mcp"
  | "git"
  | "data";

/**
 * Former `/settings?tab=` values and the tab that now holds their cards
 * (MIN-737). Shared links, bookmarks and restored app tabs keep landing on
 * the right content instead of falling back to the default tab.
 */
export const ACCOUNT_SETTINGS_TAB_ALIASES: Readonly<Record<string, AccountSettingsTab>> = {
  // The former "AI & Numo" tab (split by MIN-954): its links led to the keys.
  agent: "ai",
  "mcp-clients": "mcp",
};

/** The `/projects/<id>/settings` tabs. */
export type ProjectSettingsTab =
  | "general"
  | "categories"
  | "members"
  | "recurrences"
  | "smart-fill"
  | "feedback"
  | "git"
  | "code"
  | "secrets"
  | "import"
  | "integrations"
  | "shares";

/**
 * Former project `?tab=` values (MIN-1251): assignment and the AI
 * instructions had a tab each before Smart Fill gathered them.
 */
export const PROJECT_SETTINGS_TAB_ALIASES: Readonly<Record<string, ProjectSettingsTab>> = {
  "smart-assign": "smart-fill",
  "ai-instructions": "smart-fill",
};

/**
 * The project settings tabs a member or reader can open (MIN-962). Settings
 * belong to the owner: everyone else sees the General tab (read-only identity
 * and statistics, hide or leave the project), the read-only member list, the
 * Code tab, where each person sets the project's folder on their own
 * computers (MIN-1321), and the Secrets tab, which says whom to ask to anyone
 * without access (MIN-1277).
 */
export const PROJECT_SETTINGS_MEMBER_TABS: readonly ProjectSettingsTab[] = [
  "general",
  "members",
  "code",
  "secrets",
];

/**
 * The settings tabs of AI features (MIN-851): an account without AI does not
 * see them, nor their sections in ⌘K. Settings → AI, where a key is added,
 * always stays.
 */
export const AI_ACCOUNT_SETTINGS_TABS: readonly AccountSettingsTab[] = ["smart-fill", "numo"];
export const AI_PROJECT_SETTINGS_TABS: readonly ProjectSettingsTab[] = ["smart-fill"];

/** Sections of AI features on tabs that stay: feedback's review and translation, the security scan. */
const AI_SETTINGS_SECTIONS: readonly SettingsSectionId[] = [
  "project-feedback-review",
  "project-feedback-translation",
  "project-pr-security",
];

/** Sections that need an embedding model (MIN-1182): issue indexing. */
const EMBEDDING_SETTINGS_SECTIONS: readonly SettingsSectionId[] = ["account-issue-indexing"];

/**
 * Sections about what the project shows outside, which a local instance has
 * nobody to show to (MIN-1297). Their tab stays reachable while something is
 * still shared, so search does not lead to it.
 */
const SHARING_SETTINGS_SECTIONS: readonly SettingsSectionId[] = ["project-feedback-board", "project-shares"];

/** Whether a settings tab is shown to an account, given whether it has AI. */
export function isSettingsTabShown(tab: AccountSettingsTab | ProjectSettingsTab, hasAi: boolean): boolean {
  return hasAi ||
    !(AI_ACCOUNT_SETTINGS_TABS as readonly string[]).includes(tab) &&
    !(AI_PROJECT_SETTINGS_TABS as readonly string[]).includes(tab);
}

/** Whether the viewer can open a project settings tab. */
export function canOpenProjectSettingsTab(
  tab: ProjectSettingsTab,
  isOwner: boolean,
): boolean {
  return isOwner || PROJECT_SETTINGS_MEMBER_TABS.includes(tab);
}

/**
 * The audience of a project section: an explicit one wins, and a section on
 * an owner-only tab is the owner's, so ⌘K and the settings filter never offer
 * a member a section on a tab they cannot open.
 */
export function projectSectionAudience(
  tab: ProjectSettingsTab,
  audience: SettingsSection["audience"],
): SettingsSection["audience"] {
  if (audience) return audience;
  return PROJECT_SETTINGS_MEMBER_TABS.includes(tab) ? undefined : "owner";
}

/**
 * The identifier of a section. Stable and never translated: it is both
 * the DOM anchor (`settingsSectionAnchor`), the `?section=` parameter of the URL and
 * the identifier of the palette line (therefore the key to favorites and stats).
 */
export const SETTINGS_SECTIONS = {
  accountProfile: "account-profile",
  accountStatistics: "account-statistics",
  accountSecurity: "account-security",
  accountSessions: "account-sessions",
  accountAppearance: "account-appearance",
  accountLanguage: "account-language",
  accountWeekStart: "account-week-start",
  accountTheme: "account-theme",
  accountThemeLight: "account-theme-light",
  accountThemeDark: "account-theme-dark",
  accountTransparency: "account-transparency",
  accountDesktopTransparency: "account-desktop-transparency",
  accountDictation: "account-dictation",
  accountDictationVocabulary: "account-dictation-vocabulary",
  accountHiddenProjects: "account-hidden-projects",
  accountDesktop: "account-desktop",
  accountCodeMachines: "account-code-machines",
  accountCodePullRequests: "account-code-pull-requests",
  accountCodeAgents: "account-code-agents",
  accountCodeWorktrees: "account-code-worktrees",
  // The id predates MIN-737, when the card held every issue preference. It
  // now names the Assignment card; keeping it preserves palette favorites.
  accountIssues: "account-issues",
  accountStartingWork: "account-starting-work",
  accountAutoAssignStart: "account-auto-assign-start",
  accountPromptAutoStart: "account-prompt-auto-start",
  accountSmartFill: "account-smart-fill",
  accountSmartFillScope: "account-smart-fill-scope",
  accountSmartFillObjectives: "account-smart-fill-objectives",
  accountSmartFillRelations: "account-smart-fill-relations",
  accountIssueIndexing: "account-issue-indexing",
  accountNumo: "account-numo",
  accountNumoStatus: "account-numo-status",
  accountNumoMemory: "account-numo-memory",
  accountNumoBackground: "account-numo-background",
  accountNumoWatches: "account-numo-watches",
  accountCyclesEnable: "account-cycles",
  accountCyclesCadence: "account-cycles-cadence",
  accountCyclesCapture: "account-cycles-capture",
  accountNotifications: "account-notifications",
  accountNotificationsPullRequests: "account-notifications-pull-requests",
  accountNotificationsAgents: "account-notifications-agents",
  accountPushDevices: "account-push-devices",
  accountEmail: "account-email",
  accountMcp: "account-mcp",
  accountAgentSetup: "account-agent-setup",
  accountMcpClients: "account-mcp-clients",
  accountConnectedApps: "account-connected-apps",
  accountGitConnections: "account-git-connections",
  accountAiProvider: "account-ai-provider",
  accountAiUsages: "account-ai-usages",
  accountAnalytics: "account-analytics",
  accountDataImport: "account-data-import",
  accountDataExport: "account-data-export",
  accountDataDelete: "account-data-delete",

  projectGeneral: "project-general",
  projectStatistics: "project-statistics",
  projectVisibility: "project-visibility",
  projectLeave: "project-leave",
  projectDanger: "project-danger",
  projectCategories: "project-categories",
  projectMembers: "project-members",
  projectRecurrences: "project-recurrences",
  projectSmartAssign: "project-smart-assign",
  projectAiInstructions: "project-ai-instructions",
  projectFeedbackBoard: "project-feedback-board",
  projectFeedbackApi: "project-feedback-api",
  projectFeedbackReview: "project-feedback-review",
  projectFeedbackTranslation: "project-feedback-translation",
  projectFeedbackParticipants: "project-feedback-participants",
  projectGit: "project-git",
  projectPrSecurity: "project-pr-security",
  projectCodeRepo: "project-code-repo",
  projectSecrets: "project-secrets",
  projectImport: "project-import",
  projectIntegrations: "project-integrations",
  projectShares: "project-shares",
} as const;

export type SettingsSectionId =
  (typeof SETTINGS_SECTIONS)[keyof typeof SETTINGS_SECTIONS];

/** The `id` DOM of a section's map — the prefix prevents collisions. */
export function settingsSectionAnchor(id: SettingsSectionId): string {
  return `settings-section-${id}`;
}

/** The URL parameter that the settings screen consumes to expand + highlight. */
export const SETTINGS_SECTION_PARAM = "section";

export type SettingsSection = {
  id: SettingsSectionId;
  /** Account (`/settings`) or project (`/projects/<id>/settings`). */
  scope: "account" | "project";
  tab: AccountSettingsTab | ProjectSettingsTab;
  icon: AppIcon;
  /** The title of the card or row, WORD FOR WORD — the palette line
   *  announces what it lands on. */
  title: string;
  /** For a single setting (a row inside a card): the card that contains it,
   *  shown as context in the settings filter and searchable in ⌘K. */
  parentTitle?: string;
  /** The tab that contains it, displayed in dim context next to the title. */
  tabLabel: string;
  /** Search terms, FR **and** EN: they are not displayed, so the two
 * languages ​​coexist and the line is found regardless of the one on the screen. */
  keywords: string[];
  /** Section reserved for the project owner (or others) — otherwise, the
 * palette would offer “Sensitive Zone” to anyone who will never see it. */
  audience?: "owner" | "member";
};

/** The URL that opens the section: correct page, correct tab, anchor to drop down. */
export function settingsSectionHref(
  section: SettingsSection,
  projectId?: string,
): string {
  const base =
    section.scope === "account"
      ? "/settings"
      : projectPath(projectId ?? "", "settings");
  const defaultTab =
    section.scope === "account"
      ? ACCOUNT_SETTINGS_DEFAULT_TAB
      : PROJECT_SETTINGS_DEFAULT_TAB;
  const params = new URLSearchParams();
  // The default tab does not need to be said: the shell removes it from the URL
  // as soon as you come back to it by hand, you might as well not put it there.
  if (section.tab !== defaultTab) params.set("tab", section.tab);
  params.set(SETTINGS_SECTION_PARAM, section.id);
  return `${base}?${params.toString()}`;
}

/**
 * The catalog resolved in the screen language. Called by the application shell
 * (the ⌘K lines); the cards only read `SETTINGS_SECTIONS`.
 */
export function useSettingsSections(): SettingsSection[] {
  const tAccount = useTranslations("Account");
  const tSecurity = useTranslations("AccountSecurity");
  const tData = useTranslations("AccountData");
  const tAnalytics = useTranslations("Analytics");
  const tCycles = useTranslations("Cycles");
  const tNotifications = useTranslations("NotificationSettings");
  const tPush = useTranslations("Push");
  const tEmail = useTranslations("EmailSettings");
  // Product email exists only where the instance sends it (MIN-1217).
  const productEmailEnabled = useRuntimeConfig().productEmailEnabled === true;
  const tNav = useTranslations("Nav");
  const tRecurrence = useTranslations("Recurrence");
  const tSettings = useTranslations("Settings");
  const tCodeMachines = useTranslations("CodeMachines");
  const tLanguage = useTranslations("Language");
  const desktopMaterialSupported = useDesktopWindowMaterial().state?.supported === true;
  // The code agent's device settings exist only in a desktop app that has it (MIN-1132).
  const codeAgentAvailable = useCodeBridge() !== null;
  const tStats = useTranslations("Stats");
  const tProjectStats = useTranslations("ProjectStats");
  const hasAi = useAiRoleAvailable("llm");
  const hasEmbedding = useAiRoleAvailable("embedding");
  const canShare = useCanShareLinks();

  return useMemo(() => {
    const accountTabs: Record<AccountSettingsTab, string> = {
      profile: tAccount("profileTab"),
      security: tAccount("securityTab"),
      preferences: tAccount("preferencesTab"),
      "hidden-projects": tAccount("hiddenProjectsTitle"),
      code: tAccount("codeTab"),
      issues: tAccount("issuesTab"),
      "smart-fill": tAccount("smartFillTab"),
      cycles: tAccount("cyclesTab"),
      inbox: tAccount("inboxTab"),
      numo: tAccount("numoTab"),
      ai: tAccount("aiTab"),
      mcp: tAccount("mcpTab"),
      git: tAccount("gitTab"),
      data: tAccount("dataTab"),
    };
    const projectTabs: Record<ProjectSettingsTab, string> = {
      general: tSettings("generalTab"),
      categories: tSettings("categoriesTab"),
      members: tSettings("membersTab"),
      recurrences: tSettings("recurrencesTab"),
      "smart-fill": tSettings("smartFillTab"),
      feedback: tSettings("feedbackTab"),
      git: tSettings("gitTab"),
      code: tSettings("codeTab"),
      secrets: tSettings("secretsTab"),
      import: tSettings("importTab"),
      integrations: tSettings("integrationsTab"),
      shares: tSettings("sharesTab"),
    };

    const account = (
      s: Omit<SettingsSection, "scope" | "tabLabel"> & { tab: AccountSettingsTab },
    ): SettingsSection => ({
      ...s,
      scope: "account",
      tabLabel: accountTabs[s.tab],
    });
    const project = (
      s: Omit<SettingsSection, "scope" | "tabLabel"> & { tab: ProjectSettingsTab },
    ): SettingsSection => ({
      ...s,
      scope: "project",
      tabLabel: projectTabs[s.tab],
      audience: projectSectionAudience(s.tab, s.audience),
    });

    const sections: SettingsSection[] = [
      // ── Account ─────────────────────────────────────────────────────────
      account({
        id: SETTINGS_SECTIONS.accountProfile,
        tab: "profile",
        icon: User,
        title: tAccount("profileSectionTitle"),
        keywords: [
          "profil", "profile", "nom", "name", "pseudo", "username",
          "avatar", "photo", "email", "adresse", "identité", "identite",
          "modifier", "edit",
        ],
      }),
      // Statistics moved into the profile (MIN-737): the words people used to
      // reach the former page must still land on it.
      account({
        id: SETTINGS_SECTIONS.accountStatistics,
        tab: "profile",
        icon: ChartLineData01Icon,
        title: tStats("title"),
        keywords: [
          "statistiques", "statistics", "stats", "activité", "activite",
          "activity", "série", "serie", "streak", "historique", "history",
          "rythme", "rhythm", "charge", "workload", "terminés", "termines",
          "completed",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountSecurity,
        tab: "security",
        icon: LockIcon,
        title: tSecurity("title"),
        keywords: [
          "sécurité", "securite", "security", "2fa", "mfa", "totp", "otp",
          "double authentification", "two-factor", "deux facteurs",
          "authenticator", "mot de passe", "password",
          "codes de secours", "recovery codes",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountSessions,
        tab: "security",
        icon: LogOut,
        title: tSecurity("sessionsTitle"),
        keywords: [
          "sessions", "session", "appareils", "devices", "déconnexion",
          "deconnexion", "sign out", "log out", "déconnecter", "deconnecter",
          "autres appareils", "other devices", "ordinateurs", "computers",
          "applications connectées", "applications connectees", "connected apps",
          "clés api", "cles api", "api keys",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountAppearance,
        tab: "preferences",
        icon: Palette,
        title: tNav("appearance"),
        keywords: [
          "apparence", "appearance", "thème", "theme", "sombre", "dark",
          "clair", "light", "langue", "language", "préférences", "preferences",
        ],
      }),
      // Single settings of the Appearance card: each one is a word people
      // type, and landing on the row beats landing on a five-row card.
      account({
        id: SETTINGS_SECTIONS.accountLanguage,
        tab: "preferences",
        icon: Languages,
        title: tLanguage("title"),
        parentTitle: tNav("appearance"),
        keywords: [
          "langue", "language", "français", "francais", "english", "anglais",
          "deutsch", "español", "espanol", "italiano", "português", "portugues",
          "traduction", "translation",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountWeekStart,
        tab: "preferences",
        icon: CalendarClockIcon,
        title: tAccount("weekStartTitle"),
        parentTitle: tNav("appearance"),
        keywords: [
          "semaine", "week", "lundi", "monday", "dimanche", "sunday",
          "samedi", "saturday", "calendrier", "calendar", "woche", "semana",
          "settimana",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountTheme,
        tab: "preferences",
        icon: Sun01Icon,
        title: tAccount("themeTitle"),
        parentTitle: tNav("appearance"),
        keywords: [
          "thème", "theme", "sombre", "dark", "clair", "light", "système",
          "systeme", "system", "mode",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountThemeLight,
        tab: "preferences",
        icon: Palette,
        title: tAccount("themeLightPresetTitle"),
        parentTitle: tNav("appearance"),
        keywords: [
          "palette", "couleurs", "colors", "colours", "clair", "light",
          "thème", "theme",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountThemeDark,
        tab: "preferences",
        icon: Moon02Icon,
        title: tAccount("themeDarkPresetTitle"),
        parentTitle: tNav("appearance"),
        keywords: [
          "palette", "couleurs", "colors", "colours", "sombre", "dark",
          "thème", "theme",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountTransparency,
        tab: "preferences",
        icon: BlurIcon,
        title: tAccount("themeTransparencyTitle"),
        parentTitle: tNav("appearance"),
        keywords: [
          "transparence", "transparency", "verre", "glass", "flou", "blur",
          "vibrancy",
        ],
      }),
      // A device setting of the desktop app (MIN-810): listed only where the
      // window can paint its material, like the row it lands on.
      ...(desktopMaterialSupported ? [account({
        id: SETTINGS_SECTIONS.accountDesktopTransparency,
        tab: "preferences",
        icon: BlurIcon,
        title: tAccount("desktopTransparencyTitle"),
        parentTitle: tNav("appearance"),
        keywords: [
          "transparence", "transparency", "flou", "blur", "vibrancy",
          "acrylic", "bureau", "desktop", "fenêtre", "fenetre", "window",
        ],
      })] : []),
      account({
        id: SETTINGS_SECTIONS.accountDictation,
        tab: "preferences",
        icon: Mic01Icon,
        title: tAccount("dictationSectionTitle"),
        keywords: [
          "dictée", "dictee", "dictation", "voix", "voice", "vocal", "micro",
          "microphone", "transcription", "nettoyage", "cleanup", "clean up",
          "brut", "raw", "préférences", "preferences",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountDictationVocabulary,
        tab: "preferences",
        icon: Mic01Icon,
        title: tAccount("vocabularyTitle"),
        parentTitle: tAccount("dictationSectionTitle"),
        keywords: [
          "vocabulaire", "vocabulary", "mots", "words", "dictionnaire",
          "dictionary", "remplacement", "replacement", "orthographe",
          "spelling", "dictée", "dictee", "dictation", "transcription",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountHiddenProjects,
        tab: "hidden-projects",
        icon: ViewOffIcon,
        title: tAccount("hiddenProjectsTitle"),
        keywords: [
          "projets masqués", "projets masques", "hidden projects", "masquer",
          "hide", "réafficher", "reafficher", "show", "afficher", "unhide",
          "sidebar", "barre latérale", "navigation", "projet", "project",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountDesktop,
        tab: "preferences",
        icon: LaptopIcon,
        title: tAccount("desktopSectionTitle"),
        keywords: [
          "bureau", "desktop", "application", "app", "mac", "macos",
          "windows", "linux", "télécharger", "telecharger", "download",
          "installer", "install", "version", "mise à jour", "mise a jour",
          "update", "serveur", "server",
        ],
      }),
      // The machines that run code agents, listed and managed from every device (MIN-1212).
      account({
        id: SETTINGS_SECTIONS.accountCodeMachines,
        tab: "code",
        icon: ServerStack01Icon,
        title: tCodeMachines("title"),
        keywords: [
          "ordinateur", "ordinateurs", "computer", "computers", "machine", "machines", "runner",
          "serveur", "server", "vps", "mac mini", "appairer", "pair", "ajouter", "add",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountCodePullRequests,
        tab: "code",
        icon: GitPullRequest,
        title: tAccount("codePullRequestsTitle"),
        keywords: [
          "pull request", "merge request", "pr", "mr", "auto-merge", "auto-fix", "merge", "fix", "ci",
          "fusion automatique", "correction automatique", "fusionner", "corriger",
          "open", "implement", "ouvrir", "ouverture automatique", "implémentation",
        ],
      }),
      ...(codeAgentAvailable ? [account({
        id: SETTINGS_SECTIONS.accountCodeAgents,
        tab: "code",
        icon: Code2,
        title: tAccount("codeAgentsTitle"),
        keywords: [
          "agent", "agents", "code", "claude", "claude code", "codex", "opencode", "antigravity", "gemini", "copilot", "kimi", "acp",
          "cli", "terminal", "connexion", "sign in", "login",
          "account", "accounts", "subscription", "compte", "comptes", "abonnement",
        ],
      }), account({
        id: SETTINGS_SECTIONS.accountCodeWorktrees,
        tab: "code",
        icon: GitBranch,
        title: tAccount("worktreesTitle"),
        keywords: [
          "worktree", "worktrees", "dossier", "folder", "branche", "branch", "disque", "disk",
          "espace", "space", "stockage", "storage", "nettoyer", "clean", "supprimer", "remove",
        ],
      })] : []),
      account({
        id: SETTINGS_SECTIONS.accountIssues,
        tab: "issues",
        icon: UserCheck01Icon,
        title: tAccount("assignmentTitle"),
        keywords: [
          "assignation", "assignment", "assigner", "assign", "auto-assign",
          "créer", "creer", "create", "tickets", "issues", "moi", "me",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountStartingWork,
        tab: "issues",
        icon: PlayIcon,
        title: tAccount("startingWorkTitle"),
        keywords: [
          "démarrer", "demarrer", "start", "commencer", "en cours",
          "in progress", "tickets", "issues",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountAutoAssignStart,
        tab: "issues",
        icon: UserCheck01Icon,
        title: tAccount("autoAssignStartLabel"),
        parentTitle: tAccount("startingWorkTitle"),
        keywords: [
          "assignation", "assignment", "assigner", "assign", "démarrer",
          "demarrer", "start", "auto-assign",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountPromptAutoStart,
        tab: "issues",
        icon: Copy01Icon,
        title: tAccount("promptAutoStartLabel"),
        parentTitle: tAccount("startingWorkTitle"),
        keywords: [
          "prompt", "copier", "copy", "démarrer", "demarrer", "start",
          "agent", "tâche", "tache", "task", "carnet", "notebook",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountSmartFill,
        tab: "smart-fill",
        icon: SMART_FILL_ICON,
        title: tAccount("smartFillTitle"),
        keywords: [
          "smart fill", "smart-fill", "smartfill", "remplissage", "remplir",
          "fill", "priorité", "priorite", "priority", "effort",
          "catégories", "categories", "objectif", "objective", "ia", "ai",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountSmartFillScope,
        tab: "smart-fill",
        icon: ListPlus,
        title: tAccount("smartFillScopeTitle"),
        keywords: [
          "smart fill", "smart-fill", "smartfill", "créés", "crees",
          "created", "triage", "remplir", "fill", "réévaluer", "reevaluer",
          "re-evaluate", "reevaluate", "modifiés", "modifies", "edited",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountSmartFillObjectives,
        tab: "smart-fill",
        icon: Target01Icon,
        title: tAccount("smartFillObjectivesTitle"),
        keywords: [
          "smart fill", "smart-fill", "smartfill", "objectifs", "objectives",
          "objective", "objectif", "couleur", "color", "date cible",
          "target date", "remplir", "fill", "nom", "name", "noms", "names",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountSmartFillRelations,
        tab: "smart-fill",
        icon: Link01Icon,
        title: tAccount("smartFillRelationsTitle"),
        keywords: [
          "smart fill", "smart-fill", "relations", "liens", "links",
          "lier", "link", "liés", "lies", "related", "doublons",
          "duplicates",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountIssueIndexing,
        tab: "smart-fill",
        icon: SearchList01Icon,
        title: tAccount("issueIndexingTitle"),
        keywords: [
          "indexation", "indexing", "index", "indexer", "recherche",
          "search", "sémantique", "semantique", "semantic", "vecteurs",
          "vectors", "embeddings", "smart fill",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountCyclesEnable,
        tab: "cycles",
        icon: CycleIcon,
        title: tCycles("enableTitle"),
        keywords: [
          "cycle", "cycles", "sprint", "quinzaine", "fortnight",
          "itération", "iteration", "activer", "enable",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountCyclesCadence,
        tab: "cycles",
        icon: CalendarClockIcon,
        title: tCycles("cadenceTitle"),
        keywords: [
          "cadence", "cycle", "durée", "duree", "duration", "semaine",
          "week", "quinzaine", "fortnight", "jour de début", "start day",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountCyclesCapture,
        tab: "cycles",
        icon: ListPlus,
        title: tCycles("captureTitle"),
        keywords: [
          "cycle", "ajout automatique", "auto-add", "capture", "remplir",
          "fill", "automatique", "automatic",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountNotifications,
        tab: "inbox",
        icon: Inbox,
        title: tNotifications("projectsTitle"),
        keywords: [
          "notifications", "notification", "inbox", "alertes", "alerts",
          "mentions", "assignations", "assignments", "commentaires",
          "comments", "pages", "feedback",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountNotificationsPullRequests,
        tab: "inbox",
        icon: Code2,
        title: tNotifications("pullRequestsTitle"),
        keywords: [
          "notifications", "notification", "inbox", "alertes", "alerts",
          "pull request", "merge request", "review", "approval", "changes",
          "merge", "ci",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountNotificationsAgents,
        tab: "inbox",
        icon: MessagesSquare,
        title: tNotifications("agentsTitle"),
        keywords: [
          "notifications", "notification", "inbox", "alertes", "alerts",
          "agent", "claude code", "codex", "numo", "routine", "routines",
          "questions", "messages",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountPushDevices,
        tab: "inbox",
        icon: BellRing,
        title: tPush("devicesTitle"),
        keywords: [
          "push", "notifications système", "notifications systeme",
          "system notifications", "appareil", "appareils", "device", "devices",
          "téléphone", "telephone", "phone", "mobile", "navigateur", "browser",
          "pwa", "alertes", "alerts", "web push",
        ],
      }),
      ...(productEmailEnabled ? [account({
        id: SETTINGS_SECTIONS.accountEmail,
        tab: "inbox",
        icon: Mail,
        title: tEmail("title"),
        keywords: [
          "email", "e-mail", "mail", "courriel", "newsletter", "annonces",
          "announcements", "désinscription", "desinscription", "unsubscribe",
          "premiers pas", "getting started", "alertes", "alerts",
        ],
      })] : []),
      account({
        id: SETTINGS_SECTIONS.accountAiProvider,
        tab: "ai",
        icon: KeyRound,
        title: tAccount("aiProviderTitle"),
        keywords: [
          "ia", "ai", "clé", "cle", "key", "api", "byok", "openai",
          "anthropic", "provider", "quota", "budget",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountAiUsages,
        tab: "ai",
        icon: KeyRound,
        title: tAccount("aiUsagesTitle"),
        keywords: [
          "ia", "ai", "usage", "usages", "numo", "modèle", "modele", "model",
          "fournisseur", "provider", "automatisations", "automations",
          "dictée", "dictee", "voice", "retours", "feedback",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountNumoMemory,
        tab: "numo",
        icon: BrainIcon,
        title: tAccount("numoMemoryTitle"),
        keywords: [
          "numo", "mémoire", "memoire", "memory", "souvenirs", "memories",
          "préférences", "preferences", "retenir", "remember", "oublier", "forget",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountNumoBackground,
        tab: "numo",
        icon: BrainIcon,
        title: tAccount("numoBackgroundTitle"),
        keywords: [
          "numo", "arrière-plan", "arriere-plan", "background", "proactif",
          "proactive", "journal", "réveil", "reveil", "wake", "autonome",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountNumoWatches,
        tab: "numo",
        icon: CalendarClockIcon,
        title: tAccount("numoWatchesTitle"),
        keywords: [
          "numo", "rappels", "rappel", "reminders", "reminder", "veille", "watch",
          "quand", "when", "plus tard", "later",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountNumoStatus,
        tab: "numo",
        icon: Ticket,
        title: tAccount("numoIssuesTitle"),
        keywords: [
          "numo", "statut", "status", "tickets créés", "tickets crees",
          "created issues", "triage", "backlog", "assistant",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountMcpClients,
        tab: "mcp",
        icon: Plug,
        title: tAccount("mcpClientsTab"),
        keywords: ["mcp", "numo", "notion", "linear", "google", "connectors", "oauth"],
      }),
      account({
        id: SETTINGS_SECTIONS.accountMcp,
        tab: "mcp",
        icon: Plug,
        title: tAccount("mcpSectionTitle"),
        keywords: [
          "mcp", "agent", "claude", "cursor", "windsurf", "codex", "opencode",
          "connecter", "connect", "serveur", "server", "oauth",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountAgentSetup,
        tab: "mcp",
        icon: Plug,
        title: tAccount("agentSetupTitle"),
        keywords: [
          "mcp", "agent", "mémoire", "memoire", "memory", "documentation",
          "pages", "prompt", "setup", "configurer", "claude", "codex", "cursor",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountConnectedApps,
        tab: "mcp",
        icon: AppWindow,
        title: tAccount("connectedAppsTitle"),
        keywords: [
          "applications", "apps", "connectées", "connectees", "connected",
          "oauth", "autorisation", "authorization", "révoquer", "revoquer",
          "revoke", "déconnecter", "deconnecter", "disconnect",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountGitConnections,
        tab: "git",
        icon: GitBranch,
        title: tAccount("gitConnectionsTitle"),
        keywords: [
          "git", "github", "gitlab", "comptes", "accounts", "connexion",
          "connection", "dépôt", "depot", "repo", "repository",
          "déconnecter", "deconnecter", "disconnect",
          "identité", "identite", "identity", "en mon nom", "in my name",
          "autoriser", "authorize", "révoquer", "revoquer", "revoke",
          "pull request", "pr",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountAnalytics,
        tab: "data",
        icon: Analytics01Icon,
        title: tAnalytics("title"),
        keywords: [
          "audience", "analytics", "mesure", "statistiques", "posthog",
          "cookies", "consentement", "consent", "vie privée", "vie privee",
          "privacy", "rgpd", "gdpr", "suivi", "tracking",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountDataImport,
        tab: "data",
        icon: Upload,
        title: tData("importTitle"),
        keywords: [
          "import", "importer", "transfer", "transfert", "données", "donnees",
          "data", "instance", "self-hosted", "cloud", "json",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountDataExport,
        tab: "data",
        icon: Download,
        title: tData("exportTitle"),
        keywords: [
          "export", "exporter", "données", "donnees", "data", "json",
          "télécharger", "telecharger", "download", "rgpd", "gdpr",
        ],
      }),
      account({
        id: SETTINGS_SECTIONS.accountDataDelete,
        tab: "data",
        icon: Trash2,
        title: tData("deleteTitle"),
        keywords: [
          "supprimer", "suppression", "delete", "compte", "account",
          "effacer", "fermer", "close", "rgpd", "gdpr",
        ],
      }),

      // ── Project ───────────────────────────── ─────────────────────────────
      project({
        id: SETTINGS_SECTIONS.projectGeneral,
        tab: "general",
        icon: Settings2,
        title: tSettings("generalSectionTitle"),
        keywords: [
          "général", "general", "nom", "name", "clé", "cle", "key",
          "icône", "icone", "icon", "projet", "project", "renommer",
          "rename",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectStatistics,
        tab: "general",
        icon: ChartLineData01Icon,
        title: tProjectStats("title"),
        keywords: [
          "statistiques", "statistics", "stats", "élan", "elan", "momentum",
          "graphique", "chart", "pull request", "contributeurs",
          "contributors", "graphe", "graph", "relations",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectVisibility,
        tab: "general",
        icon: ViewOffIcon,
        title: tSettings("hideProjectLabel"),
        parentTitle: tSettings("dangerZoneTitle"),
        keywords: [
          "masquer", "hide", "cacher", "visibilité", "visibilite",
          "visibility", "sidebar", "barre latérale", "navigation",
          "projet", "project", "archiver", "archive",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectLeave,
        tab: "general",
        icon: LogOut,
        audience: "member",
        title: tSettings("leaveProjectLabel"),
        parentTitle: tSettings("dangerZoneTitle"),
        keywords: [
          "quitter", "leave", "partir", "projet", "project", "membre",
          "member",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectDanger,
        tab: "general",
        icon: TriangleAlertIcon,
        title: tSettings("dangerZoneTitle"),
        keywords: [
          "supprimer", "delete", "zone sensible", "danger", "corbeille",
          "trash", "projet", "project",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectCategories,
        tab: "categories",
        icon: Tags,
        title: tSettings("categoriesTab"),
        keywords: [
          "catégories", "categories", "categorie", "labels", "étiquettes",
          "etiquettes", "tags",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectMembers,
        tab: "members",
        icon: Users,
        title: tSettings("membersTab"),
        keywords: [
          "membres", "members", "inviter", "invite", "invitation",
          "équipe", "equipe", "team", "rôle", "role", "accès", "acces",
          "access",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectRecurrences,
        tab: "recurrences",
        icon: Repeat,
        title: tRecurrence("title"),
        keywords: [
          "récurrent", "recurrent", "récurrences", "recurrences",
          "recurring", "répéter", "repeter", "repeat", "hebdomadaire",
          "weekly", "mensuel", "monthly", "quotidien", "daily",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectSmartAssign,
        tab: "smart-fill",
        icon: SMART_FILL_ICON,
        title: tSettings("smartAssignTitle"),
        // "smart assign" was the feature's name until MIN-1251: people still type it.
        keywords: [
          "smart fill", "smart-fill", "smart assign", "assignation", "assignment", "assigné", "assigne",
          "assignee", "règles", "regles", "rules", "répartition",
          "repartition", "automatique", "automatic",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectAiInstructions,
        tab: "smart-fill",
        icon: SMART_FILL_ICON,
        title: tSettings("aiInstructionsTab"),
        keywords: [
          "smart fill", "smart-fill", "instructions", "consignes",
          "langue", "language", "titres", "titles", "priorité", "priorite",
          "priority", "ia", "ai",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectFeedbackBoard,
        tab: "shares",
        icon: MessagesSquare,
        title: tSettings("boardTitle"),
        keywords: [
          "feedback", "board", "public", "votes", "retours", "collaboration",
          "sso", "canal", "channel", "onglets", "tabs",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectFeedbackApi,
        tab: "feedback",
        icon: Code2,
        title: tSettings("feedbackChannelApiTitle"),
        keywords: [
          "feedback", "api", "clé", "cle", "key", "serveur", "server",
          "endpoint", "intégrer", "integrer", "integrate", "canal",
          "channel",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectFeedbackReview,
        tab: "feedback",
        icon: Sparkles,
        title: tSettings("feedbackReviewTitle"),
        keywords: [
          "feedback", "revue", "review", "numo", "modération", "moderation",
          "ia", "ai", "filtrer", "filter",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectFeedbackTranslation,
        tab: "feedback",
        icon: Languages,
        title: tSettings("feedbackTranslationTitle"),
        keywords: [
          "feedback", "retours", "traduction", "translation", "translate",
          "langue", "language", "langues", "languages", "numo", "ia", "ai",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectFeedbackParticipants,
        tab: "feedback",
        icon: ShieldOff,
        title: tSettings("feedbackParticipantsTitle"),
        keywords: [
          "feedback", "participants", "visiteurs", "visitors", "effacer",
          "erase", "supprimer", "delete", "droit à l'oubli", "right to be forgotten",
          "rgpd", "gdpr", "données personnelles", "donnees personnelles",
          "personal data", "email",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectGit,
        tab: "git",
        icon: GitBranch,
        title: tSettings("gitTab"),
        keywords: [
          "git", "github", "gitlab", "dépôt", "depot", "repo", "repository",
          "lier", "link", "branche", "branch", "pull request",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectPrSecurity,
        tab: "git",
        icon: Shield01Icon,
        title: tSettings("prSecurityLabel"),
        parentTitle: tSettings("gitTab"),
        keywords: [
          "security", "sécurité", "securite", "vulnerability", "vulnérabilité", "faille",
          "scan", "analyse", "pull request", "pr", "jev", "ai", "ia",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectCodeRepo,
        tab: "code",
        icon: Folder01Icon,
        title: tSettings("codeRepoLabel"),
        keywords: [
          "dossier", "folder", "dépôt", "depot", "repository", "repo", "local",
          "ordinateur", "computer", "runner", "agent", "code", "clone",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectSecrets,
        tab: "secrets",
        icon: SECRET_ICON,
        title: tSettings("secretsTab"),
        keywords: [
          "secret", "secrets", "mot de passe", "mots de passe", "password", "passwords", "jeton", "token",
          "clé", "cle", "key", ".env", "env", "identifiants", "credentials", "coffre", "coffre-fort", "vault",
          "certificat", "certificate",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectImport,
        tab: "import",
        icon: ImportIcon,
        title: tSettings("importTab"),
        keywords: [
          "import", "importer", "csv", "linear", "jira", "github",
          "migrer", "migrate", "migration",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectIntegrations,
        tab: "integrations",
        icon: Plug,
        title: tSettings("integrationsTab"),
        keywords: [
          "intégrations", "integrations", "clés api", "cles api",
          "api keys", "webhook", "webhooks", "jetons", "tokens", "mcp",
        ],
      }),
      project({
        id: SETTINGS_SECTIONS.projectShares,
        tab: "shares",
        icon: Link01Icon,
        title: tSettings("sharesTab"),
        keywords: [
          "partage", "partages", "share", "shared", "lien", "liens", "link", "links",
          "public", "publié", "published", "invités", "guests", "visites", "visits",
        ],
      }),
    ];
    return sections.filter((section) =>
      isSettingsTabShown(section.tab, hasAi) && (hasAi || !AI_SETTINGS_SECTIONS.includes(section.id)) &&
      (hasEmbedding || !EMBEDDING_SETTINGS_SECTIONS.includes(section.id)) &&
      (canShare || !SHARING_SETTINGS_SECTIONS.includes(section.id)));
  }, [hasAi, hasEmbedding, canShare,
    tAccount,
    tSecurity,
    tData,
    tCycles,
    tNotifications,
    tPush,
    tEmail,
    productEmailEnabled,
    tNav,
    tRecurrence,
    tSettings,
    tCodeMachines,
    tLanguage,
    tStats,
    tProjectStats,
    desktopMaterialSupported,
    codeAgentAvailable,
  ]);
}
