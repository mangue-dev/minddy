import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import messages from "@/messages/fr.json";
import { PUBLIC_ROUTES } from "@/lib/public-routes";
import { localizedHref } from "@/lib/locale-href";

vi.mock("@/lib/runtime-config-provider", () => ({ useRuntimeConfig: () => ({ contactEmail: "hello@example.com" }) }));

import { MarketingFooter } from "./marketing-footer";

describe("public footer", () => {
  const html = renderToStaticMarkup(
    createElement(NextIntlClientProvider, { locale: "fr", messages, children: createElement(MarketingFooter) }),
  );

  it("serves a link to every comparison, folded ones included", () => {
    const comparisons = PUBLIC_ROUTES.filter(({ en }) => /^\/(alternatives|best)\//.test(en));
    expect(comparisons.length).toBeGreaterThan(4);
    for (const { en } of comparisons) expect(html).toContain(`href="${localizedHref(en, "fr")}"`);
  });

  it("does not repeat the decorative phrases in the served page", () => {
    expect(html).not.toContain(messages.Landing.footerMentionReview);
  });
});
