"use client";

import { useAiRoleAvailable } from "@/lib/use-ai-availability";
import { useTranslations } from "next-intl";
import { AiAutoRotateIcon as CycleIcon, GitBranchIcon as GitBranch, InboxIcon as Inbox, CodeSimpleIcon as Code2, LockIcon, PlugIcon as Plug, ShieldCheckIcon as ShieldCheck, SparklesIcon as Sparkles, SlidersHorizontalIcon as SlidersHorizontal, TicketIcon as Ticket, UserIcon as User, ViewOffIcon } from "@hugeicons/core-free-icons";
import { SMART_FILL_ICON } from "@/components/feature-icons";
import { NumoFace } from "@/components/numo-face";
import { useAuth } from "@/lib/auth-context";
import { useMfaStatusQuery, useSecondFactorWaived } from "@/lib/use-mfa-status";
import type { SidebarBrowseTarget } from "@/components/secondary-sidebar";
import { SettingsPageSkeleton } from "@/components/route-skeletons";
import { SettingsShell, type SettingsTab } from "@/components/settings-shell";
import { AccountProfileSection } from "@/components/settings/account-profile-section";
import { AccountSecuritySection } from "@/components/settings/account-security-section";
import { AccountDesktopSection } from "@/components/settings/account-desktop-section";
import { AccountCodeAgentsSection } from "@/components/settings/account-code-agents-section";
import { AccountCodeMachinesSection } from "@/components/settings/account-code-machines-section";
import { AccountCodePullRequestsSection } from "@/components/settings/account-code-pull-requests-section";
import { AccountCodeWorktreesSection } from "@/components/settings/account-code-worktrees-section";
import { AccountMobileSection } from "@/components/settings/account-mobile-section";
import { AccountPreferencesSection } from "@/components/settings/account-preferences-section";
import { AccountCyclesSection } from "@/components/settings/account-cycles-section";
import { AccountHiddenProjectsSection } from "@/components/settings/account-hidden-projects-section";
import { AccountNotificationsSection } from "@/components/settings/account-notifications-section";
import { AccountEmailSection } from "@/components/settings/account-email-section";
import { AccountPushDevicesSection } from "@/components/settings/account-push-devices-section";
import {
  AccountMcpSection,
  AccountAgentSetupSection,
  AccountMcpClientsSection,
} from "@/components/settings/account-mcp-section";
import { AccountConnectedAppsSection } from "@/components/settings/account-connected-apps-section";
import { AccountGitConnectionsSection } from "@/components/settings/account-git-connections-section";
import { AccountAiKeysSection } from "@/components/settings/account-ai-keys-section";
import { AccountAnalyticsSection } from "@/components/settings/account-analytics-section";
import { AccountDataSection } from "@/components/settings/account-data-section";
import { AccountIssuesSection } from "@/components/settings/account-issues-section";
import { AccountSmartFillSection } from "@/components/settings/account-smart-fill-section";
import { AccountNumoMemorySection } from "@/components/settings/account-numo-memory-section";
import { AccountNumoWatchesSection } from "@/components/settings/account-numo-watches-section";
import { AccountNumoSection } from "@/components/settings/account-numo-section";
import { accountSettingsTabReads } from "@/components/settings/settings-tab-reads";
import {
  ACCOUNT_SETTINGS_DEFAULT_TAB,
  ACCOUNT_SETTINGS_TAB_ALIASES,
  isSettingsTabShown,
  type AccountSettingsTab,
} from "@/lib/settings-sections";
import { useAssistantContext } from "@/lib/assistant-panel-context";

