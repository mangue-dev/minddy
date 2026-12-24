/** The pull request a code agent conversation starts on (MIN-1132). */
export interface CodePullRequestTarget {
  id: string;
  projectId: string;
  /** As the forge writes it, `#12` or `!12`. */
  reference: string;
  number: number;
  url: string | null;
  /** The head branch, and whether it lives in a fork. */
  branch: string | null;
  fromFork: boolean;
  /** The linked issue, whose worktree the conversation shares. */
  issue: { id: string; identifier: string; title: string } | null;
}
