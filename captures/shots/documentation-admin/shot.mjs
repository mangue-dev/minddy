/**
 * Instance administration figures of the manual, in the six locales:
 * `instance-administration-overview`, `instance-administration-models` and
 * `instance-administration-instance`.
 *
 * Runs with the preview-only capture admin (captures/lib/admin-session.mjs)
 * against preview or a local candidate, never production. Every other non-GET
 * request is blocked, so no model, quota or account setting can change; only
 * the admin's own tab-strip state is saved.
 *
 *   CAPTURE_BASE_URL=https://preview.minddy.app node captures/shots/documentation-admin/shot.mjs
 *
 * The Instance variables exist only on a self-hosted instance whose file sets
 * `MINDDY_CONFIG_OVERRIDES=1`, so that figure comes from a disposable local
 * instance (`pnpm self-host:local -- --instance <name>`) and its own
 * administrator, never from preview, whose server is the Cloud edition:
 *
 *   CAPTURE_BASE_URL=http://localhost:<port> CAPTURE_ADMIN_AUTH_STATE=captures/.auth/<name>-admin.json \
 *     CAPTURE_SCREENS=instance-administration-instance node captures/shots/documentation-admin/shot.mjs
 */
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { CAPTURE, CAPTURE_LOCALES, openPage, settle } from "../../lib/browser.mjs";
import { assertNonProductionOrigin } from "../../lib/database-target.mjs";
import { captureDocumentationControl, settleDocumentationPage } from "../../lib/documentation-frame.mjs";

assertNonProductionOrigin(CAPTURE.baseUrl, "the instance administration capture");

const SCREENS = [
  // The figure keeps its historical file name; it now shows the Accounts tab.
  { id: "instance-administration-overview", path: "/admin?tab=accounts", api: "/api/admin/overview" },
  { id: "instance-administration-models", path: "/admin?tab=ai", api: "/api/admin/app-config" },
  // Opens on the instance's health; the figure shows the variables below it.
  {
    id: "instance-administration-instance",
    path: "/admin?tab=instance",
    api: "/api/admin/instance-variables",
    scrollTo: "#admin-section-instance-variables",
    selfHostedOnly: true,
  },
];
const requestedScreens = process.env.CAPTURE_SCREENS?.split(",").filter(Boolean);
const screens = requestedScreens
  ? SCREENS.filter((screen) => requestedScreens.includes(screen.id))
  : SCREENS.filter((screen) => !screen.selfHostedOnly);
if (screens.length === 0) throw new Error(`No administration figure matches CAPTURE_SCREENS=${process.env.CAPTURE_SCREENS}.`);
const locales = process.env.CAPTURE_LOCALES?.split(",").filter(Boolean) ?? CAPTURE_LOCALES;
const sourceCommit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const records = [];

for (const locale of locales) {
  const { browser, context, page } = await openPage({
    session: "admin",
    locale,
    theme: "light",
    viewport: { width: 1440, height: 1100 },
    launchArgs: ["--force-color-profile=srgb", "--disable-lcd-text"],
  });
  page.setDefaultTimeout(20_000);
  const blockedWrites = [];
  let currentPath = "";
  await context.route("**/api/**", (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    // The capture admin's tab strip grows with every session: the figure shows
    // the captured page's own tab only. No tab is closed.
    if (request.method() === "GET" && path === "/api/me/app-tabs") {
      return route.fetch().then(async (response) => {
        const tabs = await response.json();
        const own = Array.isArray(tabs) ? tabs.filter((tab) => tab.href === currentPath).slice(0, 1) : tabs;
        return route.fulfill({ response, json: own });
      });
    }
    if (request.method() === "GET") return route.fallback();
    // The capture admin's own open tabs and local snapshot: blocking them
    // paints the tab strip's save error into the image. No instance setting.
    if (/^\/api\/me\/(app-tabs|local-snapshots)(\/|$)/.test(path)) return route.fallback();
    blockedWrites.push({ method: request.method(), path });
    return route.abort("blockedbyclient");
  });
  try {
    for (const screen of screens) {
      currentPath = screen.path;
      const loaded = page.waitForResponse((response) =>
        new URL(response.url()).pathname === screen.api && response.ok());
      await page.goto(CAPTURE.baseUrl + screen.path, { waitUntil: "load" });
      await loaded;
      if (!new URL(page.url()).pathname.startsWith("/admin")) {
        throw new Error("The admin console refused the capture session; refresh it with captures/lib/admin-session.mjs.");
      }
      await settleDocumentationPage(page, locale);
      if (screen.scrollTo) {
        // The header's scroll margin leaves the bottom of the previous card in
        // view; the section starts the figure instead, a little below the top.
        await page.locator(screen.scrollTo).evaluate((element) => {
          let scroller = element.parentElement;
          while (scroller && !(scroller.scrollHeight > scroller.clientHeight && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) {
            scroller = scroller.parentElement;
          }
          if (!scroller) throw new Error("The Instance variables section has no scrolling container.");
          const offset = element.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
          scroller.scrollTop += offset - 32;
        });
      }
      await settle(page);
      await page.mouse.move(8, 8);
      const src = `/documentation/${locale}/${screen.id}.png`;
      const dimensions = await captureDocumentationControl(page, page.locator("body"), `public${src}`);
      records.push({ locale, screen: screen.id, src, date: new Date().toISOString().slice(0, 10), sourceCommit, runtime: CAPTURE.baseUrl, account: screen.selfHostedOnly ? "local instance administrator" : "capture admin (preview)", ...dimensions, submitted: false, blockedWrites: [...blockedWrites] });
      console.log(`${locale}/${screen.id}: captured in light mode`);
    }
  } finally {
    await browser.close();
  }
}

await mkdir("output/documentation-captures", { recursive: true });
await writeFile("output/documentation-captures/instance-administration-captures.json", JSON.stringify(records, null, 2) + "\n");
console.log(`Captured ${records.length} administration figures; visual review remains required.`);
