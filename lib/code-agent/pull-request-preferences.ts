/**
 * Whether the pull requests opened during a code agent conversation start with
 * auto-fix and auto-merge on (Account settings, Code; MIN-1315). Kept in the
 * account's `user_metadata`: auto-fix is on until turned off, auto-merge off
 * until turned on. The menu of each pull request still changes them.
 *
 * `code_auto_open_pr` (MIN-1346), off until turned on, has the implementation
 * prompt of an issue ask the agent to open that pull request by itself.
 */
export const CODE_AUTO_FIX_META_KEY = "code_auto_fix";
export const CODE_AUTO_MERGE_META_KEY = "code_auto_merge";
export const CODE_AUTO_OPEN_PR_META_KEY = "code_auto_open_pr";

type Metadata = Record<string, unknown> | null | undefined;

export const resolveCodeAutoFix = (meta: Metadata): boolean => meta?.[CODE_AUTO_FIX_META_KEY] !== false;
export const resolveCodeAutoMerge = (meta: Metadata): boolean => meta?.[CODE_AUTO_MERGE_META_KEY] === true;
export const resolveCodeAutoOpenPr = (meta: Metadata): boolean => meta?.[CODE_AUTO_OPEN_PR_META_KEY] === true;
