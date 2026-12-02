import { createClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { after, postDiscordMessage, configured } = vi.hoisted(() => ({
  after: vi.fn(),
  postDiscordMessage: vi.fn(
    async (_channelId: string, _message: unknown) =>
      "ok" as "ok" | "failed" | "disconnected",
  ),
  configured: { value: true },
}));
vi.mock("next/server", () => ({ after }));
vi.mock("./api", () => ({
  isDiscordConfigured: () => configured.value,
  postDiscordMessage,
}));

const { dispatchDiscordForEvents } = await import("./feed");

interface LinkFixture {
  channel_id: string | null;
  events: string[];
  locale: string;
  last_status: string | null;
}

function database(link: Partial<LinkFixture> | null = {}) {
  const requests: Request[] = [];
  const service = createClient("https://fixture.supabase.co", "fixture-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (input, init) => {
        const request = new Request(input, init);
        requests.push(request);
        if (request.method === "PATCH") return new Response(null, { status: 204 });
        const table = new URL(request.url).pathname.split("/").at(-1);
        if (table === "issues") {
          return Response.json([
            { id: "issue-1", project_id: "project-1", number: 42, title: "Fix the login page" },
          ]);
        }
        if (table === "project_discord_links") {
          return Response.json(
            link === null
              ? []
              : [{
                  project_id: "project-1",
                  guild_id: "222222222222222222",
                  channel_id: "333333333333333333",
                  events: ["issue.created", "issue.status_changed"],
                  locale: "en",
                  last_status: null,
                  last_at: null,
                  ...link,
                }],
          );
        }
        return Response.json([{ id: "project-1", key: "MIN" }]);
      },
    },
  });
  const patches = () =>
    Promise.all(
      requests.filter((r) => r.method === "PATCH").map((r) => r.clone().json()),
    );
  return { service, requests, patches };
}

const created = { issue_id: "issue-1", actor_id: null, type: "created" };
const statusChanged = {
  issue_id: "issue-1",
  actor_id: null,
  type: "updated",
  field: "status",
  from_value: "todo",
  to_value: "in_progress",
};

async function run() {
  await after.mock.calls[0][0]();
}

beforeEach(() => {
  vi.clearAllMocks();
  after.mockReset();
  postDiscordMessage.mockResolvedValue("ok");
  configured.value = true;
});

describe("Discord channel feed", () => {
  it("does nothing on an instance without a Discord application", () => {
    configured.value = false;
    const { service } = database();
    dispatchDiscordForEvents(service, [created]);
    expect(after).not.toHaveBeenCalled();
  });

  it("ignores activity that is neither a creation nor a status change", () => {
    const { service } = database();
    dispatchDiscordForEvents(service, [
      { issue_id: "issue-1", actor_id: null, type: "updated", field: "title" },
    ]);
    expect(after).not.toHaveBeenCalled();
  });

  it("posts a new issue to the linked channel after the response, with its readable link", async () => {
    const { service, requests, patches } = database();
    dispatchDiscordForEvents(service, [created]);
    expect(requests).toHaveLength(0);
    await run();

    expect(postDiscordMessage).toHaveBeenCalledTimes(1);
    const [channelId, message] = postDiscordMessage.mock.calls[0] as unknown as [
      string,
      { embeds: Array<{ title: string; url: string; description: string }> },
    ];
    expect(channelId).toBe("333333333333333333");
    expect(message.embeds[0].title).toBe("MIN-42 · Fix the login page");
    expect(message.embeds[0].url).toMatch(/\?issue=MIN-42$/);
    expect(message.embeds[0].description).toBe("New issue");
    expect(await patches()).toEqual([expect.objectContaining({ last_status: "ok" })]);
  });

  it("names both statuses in the channel's language", async () => {
    const { service } = database({ locale: "fr" });
    dispatchDiscordForEvents(service, [statusChanged]);
    await run();
    const message = postDiscordMessage.mock.calls[0][1] as unknown as {
      embeds: Array<{ description: string }>;
    };
    expect(message.embeds[0].description).toBe("À faire → En cours");
  });

  it("skips an event the owner turned off", async () => {
    const { service } = database({ events: ["issue.created"] });
    dispatchDiscordForEvents(service, [statusChanged]);
    await run();
    expect(postDiscordMessage).not.toHaveBeenCalled();
  });

  it("posts nothing before a channel is chosen, or once Discord refused it", async () => {
    for (const link of [null, { last_status: "disconnected" }]) {
      after.mockReset();
      const { service } = database(link);
      dispatchDiscordForEvents(service, [created]);
      await run();
    }
    expect(postDiscordMessage).not.toHaveBeenCalled();
  });

  it("stops at the first refusal and records the channel as disconnected", async () => {
    postDiscordMessage.mockResolvedValue("disconnected");
    const { service, patches } = database();
    dispatchDiscordForEvents(service, [created, statusChanged]);
    await run();
    expect(postDiscordMessage).toHaveBeenCalledTimes(1);
    expect(await patches()).toEqual([
      expect.objectContaining({ last_status: "disconnected" }),
    ]);
  });
});
