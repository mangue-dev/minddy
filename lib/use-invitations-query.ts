"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { projectPath } from "./app-urls";
import { useAuth } from "./auth-context";
import { myInvitationsQueryOptions, respondInvitationApi } from "./invitations-api";
import { PROJECTS_KEY } from "./query-keys";
const MY_INVITATIONS_KEY = myInvitationsQueryOptions.queryKey;

/** The caller's pending invitations (drives the Home banner and the inbox). */
export function useMyInvitations() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const enabled = !!userId;
  const { data, isPending } = useQuery({
    ...myInvitationsQueryOptions,
    enabled,
  });

  const respond = useCallback(
    async (invitationId: string, action: "accept" | "reject") => {
      const result = await respondInvitationApi(invitationId, action);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: MY_INVITATIONS_KEY }),
        // Accepting joins a project — refresh the project list/switcher.
        queryClient.invalidateQueries({ queryKey: PROJECTS_KEY }),
      ]);
      return result;
    },
    [queryClient]
  );

  return {
    invitations: data ?? [],
    loading: enabled && isPending,
    respond,
  };
}

/**
 * Pending invitations AND the gesture to respond to them, including busy
 * state and toasts. Home, the inbox and the onboarding tour offer it: they
 * say the same thing with the same words.
 *
 * Joining opens the project, since the person accepted in order to work in
 * it. The onboarding tour keeps the person on its screen (`openOnAccept:
 * false`) and decides where the tour ends itself.
 */
export function useInvitationResponder({ openOnAccept = true }: { openOnAccept?: boolean } = {}) {
  const t = useTranslations("Projects");
  const router = useRouter();
  const { invitations, loading, respond } = useMyInvitations();
  const [busyId, setBusyId] = useState<string | null>(null);

  const answer = useCallback(
    async (invitationId: string, action: "accept" | "reject"): Promise<string | null> => {
      setBusyId(invitationId);
      try {
        const { acceptedProjectId } = await respond(invitationId, action);
        toast.success(
          action === "accept" ? t("invitationAccepted") : t("invitationRejected")
        );
        if (acceptedProjectId && openOnAccept) router.push(projectPath(acceptedProjectId));
        return acceptedProjectId;
      } catch (err) {
        toast.error((err as Error).message);
        return null;
      } finally {
        setBusyId(null);
      }
    },
    [openOnAccept, respond, router, t]
  );

  return { invitations, loading, busyId, answer };
}
