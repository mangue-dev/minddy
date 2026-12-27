/**
 * Workflows (MIN-1284): the collection and a result card, for the manual.
 *
 *   CAPTURE_LOCALES=en,fr node captures/shots/documentation-workflows/shot.mjs
 *   node scripts/documentation-figures-webp.mjs
 *
 * The conversation, the computer and the project's workflow come from
 * `localized-fixture.json` through intercepted responses: the demo account has
 * none of them, and every business write is refused.
 */
import { readFile } from "node:fs/promises";
import { openPage, settle, CAPTURE, CAPTURE_LOCALES } from "../../lib/browser.mjs";
import { auroraProjectId } from "../../lib/config.mjs";
import { settleDocumentationPage, captureDocumentationControl } from "../../lib/documentation-frame.mjs";
import { catalog } from "../../lib/messages.mjs";

const locales = process.env.CAPTURE_LOCALES?.split(",").filter(Boolean) ?? CAPTURE_LOCALES;
const fixtures = JSON.parse(await readFile(new URL("./localized-fixture.json", import.meta.url), "utf8"));
const projectId = auroraProjectId(CAPTURE.baseUrl);
const at = CAPTURE.frozenNow;
const deviceId = "5b6f2f0e-6f0b-4c0e-9a55-1d2f3c4b5a60";
const sessionId = "7c0e4d1a-2b3c-4d5e-8f60-718293a4b5c6";

const device = {
  id: deviceId, kind: "desktop", platform: "darwin", name: null, icon: null, version: "0.60.3", clis: ["claude"], capabilities: {},
  repoProjects: [projectId], repoFolders: { [projectId]: "aurora" }, repoPaths: {}, clones: false,
  seenAt: at, offlineAt: null, owner: null, sharedProjectIds: [],
};

const workflow = (fixture) => ({
  ...fixture.workflow, icon: "database", category: "check", steps: [], instructions: "", changesCode: false, repeatable: true,
  id: "3f1d6c52-8a7b-4e90-b1c2-d3e4f5a6b7c8", projectId, version: 1, undoable: false, createdBy: null, createdAt: at, updatedAt: at,
});

const session = (fixture) => ({
  id: sessionId, projectId, withoutFolder: false, issueId: null, issueRef: null, pullRequestId: null, pullRequestRef: null,
  pullRequestState: null, pullRequests: [], origin: "free", cli: "claude", cliVersion: null, nativeSessionId: null, sideChatOf: null,
  routineId: null, deviceId, deviceUserId: null, title: fixture.idea.request, branch: null, model: null, effort: null, fastMode: false,
  permissionMode: "default", turnKind: null, status: "idle", heartbeatAt: null, createdAt: at, updatedAt: at, pinnedAt: null,
  unread: false, owner: { id: deviceId, name: "Camille Roy", avatarSeed: "camille" },
});

function events({ idea }) {
  const tool = { kind: "mcp", server: "minddy", tool: "minddy_publish_result", arguments: {
    type: idea.type, conclusion: idea.conclusion, blocks: [{ type: "arguments", items: idea.items }], workflow: "challenge-idea",
  } };
  return [
    { type: "user_message", text: idea.request },
    { type: "turn_started", turnId: "turn", model: null },
    { type: "tool_started", toolId: "card", name: "mcp__minddy__minddy_publish_result", tool },
    { type: "tool_finished", toolId: "card", ok: true, output: JSON.stringify({ published: true, records: [] }) },
    { type: "turn_finished", turnId: "turn", reason: "done" },
  ].map((event, seq) => ({ seq, at, ...event }));
}

async function open(locale) {
  const opened = await openPage({ locale, theme: "light", viewport: { width: 1440, height: 1400 }, launchArgs: ["--force-color-profile=srgb", "--disable-lcd-text"] });
  const fixture = fixtures[locale];
  const answers = {
    "/api/code-devices": { devices: [device] },
    "/api/code-sessions": { sessions: [session(fixture)] },
    "/api/code-sessions/activity": { sessions: [] },
    [`/api/code-sessions/${sessionId}`]: { session: session(fixture), events: events(fixture), nextAfterSeq: null },
    [`/api/projects/${projectId}/workflows`]: [workflow(fixture)],
  };
  await opened.context.route("**/api/**", (route) => {
    const { pathname } = new URL(route.request().url());
    if (route.request().method() !== "GET") return pathname.startsWith("/api/me/app-tabs") ? route.fallback() : route.abort("blockedbyclient");
    return pathname in answers ? route.fulfill({ json: answers[pathname] }) : route.fallback();
  });
  opened.page.setDefaultTimeout(30000);
  return opened;
}

for (const locale of locales) {
  const { browser, page } = await open(locale);
  const { Workflows: labels } = await catalog(locale);
  const capture = async (control, name) => {
    await settle(page);
    await settleDocumentationPage(page, locale);
    await page.mouse.move(8, 8);
    const { viewport } = await captureDocumentationControl(page, control, `public/documentation/${locale}/${name}.png`);
    console.log(JSON.stringify({ locale, name, viewport }));
  };
  try {
    await page.goto(`${CAPTURE.baseUrl}/agents?view=workflows`, { waitUntil: "load" });
    await page.getByText(fixtures[locale].workflow.title, { exact: true }).waitFor();
    const collection = page.getByRole("group", { name: labels.categories, exact: true }).locator("xpath=..");
    // Cropped to its content, the page loses the margins it has on screen.
    await collection.evaluate((element) => { element.style.padding = "28px"; });
    await capture(collection, "workflows-collection");
    await page.goto(`${CAPTURE.baseUrl}/agents?session=${sessionId}`, { waitUntil: "load" });
    const card = page.locator("[data-workflow-result]");
    await card.getByRole("button", { name: labels.createIssue, exact: true }).waitFor();
    await capture(card, "workflows-result");
  } finally {
    await browser.close();
  }
}
