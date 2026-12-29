import { fetchClientRead } from "./client-read";
import type { ProjectShareSummary } from "./types";

/** The cache key of a project's links (Sharing settings and the share dialogs). */
export const projectSharesKey = (projectId: string) => ["project-shares", projectId] as const;

/** A project's links and whether its collaboration board is on. */
export interface ProjectShares {
  shares: ProjectShareSummary[];
  boardEnabled: boolean;
}

/** Every page, database and view of the project that has a link, with its statistics. */
export async function fetchProjectShares(projectId: string): Promise<ProjectShares> {
  const response = await fetchClientRead(`/api/projects/${projectId}/shares`);
  const data = (await response.json().catch(() => null)) as
    | { shares?: ProjectShareSummary[]; board_enabled?: boolean; error?: string }
    | null;
  if (!response.ok || !data?.shares) throw new Error(data?.error || "Request failed");
  return { shares: data.shares, boardEnabled: data.board_enabled === true };
}

export const projectSharesQueryOptions = (projectId: string) => ({
  queryKey: projectSharesKey(projectId),
  queryFn: () => fetchProjectShares(projectId),
  staleTime: 30_000,
});

/** Put a link on the collaboration board, or take it off. */
export async function setShareOnBoardApi(
  projectId: string,
  shareId: string,
  onBoard: boolean,
): Promise<void> {
  const response = await fetch(`/api/projects/${projectId}/shares`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ share_id: shareId, on_board: onBoard }),
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error || "Request failed");
  }
}
