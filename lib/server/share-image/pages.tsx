import type { MessageKey } from "@/lib/i18n-keys";
import { getMcpAgent, type McpAgentId } from "@/lib/mcp-agents";
import type { PublicRouteKey } from "@/lib/public-routes";
import type { ArtName } from "./art";
import {
  accentIcon, appWindow, art, artRow, bars, checkList, dueRows, iconPill, issueCard, people, planText, smallPills,
  statusColumn, statusRow, toggle,
} from "./cells";
import type { ShareCopy } from "./copy";
import { CELL_WIDTH, type MosaicCell, type MosaicCells } from "./mosaic";
import type { PillStyle } from "./phrase";
import { COLORS } from "./theme";

/**
 * The sharing image of every public page (MIN-1256). The table is typed by
 * route key, so a page added to `lib/public-routes.ts` does not compile until
 * it has one. The texts live in the `ShareImage` namespace.
 */

export interface ShareTitle {
  key: MessageKey<"ShareImage">;
  values?: Record<string, string>;
}

export type SharePage =
  | { template: "mosaic"; title: ShareTitle; cells: (copy: ShareCopy) => MosaicCells }
  | { template: "phrase"; title: ShareTitle; pills: Record<string, PillStyle> };

const numo = (background: string = COLORS.butter): MosaicCell => ({ background, content: art("numoFace", 128, "#000000", 104) });
const numoCode = (background: string = COLORS.sage): MosaicCell => ({ background, content: art("numoCode", 128, "#000000", 104) });
const white = (content: MosaicCell["content"]): MosaicCell => ({ content });
const servers: MosaicCell = { background: COLORS.sky, content: art("servers", 232, undefined, 116) };
const phone: MosaicCell = { background: COLORS.peach, content: art("phone", 104, COLORS.peachInk, 190) };
const systems = (copy: ShareCopy, names: string[]): MosaicCell => ({
  background: COLORS.sky,
  content: smallPills(copy, names.map((label) => ({ label, color: COLORS.skyInk })), CELL_WIDTH.bottom),
});

interface ClientLook { mark: ArtName; color?: string; background: string; numo?: MosaicCell; due?: string }

function mcpClientPage(agent: McpAgentId, { mark, color, background, numo: face = numoCode(), due = COLORS.sky }: ClientLook): SharePage {
  const client = getMcpAgent(agent).label;
  return {
    template: "mosaic",
    title: { key: "title_mcpClient", values: { client } },
    cells: (copy) => ({
      top: issueCard(copy, { agent: true }),
      topRight: white(iconPill(copy, { icon: mark, color, label: client, detail: copy.minutes(1) })),
      left: { background, content: art(mark, 128, color) },
      accent: accentIcon("plug"),
      right: white(statusRow(["inProgress", "done"], 48, 24)),
      numo: face,
      bottom: { background: due, content: dueRows(copy) },
      bottomRight: white(planText(copy, [
        `> ${copy.text("take", { issue: "MIN-42" })}`,
        `[x] ${copy.text("planRead")}`,
        `[~] ${copy.text("planCode")}`,
      ])),
    }),
  };
}

const NEUTRAL: PillStyle = { tone: "neutral" };

/** Our license is the argument against a closed product, small teams against the others. */
const openSourceAlternative = (product: string): SharePage => ({
  template: "phrase",
  title: { key: "title_alternativeOpenSource", values: { product } },
  pills: { neutral: NEUTRAL, accent: { tone: "sage", icon: "code" } },
});
const smallTeamAlternative = (product: string): SharePage => ({
  template: "phrase",
  title: { key: "title_alternativeTeams", values: { product } },
  pills: { neutral: NEUTRAL, accent: { tone: "lavender", icon: "team" } },
});
const legalPage = (key: ShareTitle["key"], icon: PillStyle["icon"]): SharePage => ({
  template: "phrase",
  title: { key },
  pills: { neutral: { tone: "neutral", icon } },
});

