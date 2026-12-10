import { beforeEach, expect, it, vi } from "vitest";

const insert = vi.hoisted(() => vi.fn());
vi.mock("@/lib/server/notifications", () => ({ insertNotifications: insert }));
import { notifyAddedPeople, peopleBelongToProject } from "./page-database-people";

/** A project owned by "owner" whose members are `members`. */
function project(members: string[]) {
  const query = (data: unknown) => {
    const chain = { select: () => chain, eq: () => chain,
      maybeSingle: async () => ({ data, error: null }),
      then: (resolve: (value: unknown) => void) => resolve({ data, error: null }) };
    return chain;
  };
  return { from: (table: string) => table === "projects"
    ? query({ owner_id: "owner" })
    : query(members.map((user_id) => ({ user_id }))) } as never;
}

const owners = { id: "10000000-0000-4000-8000-000000000001", name: "Owners", type: "people" as const };
const reviewers = { ...owners, id: "10000000-0000-4000-8000-000000000002", name: "Reviewers" };
const notes = { id: "10000000-0000-4000-8000-000000000003", name: "Notes", type: "text" as const };

beforeEach(() => insert.mockReset());

it("notifies each newly added member once across every people cell of a write", async () => {
  await notifyAddedPeople(project(["ana", "ben", "carl"]), {
    projectId: "project", pageId: "entry", actorId: "actor",
    schema: [owners, reviewers, notes],
    changes: [
      { propertyId: owners.id, value: ["ana", "ben", "actor"], expected: ["ben"] },
      { propertyId: reviewers.id, value: ["ana", "carl"], expected: null },
      { propertyId: notes.id, value: "dana", expected: null },
    ],
  });
  expect(insert.mock.calls[0][1].map((row: { user_id: string }) => row.user_id)).toEqual(["ana", "carl"]);
  expect(insert.mock.calls[0][1][0]).toMatchObject({ type: "page_mention", page_id: "entry", actor_id: "actor" });
});

// MIN-1106: a protected page seals its values, so the database trigger that
// refuses an outsider in a people cell sees nothing; the writers check first.
it("accepts only the project's owner and members in people cells", async () => {
  const schema = [owners, notes];
  expect(await peopleBelongToProject(project(["ana"]), { projectId: "project", schema,
    values: [[owners.id, ["owner", "ana"]], [notes.id, "anyone"]] })).toBe(true);
  expect(await peopleBelongToProject(project(["ana"]), { projectId: "project", schema,
    values: [[owners.id, ["ana", "stranger"]]] })).toBe(false);
});

it("never notifies someone outside the project", async () => {
  await notifyAddedPeople(project(["ana"]), {
    projectId: "project", pageId: "entry", actorId: "actor", schema: [owners],
    changes: [{ propertyId: owners.id, value: ["ana", "stranger"], expected: null }],
  });
  expect(insert.mock.calls[0][1].map((row: { user_id: string }) => row.user_id)).toEqual(["ana"]);
});
