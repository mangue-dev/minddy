/**
 * Whether this instance sends product email (MIN-1217): the onboarding email,
 * usage alerts and announcements. Pure, so the server and the public runtime
 * config give the same answer.
 *
 * Product email needs application email (Resend, `transactionalEmail`) AND its
 * own sender, `PRODUCT_EMAIL_FROM`. Without that sender nothing is sent and the
 * email switches stay out of Account settings: a self-hosted instance that set
 * up Resend for invitations does not start writing to its users on its own.
 * In development, `EMAIL_PROVIDER=console` logs the emails instead.
 */
export function resolveProductEmailEnabled(
  env: Record<string, string | undefined>,
  transactionalEmailConfigured: boolean,
): boolean {
  if (env.EMAIL_PROVIDER?.trim() === "console" && env.NODE_ENV !== "production") return true;
  return transactionalEmailConfigured && !!env.PRODUCT_EMAIL_FROM?.trim();
}
