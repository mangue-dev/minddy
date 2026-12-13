/**
 * captures/ — deterministic browser context.
 *
 * Anything that can render two different captures with identical content is
 * neutralized here: animations, clock, font not yet loaded, scale.
 * The knowledge accumulated on AutoKap is contained in this file.
 */
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { chromium } from "playwright";
import { requireAuthStateForUrl } from "./auth-state.mjs";
import { CAPTURE } from "./config.mjs";
import { loadEnv, ROOT } from "./env.mjs";

export const AUTH_STATE = resolve(ROOT, "captures/.auth/demo.json");
/**
 * The capture admin's session (captures/lib/admin-session.mjs): the preview
 * capture admin by default. `CAPTURE_ADMIN_AUTH_STATE` names another file, for
 * the administrator of a disposable local self-hosted instance, so its session
 * never replaces the preview one.
 */
export const ADMIN_AUTH_STATE = process.env.CAPTURE_ADMIN_AUTH_STATE
  ? resolve(ROOT, process.env.CAPTURE_ADMIN_AUTH_STATE)
  : resolve(ROOT, "captures/.auth/admin.json");
const AUTH_STATES = { demo: AUTH_STATE, admin: ADMIN_AUTH_STATE };
export const CAPTURE_LOCALES = ["fr", "en", "de", "pt-BR", "it", "es"];
const requestedLocales = process.env.CAPTURE_LOCALES?.split(",").filter(Boolean);
const unsupportedLocales = requestedLocales?.filter(
  (locale) => !CAPTURE_LOCALES.includes(locale),
);
if (unsupportedLocales?.length) {
  throw new Error(`Unsupported capture locale(s): ${unsupportedLocales.join(", ")}`);
}
// CAPTURE_THEMES=light|dark runs one theme, e.g. to reset synced state between variants.
const requestedThemes = process.env.CAPTURE_THEMES?.split(",").filter((theme) => ["light", "dark"].includes(theme));
export const CAPTURE_VARIANTS = (requestedLocales ?? CAPTURE_LOCALES).flatMap((locale) =>
  (requestedThemes?.length ? requestedThemes : ["light", "dark"]).map((theme) => ({ locale, theme })),
);
const expectedPageLocales = new WeakMap();
const expectedPageThemes = new WeakMap();

/**
 * Opens a page ready to photograph.
 *
 *   theme   "light" | "dark"
 *   locale  any supported minddy locale
 * authed true to reuse a saved session
 *   session "demo" (Camille Roy) | "admin" (the preview-only capture admin)
 */
