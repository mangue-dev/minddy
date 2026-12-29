import {
  CodeSimpleIcon, Comment01Icon, Edit01Icon, FileSearchIcon, Search01Icon, SecurityWarningIcon, TaskDone01Icon, Wrench01Icon,
} from "@hugeicons/core-free-icons";
import type { BuildKind } from "./build-actions";

/** The figure of each kind of work handed to an agent: in the Agent menus, and on the card of its message. */
export const BUILD_KIND_ICONS: Record<BuildKind, typeof TaskDone01Icon> = {
  plan: TaskDone01Icon,
  implement: CodeSimpleIcon,
  verify: Search01Icon,
  comments: Comment01Icon,
  custom: Edit01Icon,
  fix: Wrench01Icon,
  review: FileSearchIcon,
  security: SecurityWarningIcon,
};
