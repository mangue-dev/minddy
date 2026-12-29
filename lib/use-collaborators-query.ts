"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchCollaboratorsApi } from "./members-api";
import type { Collaborator } from "./types";

const EMPTY: Collaborator[] = [];

export const collaboratorsQueryOptions = {
  queryKey: ["collaborators"],
  queryFn: ({ signal }: { signal: AbortSignal }) => fetchCollaboratorsApi(signal),
  staleTime: 60_000,
};

/**
 * The people who joined one of my projects, proposed by name in the invite
 * fields (MIN-689). Read only: inviting one still goes through the server,
 * which checks again that they are a collaborator.
 */
export function useCollaboratorsQuery(enabled: boolean): Collaborator[] {
  const { data } = useQuery({ ...collaboratorsQueryOptions, enabled });
  return data ?? EMPTY;
}
