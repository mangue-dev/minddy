import { setTimeout as sleep } from "node:timers/promises";
import { BrowserWindow, session, type NativeImage, type Session, type WebContents } from "electron";

import { isLoopbackPage } from "@/lib/code-agent/dev-server";
import type { CodeServerPage } from "@/lib/code-agent/events";
import { CODE_IMAGE_PREVIEW_MAX_CHARS, CODE_SERVER_PAGE_TITLE_MAX } from "@/lib/code-agent/images";

/**
 * The home page of a local server a code agent left running (MIN-1375),
 * drawn in a window nobody sees: its title and a picture of its top. The page
 * is the repository's code, so its window has no preload, no permission, no
 * dialog and no cookie of the app, and it only goes to pages of this computer.
 */

const WIDTH = 1280;
const HEIGHT = 720;
/** The part of the window the chat shows, in the shape of the card's picture. */
const PICTURE_HEIGHT = 534;
/** Twice the card's width, for dense screens. */
const PICTURE_WIDTH = 960;
const JPEG_QUALITIES = [82, 70, 55];

/** How long a server may take to answer: a first start compiles. */
const ANSWER_MS = 60_000;
const RETRY_MS = 1_500;
/** How long its page may take to load, a first compilation included; past that, it is drawn as it is. */
const LOAD_MS = 60_000;
/** What a page draws once loaded: fonts, data, the end of an entrance. */
const SETTLE_MS = 1_500;

/** The server does not listen yet, or not fully: refused, reset, closed or empty. */
const NOT_LISTENING = new Set([-100, -101, -102, -324]);
/** Any world but the page's own, whose code cannot change what is read there. */
const ISOLATED_WORLD = 1_375;

const windows = new WeakSet<BrowserWindow>();

/** Whether a window is one of these, which the shell's own windows ignore. */
export function isServerPageWindow(window: BrowserWindow): boolean {
  return windows.has(window);
}

let pages: Session | null = null;

/** Their session, in memory only: none of the app's cookies, nothing granted, and no cache, so that a server started again shows its page of now. */
function pageSession(): Session {
  if (pages) return pages;
  pages = session.fromPartition("code-server-page", { cache: false });
  pages.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  pages.setPermissionCheckHandler(() => false);
  pages.setDevicePermissionHandler(() => false);
  pages.on("will-download", (event) => event.preventDefault());
  // A local server signs its own certificate; any other host is checked as usual.
  pages.setCertificateVerifyProc(({ hostname }, callback) => callback(isLoopbackPage(`https://${hostname}`) ? 0 : -3));
  return pages;
}

function openWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: WIDTH, height: HEIGHT, useContentSize: true, show: false, frame: false, focusable: false, skipTaskbar: true,
    webPreferences: {
      session: pageSession(), contextIsolation: true, nodeIntegration: false, sandbox: true, webviewTag: false,
      disableDialogs: true, backgroundThrottling: false, spellcheck: false,
    },
  });
  windows.add(window);
  const contents = window.webContents;
  contents.setAudioMuted(true);
  contents.setWindowOpenHandler(() => ({ action: "deny" }));
  const stay = (event: { url: string; isMainFrame: boolean; preventDefault(): void }) => {
    if (event.isMainFrame && !isLoopbackPage(event.url)) event.preventDefault();
  };
  contents.on("will-frame-navigate", stay);
  contents.on("will-redirect", stay);
  // The picture needs no scroll bar at its edge.
  contents.on("dom-ready", () => void contents.insertCSS("::-webkit-scrollbar { display: none }", { cssOrigin: "user" }).catch(() => {}));
  return window;
}

/** Loads the page once the server answers, until it stops loading or takes too long. */
async function load(contents: WebContents, url: string): Promise<void> {
  const answerBy = Date.now() + ANSWER_MS;
  let failure: number | "slow" | null;
  for (;;) {
    failure = await Promise.race([
      contents.loadURL(url).then(() => null, (error: { errno?: number }) => error.errno ?? 0),
      sleep(LOAD_MS, "slow" as const),
    ]);
    if (typeof failure !== "number" || !NOT_LISTENING.has(failure) || Date.now() > answerBy) break;
    await sleep(RETRY_MS);
  }
  // A page that sends elsewhere as it loads fails the first load and starts another.
  if (failure !== "slow" && contents.isLoading()) {
    await Promise.race([new Promise<void>((resolve) => contents.once("did-stop-loading", () => resolve())), sleep(LOAD_MS)]);
  }
  await sleep(SETTLE_MS);
  // One that never ends loading is shown with what came; nothing reads it before it stops.
  if (contents.isLoading()) contents.stop();
}

async function draw(contents: WebContents, url: string): Promise<CodeServerPage | null> {
  let status: number | null = null;
  contents.on("did-navigate", (_event, _url, code) => { status = code; });
  await load(contents, url);
  if (status === null || status >= 400 || !isLoopbackPage(contents.getURL())) return null;
  const about: unknown = await contents.executeJavaScriptInIsolatedWorld(ISOLATED_WORLD,
    [{ code: "[document.contentType, document.title]" }]);
  const [type, title] = Array.isArray(about) ? about : [];
  // An API answers with data, which is no page to show.
  if (type !== "text/html" && type !== "application/xhtml+xml") return null;
  const preview = pictureOf(await contents.capturePage({ x: 0, y: 0, width: WIDTH, height: PICTURE_HEIGHT }));
  const name = typeof title === "string" ? title.trim().slice(0, CODE_SERVER_PAGE_TITLE_MAX) : "";
  return preview ? { preview, ...(name ? { title: name } : {}) } : null;
}

/** The picture as the conversation carries it, or null for a page that drew nothing. */
function pictureOf(image: NativeImage): string | null {
  if (image.isEmpty() || isPlain(image)) return null;
  const small = image.resize({ width: PICTURE_WIDTH, quality: "best" });
  for (const quality of JPEG_QUALITIES) {
    const url = `data:image/jpeg;base64,${small.toJPEG(quality).toString("base64")}`;
    if (url.length <= CODE_IMAGE_PREVIEW_MAX_CHARS) return url;
  }
  return null;
}

/** Whether every pixel has the same color. */
function isPlain(image: NativeImage): boolean {
  const pixels = image.toBitmap();
  return pixels.equals(Buffer.alloc(pixels.length, pixels.subarray(0, 4)));
}

/** Reads the page of a local server, waiting for it to answer; null when it shows none, or once `signal` aborts. */
export async function readServerPage(url: string, signal: AbortSignal): Promise<CodeServerPage | null> {
  if (signal.aborted || !isLoopbackPage(url)) return null;
  const window = openWindow();
  const stopped = new Promise<null>((resolve) => signal.addEventListener("abort", () => resolve(null), { once: true }));
  try {
    return await Promise.race([
      draw(window.webContents, url).catch(() => null),
      stopped,
      sleep(ANSWER_MS + 2 * LOAD_MS + 10_000, null, { ref: false }),
    ]);
  } finally {
    if (!window.isDestroyed()) window.destroy();
  }
}