export const SHARE_PAGES: Record<PublicRouteKey, SharePage> = {
  home: {
    template: "mosaic",
    title: { key: "title_home" },
    cells: (copy) => ({
      top: issueCard(copy, { agent: true }),
      topRight: white(iconPill(copy, { icon: "claude", color: "#D97757", label: getMcpAgent("claude").label, detail: copy.minutes(1) })),
      left: white(statusColumn()),
      accent: toggle(),
      right: white(people()),
      numo: numo(),
      bottom: { background: COLORS.sky, content: dueRows(copy) },
      bottomRight: white(planText(copy, [
        `[x] ${copy.text("planWrite")}`, `[~] ${copy.text("planCode")}`, `[ ] ${copy.text("planPr")}`,
      ])),
    }),
  },
  pricing: {
    template: "mosaic",
    title: { key: "title_pricing" },
    cells: (copy) => ({
      top: {
        background: COLORS.lavender,
        content: smallPills(copy, [{ label: "Free" }, { label: "Cloud", background: COLORS.accent, color: COLORS.white }], CELL_WIDTH.top),
      },
      topRight: white(iconPill(copy, { icon: "team", label: copy.app("Pricing", "row_members") })),
      left: { background: COLORS.sage, content: bars() },
      accent: accentIcon("card"),
      right: white(people()),
      numo: numo(),
      bottom: { background: COLORS.sky, content: iconPill(copy, { icon: "code", label: copy.text("openSource"), room: CELL_WIDTH.bottom }) },
      bottomRight: white(checkList(copy, [copy.text("projectsAndIssues"), copy.text("numoAndMcp"), copy.app("Pricing", "row_board")])),
    }),
  },
  changelog: {
    template: "mosaic",
    title: { key: "title_changelog" },
    cells: (copy) => ({
      top: {
        background: COLORS.lavender,
        content: smallPills(copy, [copy.app("Nav", "new"), copy.text("improved")]
          .map((label) => ({ label, color: COLORS.lavenderInk })), CELL_WIDTH.top),
      },
      topRight: white(iconPill(copy, { icon: "calendar", label: copy.app("Download", "latestRelease") })),
      left: white(statusColumn()),
      accent: accentIcon("sparkles"),
      right: { background: COLORS.peach, content: art("notification", 84, COLORS.peachInk) },
      numo: numo(),
      bottom: { background: COLORS.sky, content: appWindow(24) },
      bottomRight: white(checkList(copy, [copy.text("newFeatures"), copy.text("improvements"), copy.text("fixes")])),
    }),
  },
  download: {
    template: "mosaic",
    title: { key: "title_download" },
    cells: (copy) => ({
      top: { background: COLORS.lavender, content: appWindow(84) },
      topRight: white(smallPills(copy, ["macOS", "Windows"].map((label) => ({ label, background: COLORS.pill })), CELL_WIDTH.topRight)),
      left: phone,
      accent: accentIcon("download"),
      right: white(art("computer", 84)),
      numo: numo(),
      bottom: systems(copy, ["Linux", "iOS", "Android"]),
      bottomRight: white(iconPill(copy, { icon: "notification", label: copy.text("notifications") })),
    }),
  },
  downloadMobile: {
    template: "mosaic",
    title: { key: "title_downloadMobile" },
    cells: (copy) => ({
      top: issueCard(copy, { agent: false }),
      topRight: white(iconPill(copy, { icon: "add", label: copy.text("homeScreen") })),
      left: phone,
      accent: accentIcon("download"),
      right: white(art("notification", 84)),
      numo: numo(),
      bottom: systems(copy, ["iOS", "Android"]),
      bottomRight: white(statusRow(["inProgress", "inReview", "done"], 57, 26)),
    }),
  },
  selfHosting: {
    template: "mosaic",
    title: { key: "title_selfHosting" },
    cells: (copy) => ({
      top: servers,
      topRight: white(iconPill(copy, { icon: "code", label: "GNU AGPL v3" })),
      left: { background: COLORS.sage, content: art("shield", 110, COLORS.sageInk) },
      accent: accentIcon("lock"),
      right: white(art("computer", 84)),
      numo: numo(),
      bottom: { background: COLORS.lavender, content: issueCard(copy, { agent: false }).content },
      bottomRight: white(checkList(copy, [copy.text("yourData"), copy.text("yourBackups"), copy.text("yourKeys")])),
    }),
  },
  selfHostingInstall: {
    template: "mosaic",
    title: { key: "title_selfHostingInstall" },
    cells: (copy) => ({
      top: servers,
      topRight: white(iconPill(copy, { icon: "computer", label: copy.app("Settings", "codeRepoTitle") })),
      left: white(statusColumn()),
      accent: accentIcon("terminal"),
      right: white(art("download", 70)),
      numo: numoCode(),
      bottom: { background: COLORS.lavender, content: iconPill(copy, { icon: "lock", label: copy.text("encryption"), room: CELL_WIDTH.bottom }) },
      bottomRight: white(planText(copy, [
        `[x] ${copy.text("installApp")}`, `[~] ${copy.text("installSetup")}`, `[ ] ${copy.text("installSignIn")}`,
      ])),
    }),
  },
  mcp: {
    template: "mosaic",
    title: { key: "title_mcp" },
    cells: (copy) => ({
      top: issueCard(copy, { agent: true }),
      topRight: white(artRow([{ name: "claude", color: "#D97757" }, { name: "codex" }, { name: "cursor" }, { name: "gemini" }], 62, 34)),
      left: white(statusColumn()),
      accent: accentIcon("plug"),
      right: white(artRow([{ name: "opencode" }, { name: "windsurf" }], 58, 28)),
      numo: numoCode(),
      bottom: { background: COLORS.sky, content: dueRows(copy) },
      bottomRight: white(planText(copy, [
        `[x] ${copy.text("planWrite")}`, `[~] ${copy.text("planCode")}`, `[ ] ${copy.text("planPr")}`,
      ])),
    }),
  },
  mcpClaudeCode: mcpClientPage("claude", { mark: "claude", color: "#D97757", background: "#fbe1d6" }),
  mcpClaudeDesktop: mcpClientPage("claude-desktop", { mark: "claude", color: "#D97757", background: "#fbe1d6", numo: numo(COLORS.sage) }),
  mcpCodex: mcpClientPage("codex", { mark: "codex", background: "#d9e6f7" }),
  mcpCursor: mcpClientPage("cursor", { mark: "cursor", background: "#e3e1ea" }),
  mcpGeminiCli: mcpClientPage("gemini", { mark: "gemini", color: "#2f6beb", background: COLORS.sky, due: COLORS.peach }),
  mcpOpencode: mcpClientPage("opencode", { mark: "opencode", background: COLORS.butter }),
  mcpVsCode: mcpClientPage("vscode", { mark: "vscode", background: COLORS.sky, due: COLORS.peach }),
  mcpWindsurf: mcpClientPage("windsurf", { mark: "windsurf", color: "#0b7a66", background: COLORS.sage, numo: numoCode(COLORS.butter) }),

  documentation: {
    template: "phrase",
    title: { key: "title_documentation" },
    pills: { accent: { tone: "lavender", icon: "file" } },
  },
  alternativeLinear: openSourceAlternative("Linear"),
  alternativeNotion: openSourceAlternative("Notion"),
  alternativeJira: smallTeamAlternative("Jira"),
  alternativeGithubIssues: smallTeamAlternative("GitHub Issues"),
  alternativeShortcut: smallTeamAlternative("Shortcut"),
  alternativePlane: smallTeamAlternative("Plane"),
  alternativeOpenProject: smallTeamAlternative("OpenProject"),
  alternativeTaiga: smallTeamAlternative("Taiga"),
  listSelfHostedJira: {
    template: "phrase",
    title: { key: "title_listSelfHostedJira" },
    pills: { neutral: NEUTRAL, accent: { tone: "sage", icon: "lock" } },
  },
  listAgentTrackers: {
    template: "phrase",
    title: { key: "title_listAgentTrackers" },
    pills: { issues: { tone: "butter", icon: "issue" }, agents: { tone: "peach", icon: "agent" } },
  },
  listNoPerSeat: {
    template: "phrase",
    title: { key: "title_listNoPerSeat" },
    pills: { neutral: NEUTRAL, accent: { tone: "lavender", icon: "user" } },
  },
  legal: legalPage("title_legal", "file"),
  terms: legalPage("title_terms", "checklist"),
  privacy: legalPage("title_privacy", "shield"),
  cookies: legalPage("title_cookies", "settings"),
};
