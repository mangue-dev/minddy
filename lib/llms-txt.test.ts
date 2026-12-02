import { describe, expect, it } from "vitest";
import { GET } from "@/app/llms.txt/route";
import { COMPARISONS } from "@/lib/comparisons";
import { publicPathForLocale, routeByKey } from "@/lib/public-routes";
import { SITE_URL } from "@/lib/site";

describe("llms.txt", () => {
  it("links pricing, self-hosting and every comparison page", async () => {
    const body = await GET().text();
    const keys = ["pricing", "selfHosting", "download", ...COMPARISONS.map((comparison) => comparison.routeKey)] as const;

    for (const key of keys) {
      expect(body).toContain(`(${SITE_URL}${publicPathForLocale(routeByKey(key), "en")})`);
    }
  });
});
