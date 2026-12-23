/**
 * Questions from both FAQs, in order of display.
 *
 * Extracted from their pages because they are now used twice: to
 * return the accordion, and to build the `FAQPage` node of `structured-data.tsx`
 * (MIN-88). Two lists would have drifted at the first addition of a question, and a
 * `FAQPage` which announces a question absent from the page is an error reported
 * by the Rich Results Test.
 *
 * The i18n keys follow the convention `faq_<key>_q` / `faq_<key>_a`, in the
 * namespace `Landing` for the former and `Pricing` for the latter.
 */

/**
 * The landing's five questions (MIN-1246): what the page above does not say,
 * so none of them repeats a section. Each answer states its point in full so
 * it can be quoted without the rest of the page.
 */
export const FAQ_KEYS = ["forges", "computer", "migrate", "devices", "hosting"] as const;

/**
 * The billing questions the pricing page leaves open: changing one's mind,
 * going back to Free, who pays for the guests, and the tax. The page itself
 * says what spends the AI budget and what happens once it runs out.
 */
export const PRICING_FAQ_KEYS = ["change", "downgrade", "guests", "tax"] as const;

/**
 * What `/mcp` leaves open (MIN-93), namespace `Mcp`: the price, a tool missing
 * from the list, what the team sees, a self-hosted instance. The page itself
 * already says that there is no API key to create.
 */
export const MCP_FAQ_KEYS = ["free", "other", "team", "selfHost"] as const;

/**
 * The questions of each `/mcp/<client>` page (MIN-1136), from the same
 * namespace: its reader has a tool, so the difference with the agents minddy
 * starts itself replaces the missing one.
 */
export const MCP_CLIENT_FAQ_KEYS = ["free", "team", "codeAgent", "selfHost"] as const;

/**
 * What `/self-hosting` leaves open (MIN-1246), namespace `SelfHosting`: how it
 * differs from minddy Cloud, what else it needs to run, the key only its owner
 * holds, and the connection to a forge.
 */
export const SELF_HOSTING_FAQ_KEYS = ["difference", "postgres", "key", "forges"] as const;