export default function AccountSettingsPage({ browse }: { browse?: SidebarBrowseTarget } = {}) {
  const t = useTranslations("Account");
  const { user } = useAuth();
  useAssistantContext(!browse && user ? { settings: "account" } : null);
  // The attention badge of the “Security” tab (MIN-132): as long as 2FA
  // is inactive, the recommendation must be visible from the other tabs.
  // Without that it only exists for those who think to look for it — that is to say
  // for those who don't need it.
  const { status: mfa } = useMfaStatusQuery();
  // Not on the desktop app's local instance, which offers none (MIN-1164).
  const recommendsTwoFactor = !useSecondFactorWaived() && mfa !== null && !mfa.enabled;
  // Without AI (MIN-851) the tabs of AI features are left out.
  const hasAi = useAiRoleAvailable("llm");

  // The sections read the account; hold off until it resolves.
  if (!user) return browse ? null : <SettingsPageSkeleton />;

  // One tab per subject (MIN-737): each group of related settings lives in
  // one place, and a card is never split across two tabs.
  const allTabs: (SettingsTab & { value: AccountSettingsTab })[] = [
    // Who I am and what I did: identity, then the personal statistics.
    {
      value: "profile",
      label: t("profileTab"),
      icon: User,
      content: <AccountProfileSection />,
    },
    // Just after the profile: who I am, then how to get into my home.
    {
      value: "security",
      label: t("securityTab"),
      icon: LockIcon,
      indicator: recommendsTwoFactor ? t("securityTabIndicator") : undefined,
      content: <AccountSecuritySection />,
    },
    // How minddy looks and behaves on my screens.
    {
      value: "preferences",
      label: t("preferencesTab"),
      icon: SlidersHorizontal,
      content: (
        <>
          <AccountPreferencesSection />
          <AccountDesktopSection />
          <AccountMobileSection />
        </>
      ),
    },
    // Which projects my navigation shows: a list that grows with the
    // workspace, not a preference among others.
    {
      value: "hidden-projects",
      label: t("hiddenProjectsTitle"),
      icon: ViewOffIcon,
      content: <AccountHiddenProjectsSection />,
    },
    // What happens to an issue because of me.
    {
      value: "issues",
      label: t("issuesTab"),
      icon: Ticket,
      content: <AccountIssuesSection />,
    },
    {
      value: "smart-fill",
      label: t("smartFillTab"),
      icon: SMART_FILL_ICON,
      content: <AccountSmartFillSection />,
    },
    {
      value: "cycles",
      label: t("cyclesTab"),
      icon: CycleIcon,
      content: <AccountCyclesSection />,
    },
    {
      value: "inbox",
      label: t("inboxTab"),
      icon: Inbox,
      // WHAT lands in the inbox first, WHERE it rings next (MIN-183):
      // push devices only make sense once the categories are chosen,
      // and the same switch governs both surfaces. Product email comes
      // last: it is not the Inbox (MIN-1217).
      content: (
        <>
          <AccountNotificationsSection />
          <AccountPushDevicesSection />
          <AccountEmailSection />
        </>
      ),
    },
    // Numo (MIN-954): how it works for me, what it remembers and the
    // reminders it waits on. Its model and provider live with the other AI
    // usages, its MCP servers with the other MCP connections.
    {
      value: "numo",
      label: t("numoTab"),
      icon: NumoFace,
      content: (
        <>
          <AccountNumoSection />
          <AccountNumoMemorySection />
          <AccountNumoWatchesSection />
        </>
      ),
    },
    // Coding agents: the machines that run them, on every device (MIN-1212),
    // then in the desktop app the CLIs that run here and the worktrees they
    // work in (MIN-1132).
    {
      value: "code",
      label: t("codeTab"),
      icon: Code2,
      content: (
        <>
          <AccountCodeMachinesSection />
          <AccountCodePullRequestsSection />
          <AccountCodeAgentsSection />
          <AccountCodeWorktreesSection />
        </>
      ),
    },
    // The AI providers, and the provider of every usage: Numo, automations,
    // voice and feedback.
    {
      value: "ai",
      label: t("aiTab"),
      icon: Sparkles,
      content: <AccountAiKeysSection />,
    },
    // Both MCP directions: assistants and apps that connect TO minddy, then
    // the services Numo connects to.
    {
      value: "mcp",
      label: t("mcpTab"),
      icon: Plug,
      content: (
        <>
          <AccountMcpSection />
          <AccountAgentSetupSection />
          <AccountConnectedAppsSection />
          <AccountMcpClientsSection />
        </>
      ),
    },
    {
      value: "git",
      label: t("gitTab"),
      icon: GitBranch,
      content: <AccountGitConnectionsSection />,
    },
    // Last tab: privacy, export and deletion of the account (MIN-119). It is
    // where we go when we leave, not where we pass every day.
    {
      value: "data",
      label: t("dataTab"),
      icon: ShieldCheck,
      content: (
        <>
          {/* Audience measurement before export and deletion: this is the
              only setting of this tab that we just CHANGE rather than undergo. */}
          <AccountAnalyticsSection />
          <AccountDataSection />
        </>
      ),
    },
  ];
  // The Code tab holds the desktop app's CLIs and worktrees alone (MIN-1206).
  const tabs = allTabs.filter((tab) => isSettingsTabShown(tab.value, hasAi));

  return (
    <SettingsShell
        browse={browse}
      title={t("title")}
      defaultTab={ACCOUNT_SETTINGS_DEFAULT_TAB}
      tabs={tabs}
      tabAliases={ACCOUNT_SETTINGS_TAB_ALIASES}
      tabReads={(tab) => accountSettingsTabReads(tab, user.id)}
      filterPlaceholder={(count) => t("filterPlaceholder", { count })}
    />
  );
}
