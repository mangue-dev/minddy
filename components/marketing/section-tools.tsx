import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { localizedHref } from "@/lib/locale-href";
import {
  ApiIcon,
  BubbleChatIcon,
  CodeSimpleIcon,
  Comment01Icon,
  GitMergeIcon,
  PlugSocketIcon,
  ServerStack01Icon,
  SmartPhone01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { BOARD_ICON, MCP_ICON, PULL_REQUEST_ICON } from "@/components/feature-icons";
import { FeatureChapter } from "./feature-chapter";
import { IssuePullRequest, McpAgents, McpApps, WebhookLog } from "./figures/card-figures";
import {
  AgentLaunchMenu,
  AgentOnCard,
  CodeComputers,
  CodeConversation,
  MergedPullRequest,
  PhoneApproval,
  SharedComputer,
} from "./figures/agent-figures";

/**
 * The coding agent: minddy's own, launched from an issue and followed in a
 * conversation until its pull request is merged; then the computers it runs
 * on, and minddy next to the other tools you use: outside agents, the forge
 * and the apps Numo connects to.
 */
export async function SectionTools() {
  const [t, ta, locale] = await Promise.all([getTranslations("Landing"), getTranslations("Alternatives"), getLocale()]);
  return (
    <FeatureChapter
      id="agents"
      eyebrow={t("toolsEyebrow")}
      title={t("toolsTitle")}
      lede={t("toolsLede")}
      className="bg-[#f4f6f9] dark:bg-[#12171d]"
      tone="sky"
      leadPoints={[
        {
          icon: CodeSimpleIcon,
          title: t("toolsScene_launch_title"),
          body: t("toolsScene_launch_body"),
          anchor: "code-agent",
          shot: { node: <AgentLaunchMenu /> },
        },
        {
          icon: BubbleChatIcon,
          title: t("toolsScene_follow_title"),
          body: t("toolsScene_follow_body"),
          shot: { node: <CodeConversation /> },
        },
        {
          icon: GitMergeIcon,
          title: t("toolsScene_merge_title"),
          body: t("toolsScene_merge_body"),
          shot: { node: <MergedPullRequest /> },
        },
      ]}
      points={[
        {
          icon: ServerStack01Icon,
          title: t("tools_runner_title"),
          body: t("tools_runner_body"),
          anchor: "runner",
          shot: { node: <CodeComputers /> },
        },
        {
          icon: SmartPhone01Icon,
          title: t("tools_devices_title"),
          body: t("tools_devices_body"),
          shot: { node: <PhoneApproval /> },
        },
        {
          icon: UserGroupIcon,
          title: t("tools_share_title"),
          body: t("tools_share_body"),
          shot: { node: <SharedComputer /> },
        },
        {
          icon: BOARD_ICON,
          title: t("tools_board_title"),
          body: t("tools_board_body"),
          shot: { node: <AgentOnCard /> },
        },
        {
          icon: MCP_ICON,
          title: t("tools_mcp_title"),
          body: t("tools_mcp_body"),
          shot: { node: <McpAgents /> },
        },
        {
          icon: PULL_REQUEST_ICON,
          title: t("tools_pr_title"),
          body: t("tools_pr_body"),
          anchor: "workflow",
          shot: { card: "pull-request", crop: { x: 0, y: 0, w: 0.52 }, surface: true },
        },
        {
          icon: Comment01Icon,
          title: t("tools_review_title"),
          body: t("tools_review_body"),
          shot: { node: <IssuePullRequest /> },
        },
        {
          icon: PlugSocketIcon,
          title: t("tools_apps_title"),
          body: t("tools_apps_body"),
          shot: { node: <McpApps /> },
        },
        {
          icon: ApiIcon,
          title: t("tools_api_title"),
          body: t("tools_api_body"),
          shot: { node: <WebhookLog /> },
        },
      ]}
      aside={
        <>
          {t("agentsPlanNote")}{" "}
          <Link href={localizedHref("/mcp", locale as Locale)} className="rounded-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{ta("seeMcp")}</Link>
        </>
      }
    />
  );
}
