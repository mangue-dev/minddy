/** What deleting the account would take with it (MIN-119). */
export interface DeletionPreview {
  ownedProjects: Array<{ id: string; name: string; memberCount: number }>;
  issueCount: number;
  affectedMemberCount: number;
  commentCount: number;
  hasActiveSubscription: boolean;
}

export const deletionPreviewQueryOptions = {
  queryKey: ["deletion-preview"] as const,
  queryFn: async (): Promise<DeletionPreview> => {
    const response = await fetch("/api/account/deletion-preview");
    if (!response.ok) throw new Error(`deletion_preview_${response.status}`);
    return (await response.json()) as DeletionPreview;
  },
};
