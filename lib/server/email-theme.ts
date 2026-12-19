import "server-only";

/**
 * minddy's palette for email (`app/globals.css` + `app/tokens.css`, light
 * theme), and the landing's pastel lavender (`components/marketing/card-tones.ts`),
 * in hexadecimal because email clients do not read `oklch()`. Shared by the
 * invitation email and the product emails (MIN-1217).
 */
export const EMAIL_COLORS = {
  ink: "#16181e", // the name next to the mark, in ink (brand guide)
  accent: "#7059c4", // --primary, minddy's lavender (MIN-840)
  title: "#0a0a0a", // --foreground
  muted: "#606369", // --muted-foreground
  faint: "#8b8e96", // footer text, one step lighter than --muted-foreground
  border: "#d9dce5", // --border
  hairline: "#eceef3", // subtle inner rule on the card
  page: "#f5f7fb", // --background
  card: "#ffffff", // --card
  onAccent: "#ffffff", // --primary-foreground
  pastel: "#f0ecf6", // CARD_TONES.lavender, the landing's card surface
  onPastel: "#433352", // the text color that goes with it
} as const;

export const EMAIL_FONT =
  "-apple-system,BlinkMacSystemFont,'Inter','Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/** Escape `<`, `>`, `&`, and `"` in text placed in an email's HTML. */
export function escapeEmailHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
