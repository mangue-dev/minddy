/**
 * The addresses typed in an invitation field: one, or several separated by
 * commas, semicolons, spaces or line breaks (a list pasted from a mail client).
 * Each address is kept once, whatever its letter case, in the order typed.
 */
export function parseInviteEmails(value: string): string[] {
  const seen = new Set<string>();
  const emails: string[] = [];
  for (const part of value.split(/[\s,;]+/)) {
    const email = part.trim();
    if (!email || seen.has(email.toLowerCase())) continue;
    seen.add(email.toLowerCase());
    emails.push(email);
  }
  return emails;
}
