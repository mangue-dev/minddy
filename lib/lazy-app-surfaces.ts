/** Shared loaders for large app surfaces, rendered through `lazySurface` or `next/dynamic`. */
export const loadCommandPalette = () => import("@/components/command-palette");

export const loadGlobalIssuePanel = () =>
  import("@/components/global-issue-panel");

export const loadGlobalPagePanel = () =>
  import("@/components/global-page-panel");

export const loadGlobalPullRequestPanel = () =>
  import("@/components/global-pull-request-panel");

export const loadProjectSharePanel = () =>
  import("@/components/project-share-panel");

export const loadIssueSidePanel = () => import("@/components/issue-side-panel");

export const loadScratchpadModal = () =>
  import("@/components/scratchpad/scratchpad-modal");

export const loadCreateIssueDialog = () =>
  import("@/components/create-issue-dialog");

export const loadObjectiveDialog = () =>
  import("@/components/objective-dialog");

export const loadExportIssuesDialog = () =>
  import("@/components/export-issues-dialog");

export const loadFileViewer = () => import("@/components/file-viewer");

export const loadKeyboardCheatsheet = () =>
  import("@/components/keyboard-cheatsheet");

export const loadCodeCliUsage = () =>
  import("@/components/billing/code-cli-usage");

export const loadCodeLaunchDialog = () =>
  import("@/components/code-agent/code-launch-dialog");