export async function openPage({
  theme = "light",
  locale = "fr",
  authed = true,
  session = "demo",
  viewport = CAPTURE.viewport,
  frozenNow = CAPTURE.frozenNow,
  launchArgs = [],
} = {}) {
  loadEnv();
  const authState = AUTH_STATES[session];
  if (!authState) throw new Error(`captures: unknown session "${session}".`);
  if (authed) await requireAuthStateForUrl(authState, CAPTURE.baseUrl);

  const browserLocale = {
    en: "en-US",
    fr: "fr-FR",
    de: "de-DE",
    "pt-BR": "pt-BR",
    it: "it-IT",
    es: "es-ES",
  }[locale] ?? "en-US";
  // Native controls (time inputs) follow the browser's UI language, not the
  // context locale: without `--lang` they show a 12-hour clock everywhere.
  // A document the capture fulfils itself (disableServerSeeds) would otherwise
  // count as a public origin, and Chromium would block its localhost requests.
  const browser = await chromium.launch({ args: [`--lang=${browserLocale}`, "--disable-features=LocalNetworkAccessChecks", ...launchArgs] });
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: CAPTURE.deviceScaleFactor,
    locale: browserLocale,
    colorScheme: theme,
    // Cuts CSS animations and Framer Motion transitions at source,
    // instead of waiting for the image to stop moving.
    reducedMotion: "reduce",
    storageState: authed ? authState : undefined,
  });

  // Theme is read into localStorage by ThemeInitScript BEFORE the first
  // paint. We therefore place it before loading, not after.
  await context.addInitScript(
    ([themeValue, frozenIso]) => {
      try {
        localStorage.setItem("mangue-ui-theme", themeValue);

        // Cookies banner: without a saved choice, it is placed at the bottom of ALL
        // the pages and is found on all the captures. We respond
        // “declined” rather than “accepted” — a capture robot has nothing to
        // send to analytics. Key and values: lib/cookie-consent.ts.
        localStorage.setItem("cookie_consent", "declined");
      } catch {}

      // The Next development indicator (the “N” dot at the bottom
      // left, with its anomaly count) only exists on `next dev` — so
      // never on deployed targets, and systematically when we
      // localhost photography. He lives in a `<nextjs-portal>` outside the tree
      // React, which no application selector reaches: we hide it with a
      // global rule, laid before the first paint.
      document.addEventListener("DOMContentLoaded", () => {
        const style = document.createElement("style");
        style.textContent = "nextjs-portal { display: none !important; }";
        document.head.appendChild(style);
      });

      // Frozen clock: relative dates ("2 days ago") become
      // stable from one run to the next.
      const fixed = new Date(frozenIso).getTime();
      const Real = Date;
      class Frozen extends Real {
        constructor(...args) {
          if (args.length === 0) super(fixed);
          else super(...args);
        }
        static now() {
          return fixed;
        }
      }
      // @ts-ignore
      window.Date = Frozen;
    },
    [theme, frozenNow],
  );

  await context.addCookies([
    { name: "NEXT_LOCALE", value: locale, url: CAPTURE.baseUrl },
  ]);

  await alignStoredViewNames(context, locale);
  if (process.env.CAPTURE_KEEP_SERVER_SEEDS !== "1") await disableServerSeeds(context);

  const page = await context.newPage();
  // A redirect the browser follows (an id URL to its short code) skips the
  // document route of disableServerSeeds: resolve it before navigating.
  const goto = page.goto.bind(page);
  page.goto = async (url, options) => {
    let target = url;
    for (let hop = 0; hop < 5; hop += 1) {
      const probe = await context.request.get(target, { maxRedirects: 0, failOnStatusCode: false }).catch(() => null);
      const location = probe && probe.status() >= 300 && probe.status() < 400 ? probe.headers().location : null;
      await probe?.dispose().catch(() => {});
      if (!location) break;
      target = new URL(location, target).href;
    }
    return goto(target, options);
  };
  expectedPageLocales.set(page, locale);
  expectedPageThemes.set(page, theme);
  return { browser, context, page };
}

/**
 * Reads sent with the document (MIN-880, lib/server-seed.ts) never cross the
 * network, so a capture's response-only adaptations (demo prose translated in
 * GET responses, demonstration notifications, `waitForResponse` anchors)
 * would silently miss them. The proxy only plans those seeds for a browser
 * document navigation (`sec-fetch-dest: document`): fetching the capture's
 * documents without those headers makes every startup read a normal request.
 */
async function disableServerSeeds(context) {
  await context.route("**/*", async (route) => {
    const request = route.request();
    if (request.resourceType() !== "document") return route.fallback();
    // Fetched from Node, the request carries no browser `sec-fetch-*` headers.
    const headers = Object.fromEntries(Object.entries(request.headers()).filter(([name]) => !name.startsWith("sec-fetch-")));
    const response = await route.fetch({ headers, maxRedirects: 0 }).catch(() => null);
    if (!response) return route.fallback();
    return route.fulfill({ response });
  });
}

/**
 * View names translated ONCE, at creation, then frozen in base.
 *
 * `ensureBaselineViews` (lib/server/views.ts) creates the starting views with the
 * wording translated into the query language, and written in the table
 * `views`. It is therefore no longer a translation but a piece of data: the account of
 * demo having seen its first board in French, the ENGLISH capture displayed
 * an “All” tab in the middle of an English interface.
 *
 * We rewrite the API response in flight, so that the wording corresponds to the
 * language of capture. Two reasons to do this here rather than in the base:
 * - no writing in production, therefore nothing to undo or monitor;
 * - the image shows what a real user of this language would see — at
 * him, the view would have been created in HIS language.
 *
 * Only `custom` views are affected: those of type `my` are
 * relabeled by the interface according to their `kind`, never according to their name.
 */
