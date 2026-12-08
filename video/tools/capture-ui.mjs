#!/usr/bin/env node
// Copies a piece of minddy's real interface as an HTML fragment for a film: the element's markup with its
// classes (styled by the film's assets/app.css, a copy of the app's compiled CSS), its images inlined as data
// URLs, and the inline styles of entry animations removed. Films rebuild screens from these fragments rather
// than from screenshots, so text stays sharp and every state can be animated.
//
//   node video/tools/capture-ui.mjs landing feedback --path /f/<board id> --text "An RSS feed of incidents" \
//     --contains "Made with" --contains "Share feedback" --width 1736 --height 1085 --anonymous
//   node video/tools/capture-ui.mjs landing board --path /en --selector ".grid.grid-cols-4"
//
// --selector takes the first element matching a CSS selector. --text takes the element whose whole text is
// that string, then climbs to the first ancestor that also contains every --contains string. The page opens
// with the capture tooling (captures/lib/browser.mjs: the demo account unless --anonymous, the capture base URL,
// frozen clock), in --locale and light theme, and every request that could write is aborted.
//
// It writes output/video/<film>/ui/<name>.html. Compare it with assets/ui/<name>.html before copying it over:
// several fragments were edited by hand after their capture (see docs/marketing-video.md).
import fs from "node:fs";
import path from "node:path";
import { CAPTURE, openPage } from "../../captures/lib/browser.mjs";
import { REPO, parseArgs, rel } from "./lib.mjs";

const usage = "node video/tools/capture-ui.mjs <film> <name> --path <url path> (--selector <css> | --text <string> [--contains <string>…]) [--locale <lang>] [--width <px> --height <px>] [--anonymous]";
const { film, lang, flags, rest } = parseArgs(usage);
const [name] = rest;
if (!name || typeof flags.path !== "string" || (!flags.selector && !flags.text)) {
  console.error(`Usage: ${usage}`);
  process.exit(1);
}

const viewport = { width: Number(flags.width ?? 1440), height: Number(flags.height ?? 900) };
const { browser, context, page } = await openPage({ theme: "light", locale: lang, viewport, authed: !flags.anonymous });
// Read-only: page loads, plus the sign-in refresh and the read RPCs the app needs to render.
await context.route("**/*", (route) => {
  const request = route.request();
  const { pathname } = new URL(request.url());
  const read = ["GET", "HEAD", "OPTIONS"].includes(request.method());
  const allowedPost = request.method() === "POST" && (pathname.startsWith("/auth/v1/token") || pathname.startsWith("/rest/v1/rpc/"));
  return read || allowedPost ? route.fallback() : route.abort();
});
await page.goto(new URL(flags.path, CAPTURE.baseUrl).href, { waitUntil: "domcontentloaded" });
if (flags.selector) await page.locator(flags.selector).first().waitFor({ timeout: 90_000 });
else await page.getByText(flags.text, { exact: true }).first().waitFor({ timeout: 90_000 });
// Let entry animations finish and images load.
await page.waitForTimeout(2500);

const html = await page.evaluate(
  async ({ selector, text, contains }) => {
    let element;
    if (selector) element = document.querySelector(selector);
    else {
      element = [...document.querySelectorAll("body *")].find((e) => e.children.length === 0 && e.textContent.trim() === text);
      while (element && !contains.every((c) => element.textContent.includes(c))) element = element.parentElement;
    }
    if (!element) return null;
    const copy = element.cloneNode(true);
    for (const img of copy.querySelectorAll("img")) {
      const original = [...element.querySelectorAll("img")].find((i) => i.getAttribute("src") === img.getAttribute("src"));
      try {
        const blob = await (await fetch(original?.currentSrc || img.src)).blob();
        img.src = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.readAsDataURL(blob);
        });
        img.removeAttribute("srcset");
      } catch {
        // A cross-origin image without CORS stays a URL; check it in the film.
      }
    }
    copy.querySelectorAll("script").forEach((s) => s.remove());
    // Motion libraries leave their last frame in inline styles; the film animates these itself.
    for (const node of [copy, ...copy.querySelectorAll("[style]")]) {
      const kept = (node.getAttribute("style") ?? "")
        .split(";")
        .map((d) => d.trim())
        .filter((d) => d && !/^(opacity|transform|will-change|filter|height|translate|scale)\s*:/.test(d));
      if (kept.length) node.setAttribute("style", kept.join("; "));
      else node.removeAttribute("style");
    }
    return copy.outerHTML;
  },
  { selector: flags.selector ?? null, text: flags.text ?? null, contains: [].concat(flags.contains ?? []) },
);
await browser.close();
if (!html) throw new Error("No element matched");

const file = path.join(REPO, "output/video", film, "ui", `${name}.html`);
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, html);
console.log(`${rel(file)}  ${html.length} characters`);
