import {
  AiAutoRotateIcon,
  AiContentGenerator01Icon,
  Analytics01Icon,
  BubbleChatDelayIcon,
  DateTimeIcon,
  GitPullRequestIcon,
  KeyRoundIcon,
  Layout3ColumnIcon,
  PlugIcon,
  StickyNote02Icon,
} from "@hugeicons/core-free-icons";
import { AgentsIcon } from "@/components/agents-icon";
import { WorkflowsIcon } from "@/components/workflows-icon";

/**
 * One glyph per feature (MIN-690): the one its sidebar entry shows. Every
 * other surface naming the same feature (empty states, menus, tabs, tool
 * calls) uses these, so a feature is recognized by the same icon everywhere.
 */
export const BOARD_ICON = Layout3ColumnIcon;
export const ROUTINE_ICON = BubbleChatDelayIcon;
/** A method the code agent follows. */
export const WORKFLOW_ICON = WorkflowsIcon;
export const STATISTICS_ICON = Analytics01Icon;
export const PULL_REQUEST_ICON = GitPullRequestIcon;
/** The code agents: their page, the assistant's Code mode. */
export const AGENTS_ICON = AgentsIcon;
export const CYCLE_ICON = AiAutoRotateIcon;
/** The task notebook. */
export const SCRATCHPAD_ICON = StickyNote02Icon;
/** A connected MCP server. */
export const MCP_ICON = PlugIcon;
/** A secret of a project. */
export const SECRET_ICON = KeyRoundIcon;
/** A date or deadline. Recurring dates keep `RepeatIcon`; created-at times keep their clock. */
export const DATE_ICON = DateTimeIcon;
/** Smart Fill: the properties and the assignee an issue receives on its own. */
export const SMART_FILL_ICON = AiContentGenerator01Icon;
