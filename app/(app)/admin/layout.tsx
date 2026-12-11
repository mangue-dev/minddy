import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminAccess } from "@/lib/server/admin";
import { AdminTwoFactorRequired } from "@/components/admin/admin-two-factor-required";
import { noteVerifiedSigningKey, verificationJwks } from "@/lib/server/auth-jwks";
import { appPageMetadata } from "@/lib/app-metadata";

// The admin dashboard must never be indexed, whatever the deploy environment —
// it keeps its own `robots` rather than relying on `app/(app)/layout.tsx`.
export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await appPageMetadata("admin")),
    robots: { index: false, follow: false },
  };
}

/**
 * Server gate for `/admin`. The middleware (`proxy.ts`) already bounces logged-out
 * visitors to /login; here we additionally require the session to be a minddy
 * admin, redirecting everyone else back home. An administrator who has not
 * enabled two-factor authentication yet is told how to (MIN-857) instead of
 * being sent home without a word. We verify the JWT locally via
 * getClaims() (no GoTrue round-trip) — same path as `getAuthedUser`.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createServerSupabase();
  // The process-wide key set `getAuthedUser` verifies with; when it is
  // unavailable the SDK performs its own lookup, as before.
  const jwks = await verificationJwks().catch(() => undefined);
  const { data } = await supabase.auth.getClaims(undefined, jwks ? { jwks } : undefined);
  const claims = data?.claims;
  if (claims?.sub) noteVerifiedSigningKey(data?.header);

  if (!claims?.sub) {
    redirect("/login");
  }

  const user = {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : undefined,
    app_metadata: claims.app_metadata ?? {},
  } as Pick<User, "id" | "email" | "app_metadata">;

  const access = await getAdminAccess(user, claims as unknown as Record<string, unknown>);
  if (access === "needsTwoFactor") return <AdminTwoFactorRequired />;
  if (access !== "admin") {
    redirect("/home");
  }

  return <>{children}</>;
}
