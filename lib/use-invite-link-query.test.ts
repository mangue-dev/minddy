import { QueryClient } from "@tanstack/react-query";
import { beforeEach, expect, it, vi } from "vitest";

const peek = vi.hoisted(() => vi.fn());
vi.mock("./members-api", () => ({ peekInviteLinkApi: peek }));

import { inviteLinkWarmupOptions } from "./use-invite-link-query";

const link = { token: "peeked", role: "member", canComment: false };
let client: QueryClient;
beforeEach(() => { client = new QueryClient(); });
const warm = () => client.prefetchQuery(inviteLinkWarmupOptions("p1"));

it("fills the section's cache with an existing link", async () => {
  peek.mockResolvedValue(link);
  await warm();
  expect(client.getQueryData(["invite-link", "p1"])).toEqual(link);
});

it("leaves the section to create a missing link", async () => {
  peek.mockResolvedValue(null);
  await warm();
  expect(client.getQueryState(["invite-link", "p1"])).toBeUndefined();
});

it("keeps a link the section already read", async () => {
  client.setQueryData(["invite-link", "p1"], { ...link, token: "current" });
  peek.mockResolvedValue(link);
  await warm();
  expect(client.getQueryData(["invite-link", "p1"])).toMatchObject({ token: "current" });
});
