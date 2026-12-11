"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "./auth-context";
import { fetchSeeded } from "./server-seed";

/** Mirrors `AdminAccess` in `lib/server/admin.ts`. */
export type AdminAccess = "admin" | "needsTwoFactor" | "none";

/**
 * Where the signed-in person stands with the admin dashboard. Resolves via
 * `GET /api/me/admin`, which evaluates the server-only `ADMIN_EMAILS`
 * allowlist the client can't see. Cached per user; the answer changes
 * rarely, so a long staleTime is fine.
 */
export function useAdminAccess(): AdminAccess {
  const { user } = useAuth();

  const { data } = useQuery({
    queryKey: ["is-admin", user?.id ?? null],
    enabled: !!user,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<{ isAdmin: boolean; needsTwoFactor?: boolean }> => {
      const res = await fetchSeeded("/api/me/admin");
      if (!res.ok) return { isAdmin: false };
      return res.json();
    },
  });

  if (data?.isAdmin === true) return "admin";
  return data?.needsTwoFactor === true ? "needsTwoFactor" : "none";
}

/**
 * Client-side admin flag — the single source for gating admin-only UI. An
 * administrator who still has to enable two-factor authentication is not one
 * yet: only the dashboard entry shows for them (`useAdminAccess`).
 */
export function useIsAdmin(): boolean {
  return useAdminAccess() === "admin";
}