export const DEFAULT_VIEW_NAMES = {
  // Board.defaultViewName in messages/<locale>.json
  fr: "Toutes",
  en: "All",
  de: "Alle",
  "pt-BR": "Todos",
  it: "Tutti",
  es: "Todos",
};

async function alignStoredViewNames(context, locale) {
  const target = DEFAULT_VIEW_NAMES[locale];
  if (!target) return;
  const known = Object.values(DEFAULT_VIEW_NAMES);

  await context.route("**/api/**/views", async (route) => {
    const response = await route.fetch().catch((error) => {
      // A background refetch may still be pending when a finished capture closes.
      if (/Request context disposed|Target page, context or browser has been closed/.test(error.message)) {
        return null;
      }
      throw error;
    });
    if (!response) return;
    if (!response.ok()) return route.fulfill({ response });

    let body;
    try {
      body = await response.json();
    } catch {
      return route.fulfill({ response });
    }

    if (Array.isArray(body)) {
      for (const view of body) {
        if (view?.kind === "custom" && known.includes(view.name)) view.name = target;
      }
    }
    await route.fulfill({ response, json: body });
  });
}

/**
 * Wait until the page is REALLY ready. Five layers, in that order.
 * `networkidle` is deliberately absent: it never converges on an app
 * with Realtime permanently open, which is the case with minddy.
 */
export async function settle(page, { expect } = {}) {
  await page.waitForLoadState("domcontentloaded");

  // 1. The requested locale must have survived navigation. In particular, a
  // cross-origin redirect drops host-only cookies and can otherwise produce an
  // `en-*` file whose application chrome is French.
  const expectedLocale = expectedPageLocales.get(page);
  const renderedLocale = await page.locator("html").getAttribute("lang");
  if (expectedLocale && renderedLocale !== expectedLocale) {
    throw new Error(
      `captures: ${page.url()} rendered with lang="${renderedLocale ?? ""}" ` +
        `for the "${expectedLocale}" variant. Check CAPTURE_BASE_URL and NEXT_LOCALE cookies.`,
    );
  }

  // 2. The semantic anchor: an element which proves that the desired screen is there.
  if (expect) await page.locator(expect).first().waitFor({ state: "visible", timeout: 15_000 });

  // 3. No visible charging indicator.
  await page
    .locator('[aria-busy="true"], [role="progressbar"], .animate-pulse')
    .first()
    .waitFor({ state: "hidden", timeout: 10_000 })
    .catch(() => {});

  // 4. Re-assert the requested visual theme after hydration. The application
  // correctly gives an authenticated account theme priority over localStorage;
  // a capture matrix deliberately needs to override that account preference.
  const expectedTheme = expectedPageThemes.get(page);
  if (expectedTheme) {
    await page.evaluate((theme) => {
      localStorage.setItem("mangue-ui-theme", theme);
      document.documentElement.classList.remove("light", "dark");
      document.documentElement.classList.add(theme);
      document.documentElement.style.colorScheme = theme;
    }, expectedTheme);
  }

  // 5. Loaded fonts: without this, the first capture of a session is output
  // with the fallback font and different footage.
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);

  if (expectedTheme) {
    const renderedTheme = await page.evaluate(() =>
      document.documentElement.classList.contains("dark") ? "dark" : "light",
    );
    if (renderedTheme !== expectedTheme) {
      throw new Error(
        `captures: ${page.url()} rendered with theme="${renderedTheme}" ` +
          `for the "${expectedTheme}" variant. Check the account theme override.`,
      );
    }
  }
}

/** Saves a capture, building the tree as needed. */
export async function shoot(target, outPath, options = {}) {
  await mkdir(dirname(outPath), { recursive: true });
  await target.screenshot({ path: outPath, animations: "disabled", ...options });
  return outPath;
}

export { CAPTURE };
