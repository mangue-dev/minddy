"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchInviteLinkApi,
  resetInviteLinkApi,
  updateInviteLinkRoleApi,
  type InviteLinkInfo,
  type MemberAccessInput,
} from "./members-api";
import { inviteLinkKey } from "./query-keys";

/**
 * A project's invite link (MIN-1105): read (created on this first read),
 * the role it grants, and its reset. Failures reach the caller's handlers.
 */
export function useInviteLinkQuery(projectId: string, enabled: boolean) {
  const queryClient = useQueryClient();
  const key = inviteLinkKey(projectId);
  const query = useQuery({
    queryKey: key,
    queryFn: () => fetchInviteLinkApi(projectId),
    enabled,
    // No realtime event carries the link: another member's reset or role
    // change shows the next time the section opens or the window regains
    // focus, never from a cache up to a minute old (MIN-1106).
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });
  const store = (link: InviteLinkInfo) => queryClient.setQueryData(key, link);
  const changeRole = useMutation({
    mutationFn: (access: MemberAccessInput) => updateInviteLinkRoleApi(projectId, access),
    onSuccess: store,
  });
  const reset = useMutation({
    mutationFn: () => resetInviteLinkApi(projectId),
    onSuccess: store,
  });
  return {
    link: query.data ?? null,
    isPending: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
    changeRole: changeRole.mutateAsync,
    changingRole: changeRole.isPending,
    reset: reset.mutateAsync,
    resetting: reset.isPending,
  };
}
