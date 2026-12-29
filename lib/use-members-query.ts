"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import {
  cancelInvitationApi,
  fetchMembersApi,
  inviteCollaboratorApi,
  inviteMemberApi,
  removeMemberApi,
  resendInvitationApi,
  transferOwnershipApi,
  updateInvitationRoleApi,
  updateMemberRoleApi,
  type MemberAccessInput,
} from "./members-api";
import type { MembersResponse } from "./types";
import { membersKey, PROJECTS_KEY, issuesKey } from "./query-keys";

// One empty value while loading: a fresh one each render broke every
// memoized board column and card that receives the members (MIN-875).
const NO_MEMBERS: MembersResponse = {
  members: [],
  invitations: [],
  isOwner: false,
  canInvite: false,
  myRole: "member",
  canComment: true,
};

export const membersQueryOptions = (projectId: string) => ({
  queryKey: membersKey(projectId),
  queryFn: () => fetchMembersApi(projectId),
});

export function useMembersQuery(projectId: string | null, enabled: boolean) {
  const queryClient = useQueryClient();

  // A share guest (MIN-1065) gets names and faces only, from the same route.
  const on = enabled && !!projectId;
  const { data, isPending } = useQuery({
    ...membersQueryOptions(projectId ?? ""),
    enabled: on,
  });

  const invalidate = useCallback(() => {
    if (projectId) {
      void queryClient.invalidateQueries({ queryKey: membersKey(projectId) });
    }
  }, [queryClient, projectId]);

  const invite = useCallback(
    async (email: string, access?: MemberAccessInput) => {
      const { emailed } = await inviteMemberApi(projectId as string, email, access);
      invalidate();
      return { emailed };
    },
    [projectId, invalidate]
  );

  /** Someone who joined another of my projects, invited by account (MIN-689). */
  const inviteCollaborator = useCallback(
    async (userId: string, access?: MemberAccessInput) => {
      await inviteCollaboratorApi(projectId as string, userId, access);
      invalidate();
    },
    [projectId, invalidate]
  );

  const cancelInvitation = useCallback(
    async (invitationId: string) => {
      await cancelInvitationApi(projectId as string, invitationId);
      invalidate();
    },
    [projectId, invalidate]
  );

  const resendInvitation = useCallback(
    async (invitationId: string) => {
      const result = await resendInvitationApi(projectId as string, invitationId);
      invalidate();
      return result;
    },
    [projectId, invalidate]
  );

  const removeMember = useCallback(
    async (userId: string) => {
      await removeMemberApi(projectId as string, userId);
      invalidate();
    },
    [projectId, invalidate]
  );

  const updateMemberRole = useCallback(
    async (userId: string, access: MemberAccessInput) => {
      const result = await updateMemberRoleApi(projectId as string, userId, access);
      invalidate();
      // A demotion unassigns the reader's open issues.
      if (access.role === "reader") {
        void queryClient.invalidateQueries({ queryKey: issuesKey(projectId as string) });
      }
      return result;
    },
    [projectId, invalidate, queryClient]
  );

  const updateInvitationRole = useCallback(
    async (invitationId: string, access: MemberAccessInput) => {
      await updateInvitationRoleApi(projectId as string, invitationId, access);
      invalidate();
    },
    [projectId, invalidate]
  );

  const transferOwnership = useCallback(
    async (userId: string) => {
      const result = await transferOwnershipApi(projectId as string, userId);
      invalidate();
      // The viewer's own role changed: the project list carries `my_role`,
      // and routines were paused.
      void queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
      void queryClient.invalidateQueries({ queryKey: ["routines"] });
      return result;
    },
    [projectId, invalidate, queryClient]
  );

  const value: MembersResponse = data ?? NO_MEMBERS;

  return {
    members: value.members,
    invitations: value.invitations,
    isOwner: value.isOwner,
    canInvite: value.canInvite,
    seats: value.seats,
    joined: value.joined,
    myRole: value.myRole,
    canComment: value.canComment,
    loading: on && isPending,
    invite,
    inviteCollaborator,
    cancelInvitation,
    resendInvitation,
    removeMember,
    updateMemberRole,
    updateInvitationRole,
    transferOwnership,
  };
}
