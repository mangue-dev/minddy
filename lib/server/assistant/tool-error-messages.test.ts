import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { turnToolMode } from "@/lib/server/numo/turn-tool-access";

/**
 * The sentences Numo relays for each error key of the shared cores. They are
 * stored in conversations, so a reshaped table must keep every pair.
 */

const PROJECT = "11111111-1111-4111-8111-111111111111";
const ITEM = "22222222-2222-4222-8222-222222222222";

const h = vi.hoisted(() => ({
  getProjectAccess: vi.fn(),
  updateRoutine: vi.fn(),
  updateProjectSettings: vi.fn(),
  softDeleteItem: vi.fn(),
  createIssueForProject: vi.fn(),
}));
vi.mock("@/lib/server/project-access", async (original) => ({
  ...await original<typeof import("@/lib/server/project-access")>(),
  getProjectAccess: h.getProjectAccess,
}));
vi.mock("@/lib/server/routines", async (original) => ({
  ...await original<typeof import("@/lib/server/routines")>(),
  updateRoutine: h.updateRoutine,
}));
vi.mock("@/lib/server/update-project", async (original) => ({
  ...await original<typeof import("@/lib/server/update-project")>(),
  updateProjectSettings: h.updateProjectSettings,
}));
vi.mock("@/lib/server/trash", async (original) => ({
  ...await original<typeof import("@/lib/server/trash")>(),
  softDeleteItem: h.softDeleteItem,
}));
vi.mock("@/lib/server/create-issue", async (original) => ({
  ...await original<typeof import("@/lib/server/create-issue")>(),
  createIssueForProject: h.createIssueForProject,
}));

const { executeTool } = await import("./execute-tool");

const closedClient = new Proxy({}, {
  get() {
    throw new Error("the cores are mocked: no query runs");
  },
}) as SupabaseClient;

const context = {
  mode: turnToolMode({}),
  projectId: null,
  userId: "owner",
  supabase: closedClient,
  service: closedClient,
  locale: "en",
};

const ROUTINE_KEYS = [
  "projectNotFound", "ownerOnly", "routineNotFound", "promptRequired", "invalidTrigger",
  "invalidSchedule", "unknownTimezone", "noFieldsToUpdate", "databaseError",
];
const SETTINGS_KEYS = [
  "ownerOnly", "readerCannotInvite", "projectNotFound", "nameRequired", "invalidProjectKey",
  "projectKeyAlreadyUsed", "noFieldsToUpdate", "invalidAiLanguage", "invalidEmail",
  "alreadyOwner", "alreadyMember", "invitationAlreadyPending", "invitationDailyLimit",
  "memberLimitReached", "cannotRemoveOwner", "cannotChangeOwner", "invalidRole",
  "memberNotFound", "invitationNotFound", "invalidColor", "categoryNotFound",
  "integrationNameRequired", "integrationNotFound", "boardNotFound", "webhookInvalidUrl",
  "webhookHumanOnly", "webhookInvalidConfig", "projectAutomationsRetired",
  "smartAssignNotAllowed", "webhookIssuesOnly", "invalidRequest", "objectiveNotFound",
  "invalidSmartAssignFromStatus", "invalidSmartTriageMode", "collaboratorNotFound",
  "transferTargetNotMember", "transferKeyConflict", "transferStorageQuota", "readOnlyProject",
  "databaseError",
];
const TRASH_KEYS = [
  "issueNotFound", "projectNotFound", "objectiveNotFound", "feedbackNotFound",
  "routineNotFound", "pageNotFound", "pageDatabaseRestoreParent", "pageStale", "ownerOnly",
  "readOnlyProject", "projectKeyAlreadyUsed", "projectLimitReached", "issueLimitReached",
  "databaseError",
];
const ROLE_KEYS = ["readOnlyProject", "commentNotAllowed", "aKeyWithoutSentence"];

async function relayed(toolName: string, args: Record<string, unknown>, keys: string[], core: ReturnType<typeof vi.fn>) {
  const lines: string[] = [];
  for (const errorKey of keys) {
    core.mockResolvedValueOnce({ ok: false, status: 400, errorKey });
    const execution = await executeTool(toolName, args, context);
    lines.push(`${errorKey} | ${JSON.stringify(execution)}`);
  }
  return lines;
}

beforeEach(() => {
  vi.clearAllMocks();
  h.getProjectAccess.mockResolvedValue({
    project: { id: PROJECT, key: "MIN", name: "minddy", owner_id: "owner" },
    isOwner: true, isMember: true, role: "owner", canWrite: true, canComment: true,
  });
});

describe("Numo error sentences", () => {
  it("relays each core error key with the same sentence", async () => {
    const sections = [
      ["update_routine", await relayed("update_routine",
        { project_id: PROJECT, routine_id: ITEM, enabled: false }, ROUTINE_KEYS, h.updateRoutine)],
      ["update_project", await relayed("update_project",
        { project_id: PROJECT, name: "minddy" }, SETTINGS_KEYS, h.updateProjectSettings)],
      ["move_to_trash", await relayed("move_to_trash",
        { type: "issue", id: ITEM }, TRASH_KEYS, h.softDeleteItem)],
      ["create_issue", await relayed("create_issue",
        { project_id: PROJECT, title: "A title" }, ROLE_KEYS, h.createIssueForProject)],
    ] as const;
    const text = sections.map(([tool, lines]) => [`## ${tool}`, ...lines].join("\n")).join("\n\n");
    await expect(`${text}\n`).toMatchFileSnapshot("./__snapshots__/tool-error-messages.txt");
  });
});
