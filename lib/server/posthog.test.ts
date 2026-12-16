import { beforeEach, describe, expect, it, vi } from "vitest";

const posthogMock = vi.hoisted(() => ({
  capture: vi.fn(),
  identify: vi.fn(),
  flush: vi.fn().mockResolvedValue(undefined),
  constructor: vi.fn(),
}));

vi.mock("next/server", () => ({
  after: vi.fn((callback: () => unknown) => void callback()),
}));

const cookieMock = vi.hoisted(() => ({
  read: vi.fn<() => Promise<{ get: (name: string) => { value: string } | undefined }>>(),
}));

vi.mock("next/headers", () => ({
  cookies: () => cookieMock.read(),
}));

function cookieJar(values: Record<string, string>) {
  return { get: (name: string) => (name in values ? { value: values[name] } : undefined) };
}

vi.mock("posthog-node", () => ({
  PostHog: class {
    capture = posthogMock.capture;
    identify = posthogMock.identify;
    flush = posthogMock.flush;

    constructor(key: string, options: unknown) {
      posthogMock.constructor(key, options);
    }
  },
}));

describe("server PostHog", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("POSTHOG_API_KEY", "server-key");
    vi.stubEnv("POSTHOG_HOST", "https://analytics.example.test");
    cookieMock.read.mockResolvedValue(cookieJar({}));
  });

  it("initializes no client without a complete key/host pair", async () => {
    vi.stubEnv("POSTHOG_HOST", "");
    const { getServerPostHog } = await import("./posthog");

    expect(getServerPostHog()).toBeNull();
    expect(posthogMock.constructor).not.toHaveBeenCalled();
  });

  it.each([
    { serverKey: "server-key", serverHost: "" },
    { serverKey: "", serverHost: "https://server.example.test" },
  ])(
    "does not mask a half server configuration with the public pair",
    async ({ serverKey, serverHost }) => {
      vi.stubEnv("POSTHOG_API_KEY", serverKey);
      vi.stubEnv("POSTHOG_HOST", serverHost);
      vi.stubEnv("MINDDY_PUBLIC_POSTHOG_KEY", "public-key");
      vi.stubEnv("MINDDY_PUBLIC_POSTHOG_HOST", "https://public.example.test");
      const { getServerPostHog } = await import("./posthog");

      expect(getServerPostHog()).toBeNull();
      expect(posthogMock.constructor).not.toHaveBeenCalled();
    },
  );

  it("reuses the public pair when the server pair is entirely absent", async () => {
    vi.stubEnv("POSTHOG_API_KEY", "");
    vi.stubEnv("POSTHOG_HOST", "");
    vi.stubEnv("MINDDY_PUBLIC_POSTHOG_KEY", "public-key");
    vi.stubEnv("MINDDY_PUBLIC_POSTHOG_HOST", "https://public.example.test");
    const { getServerPostHog } = await import("./posthog");

    expect(getServerPostHog()).not.toBeNull();
    expect(posthogMock.constructor).toHaveBeenCalledWith("public-key", {
      host: "https://public.example.test",
      flushAt: 5,
      flushInterval: 10_000,
      enableExceptionAutocapture: false,
    });
  });

  it("keeps process-level exception capture off unless the flag opts in", async () => {
    vi.stubEnv("MINDDY_PUBLIC_ERROR_TRACKING", "1");
    const { getServerPostHog } = await import("./posthog");

    expect(getServerPostHog()).not.toBeNull();
    expect(posthogMock.constructor).toHaveBeenCalledWith("server-key", {
      host: "https://analytics.example.test",
      flushAt: 5,
      flushInterval: 10_000,
      enableExceptionAutocapture: true,
    });
  });

  it("rejects out-of-catalog events and sanitizes the allowed ones", async () => {
    const { captureServerEvent } = await import("./posthog");

    captureServerEvent({
      distinctId: "user-1",
      event: "issue_created_server",
      properties: {
        status: "todo\nsecret",
        count: 2,
        nested: { title: "must not leave" },
        $dangerous: "reserved",
        $process_person_profile: false,
      },
      groups: { project: "project-1" },
    });
    captureServerEvent({
      distinctId: "user-1",
      event: "invented_event" as "issue_created_server",
    });

    expect(posthogMock.capture).toHaveBeenCalledTimes(1);
    expect(posthogMock.capture).toHaveBeenCalledWith({
      distinctId: "user-1",
      event: "issue_created_server",
      properties: {
        status: "todo secret",
        count: 2,
        $process_person_profile: false,
      },
      groups: { project: "project-1" },
    });
  });

  describe("a write made in the app (MIN-1189)", () => {
    const webEvent = {
      distinctId: "user-1",
      event: "project_created_server" as const,
      properties: { source: "web", project_id: "project-1" },
    };

    it("is sent when the device has not declined analytics", async () => {
      const { captureServerEvent } = await import("./posthog");

      captureServerEvent(webEvent);

      await vi.waitFor(() => expect(posthogMock.capture).toHaveBeenCalledTimes(1));
      expect(posthogMock.flush).toHaveBeenCalled();
    });

    it("is dropped when the device declined analytics", async () => {
      cookieMock.read.mockResolvedValue(cookieJar({ "minddy-analytics-declined": "1" }));
      const { captureServerEvent } = await import("./posthog");

      captureServerEvent(webEvent);
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(cookieMock.read).toHaveBeenCalled();
      expect(posthogMock.capture).not.toHaveBeenCalled();
    });

    it("is dropped when the cookies cannot be read", async () => {
      cookieMock.read.mockRejectedValue(new Error("outside a request"));
      const { captureServerEvent } = await import("./posthog");

      captureServerEvent(webEvent);
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(posthogMock.capture).not.toHaveBeenCalled();
    });

    it("leaves writes from other sources counted on a declined device", async () => {
      cookieMock.read.mockResolvedValue(cookieJar({ "minddy-analytics-declined": "1" }));
      const { captureServerEvent } = await import("./posthog");

      captureServerEvent({ ...webEvent, properties: { source: "mcp", project_id: "project-1" } });

      expect(posthogMock.capture).toHaveBeenCalledTimes(1);
      expect(cookieMock.read).not.toHaveBeenCalled();
    });
  });

  it("sanitizes person properties too", async () => {
    const { identifyServerUser } = await import("./posthog");

    identifyServerUser("user-1", {
      plan: "cloud",
      profile: { email: "secret@example.test" },
      $set: "reserved",
    });

    expect(posthogMock.identify).toHaveBeenCalledWith({
      distinctId: "user-1",
      properties: { plan: "cloud" },
    });
  });

  it("builds a deferred event only when a client exists, and flushes it (MIN-1189)", async () => {
    vi.stubEnv("POSTHOG_HOST", "");
    const off = await import("./posthog");
    const build = vi.fn();
    off.captureServerEventAfter(build);
    expect(build).not.toHaveBeenCalled();

    vi.resetModules();
    vi.stubEnv("POSTHOG_HOST", "https://analytics.example.test");
    const { captureServerEventAfter } = await import("./posthog");
    captureServerEventAfter(async () => ({
      distinctId: "user-1",
      event: "api_key_used",
      properties: { agent: "claude", note: { text: "must not leave" } },
      uuid: "5a8d3a32-35a5-5c1f-9c2e-3f0b1f4c2d10",
    }));
    await vi.waitFor(() => expect(posthogMock.flush).toHaveBeenCalled());
    expect(posthogMock.capture).toHaveBeenCalledWith({
      distinctId: "user-1",
      event: "api_key_used",
      properties: { agent: "claude" },
      groups: {},
      uuid: "5a8d3a32-35a5-5c1f-9c2e-3f0b1f4c2d10",
    });
  });

  it("drops a deferred event whose build gives up or fails", async () => {
    const { captureServerEventAfter } = await import("./posthog");
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    captureServerEventAfter(async () => null);
    captureServerEventAfter(async () => {
      throw new Error("read failed");
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(posthogMock.capture).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});
