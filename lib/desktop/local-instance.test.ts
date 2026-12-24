import { describe, expect, it } from "vitest";
import { tomlValue } from "../../scripts/supabase-config-toml.mjs";

import {
  DEFAULT_PORTS,
  MAX_AUTOMATIC_RESTARTS,
  appContainerEnvironment,
  appRunArguments,
  chooseSupabasePorts,
  configPorts,
  configPostgresMajor,
  configProjectId,
  containerName,
  durableKeys,
  needsUpdate,
  newProjectId,
  parseContainerListing,
  parseInstanceState,
  projectVolumes,
  redactDiagnostic,
  renderSupabaseConfig,
  restartDelayMs,
  rotatedLogName,
  schedulerRunArguments,
  serverContainerPlan,
  supabasePortBlock,
  tailLines,
  validProjectId,
  withArchivedDataKeys,
  withRestoredKeys,
  type LocalInstanceState,
} from "./local-instance";

const state: LocalInstanceState = {
  format: 1,
  id: "default",
  projectId: "minddy_desktop_1a2b3c4d",
  ports: { app: 6463, api: 54421, db: 54422, shadow: 54420 },
  postgresMajor: 17,
  release: "0.51.0",
  image: "ghcr.io/mangue-dev/minddy:v0.51.0@sha256:" + "a".repeat(64),
  previousImage: null,
  createdAt: "2026-12-12T10:00:00.000Z",
};

const TEMPLATE = `project_id = "minddy"

[api]
enabled = true
port = 54321

[db]
port = 54322
shadow_port = 54320
major_version = 17

[auth]
site_url = "http://localhost:6463"
`;

describe("the instance's identity (MIN-1147)", () => {
  it("gives a new instance its own project, never the developer's `minddy`", () => {
    expect(newProjectId("1a2b3c4d")).toBe("minddy_desktop_1a2b3c4d");
    expect(validProjectId("minddy_desktop_1a2b3c4d")).toBe(true);
    expect(validProjectId("../etc")).toBe(false);
    expect(validProjectId("Minddy")).toBe(false);
  });

  it("reads back what it wrote, and refuses anything else", () => {
    expect(parseInstanceState(JSON.parse(JSON.stringify(state)))).toEqual(state);
    expect(parseInstanceState({ ...state, projectId: "rm -rf" })).toBeNull();
    expect(parseInstanceState({ ...state, format: 2 })).toBeNull();
    expect(parseInstanceState(null)).toBeNull();
  });
});

describe("ports", () => {
  it("takes the first block of three free ports, the CLI's own first", async () => {
    expect(supabasePortBlock(0)).toEqual({ shadow: 54320, api: 54321, db: 54322 });
    expect(await chooseSupabasePorts(async () => true)).toEqual(supabasePortBlock(0));
    // A developer's stack on the defaults: the next block.
    expect(await chooseSupabasePorts(async (port) => port >= 54400)).toEqual({ shadow: 54420, api: 54421, db: 54422 });
    expect(await chooseSupabasePorts(async () => false)).toBeNull();
  });
});

describe("the release's Supabase configuration", () => {
  it("is rendered for the instance's project, ports and PostgreSQL major", () => {
    const rendered = renderSupabaseConfig(TEMPLATE, { ...state, postgresMajor: 15 });
    expect(configProjectId(rendered)).toBe(state.projectId);
    expect(configPorts(rendered)).toEqual({ api: 54421, db: 54422, shadow: 54420 });
    // An instance keeps the major its data was written with.
    expect(configPostgresMajor(rendered)).toBe(15);
    expect(rendered).toContain('site_url = "http://localhost:6463"');
    expect(rendered).toContain("enabled = true");
    // One account, created by the app: nobody signs up (MIN-1163).
    expect(tomlValue(rendered, "auth", "enable_signup")).toBe("false");
  });

  it("reads a clone's configuration, the CLI's defaults where it is silent", () => {
    expect(configPorts('project_id = "minddy"\n')).toEqual({ api: DEFAULT_PORTS.api, db: DEFAULT_PORTS.db, shadow: DEFAULT_PORTS.shadow });
    expect(configPostgresMajor(TEMPLATE)).toBe(17);
  });

  it("refuses a template without a project", () => {
    expect(() => renderSupabaseConfig("[api]\nport = 1\n", state)).toThrow(/project_id/);
  });
});

describe("containers", () => {
  it("gives the server the instance's values, with what differs inside Docker", () => {
    const env = appContainerEnvironment('MINDDY_DATA_ROOT_KEY="abc"\nMINDDY_PUBLIC_SUPABASE_URL=http://127.0.0.1:54421\n', state);
    expect(env).toContain("MINDDY_DATA_ROOT_KEY=abc\n");
    expect(env).toContain("MINDDY_PUBLIC_SUPABASE_URL=http://127.0.0.1:54421\n");
    expect(env).toContain(`SUPABASE_INTERNAL_URL=http://supabase_kong_${state.projectId}:8000\n`);
    expect(env).toContain("MINDDY_PUBLIC_APP_URL=http://localhost:6463\n");
    expect(() => appContainerEnvironment("", state, { KEY: "a\nb" })).toThrow(/line break/);
  });

  it("publishes the server on the loopback only, labelled and confined", () => {
    const args = appRunArguments({ state, image: state.image!, release: "0.51.0", network: "minddy_local", envFile: "/x/.server.env" });
    expect(args).toEqual(expect.arrayContaining(["--publish", "127.0.0.1:6463:3000", "--restart", "unless-stopped", "--cap-drop", "ALL"]));
    expect(args).toEqual(expect.arrayContaining(["--label", "app.minddy.desktop.instance=default"]));
    expect(args.at(-1)).toBe(state.image);
    expect(args.join(" ")).not.toMatch(/secret|password/i);
  });

  it("keeps the scheduler's secret off the command line", () => {
    const args = schedulerRunArguments({ state, image: "node:24", release: "0.51.0", network: "minddy_local", source: "console.log(1)" });
    const index = args.indexOf("CRON_SECRET");
    expect(args[index - 1]).toBe("--env");
    expect(args).toContain(`MINDDY_SCHEDULER_URL=http://${containerName(state, "app")}:3000`);
    expect(args.slice(-4)).toEqual(["node", "--input-type=module", "--eval", "console.log(1)"]);
    // Without an init, Node.js ignores the stop signal as process 1.
    expect(args.indexOf("--init")).toBeLessThan(args.indexOf("node:24"));
    expect(args).toContain("--init");
  });

  it("adopts a server left running at the right image, and replaces anything else", () => {
    const [found] = parseContainerListing(
      JSON.stringify({ Names: "minddy_app_x", State: "running", Status: "Up 3 minutes (healthy)", Image: state.image, Labels: "a=b,app.minddy.desktop.release=0.51.0" }),
    );
    expect(found).toEqual({ name: "minddy_app_x", running: true, stopped: false, healthy: true, image: state.image, release: "0.51.0" });
    expect(serverContainerPlan(found, state.image!)).toBe("adopt");
    expect(serverContainerPlan({ ...found, healthy: false }, state.image!)).toBe("replace");
    expect(serverContainerPlan({ ...found, running: false }, state.image!)).toBe("replace");
    expect(serverContainerPlan(found, "ghcr.io/mangue-dev/minddy:v0.52.0")).toBe("replace");
    expect(serverContainerPlan(undefined, state.image!)).toBe("create");
    expect(parseContainerListing("not json\n\n")).toEqual([]);
  });

  it("tells a server that stopped or crashes in a loop from one still starting", () => {
    const listing = (State: string, Status: string) =>
      parseContainerListing(JSON.stringify({ Names: "minddy_app_x", State, Status, Image: state.image }))[0];
    // No health status in either: the stop must not hang on one.
    expect(listing("exited", "Exited (1) 3 seconds ago")).toMatchObject({ running: false, stopped: true, healthy: null });
    expect(listing("restarting", "Restarting (1) 2 seconds ago")).toMatchObject({ running: false, stopped: true });
    expect(listing("running", "Up 4 seconds (health: starting)")).toMatchObject({ running: true, stopped: false, healthy: null });
    expect(listing("created", "Created")).toMatchObject({ running: false, stopped: false });
  });
});

describe("updates and supervision", () => {
  it("updates an instance whose release or image differs, never a new one", () => {
    expect(needsUpdate(state, "0.51.0", state.image!)).toBe(false);
    expect(needsUpdate(state, "0.52.0", "ghcr.io/mangue-dev/minddy:v0.52.0")).toBe(true);
    expect(needsUpdate(state, "0.51.0", "ghcr.io/mangue-dev/minddy:v0.51.0@sha256:" + "b".repeat(64))).toBe(true);
    // A clone adopted at 0.50: its first start is an update, with a backup.
    expect(needsUpdate({ release: "0.50.0", image: null }, "0.51.0", state.image!)).toBe(true);
    expect(needsUpdate({ release: null, image: null }, "0.51.0", state.image!)).toBe(false);
  });

  it("waits longer before each automatic restart, up to five minutes", () => {
    expect(restartDelayMs(0)).toBe(5_000);
    expect(restartDelayMs(1)).toBe(15_000);
    expect(restartDelayMs(10)).toBe(300_000);
    expect(MAX_AUTOMATIC_RESTARTS).toBeGreaterThan(0);
  });

  it("rotates logs by generation", () => {
    expect(rotatedLogName("runtime.log", 0)).toBe("runtime.log");
    expect(rotatedLogName("runtime.log", 2)).toBe("runtime.2.log");
  });

  it("removes secrets from a diagnostic and keeps the last lines", () => {
    // Synthetic values, built here so no token-shaped literal sits in the source.
    const part = (value: Record<string, string>) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const jwt = `${part({ alg: "HS256" })}.${part({ role: "service" })}.signature`;
    const opaque = ["sb", "secret", "x".repeat(16)].join("_");
    const text = redactDiagnostic(
      [
        "MINDDY_DATA_ROOT_KEY=0123",
        `SUPABASE_AUTH_SERVICE_ROLE_KEY: ${jwt}`,
        "url postgresql://postgres:hunter2@db:5432/postgres",
        `token ${opaque}`,
        "PORT=3000",
      ].join("\n"),
    );
    for (const secret of ["0123", jwt.slice(0, 12), "hunter2", opaque]) expect(text).not.toContain(secret);
    expect(text).toContain("PORT=3000");
    expect(tailLines("a\nb\nc\n", 2)).toBe("b\nc");
  });
});

describe("keys", () => {
  it("keeps the durable keys and restores only the missing ones", () => {
    const env = "MINDDY_DATA_ROOT_KEY=aa\nCRON_SECRET=cc\nPORT=1\n";
    expect(durableKeys(env)).toEqual({ MINDDY_DATA_ROOT_KEY: "aa", CRON_SECRET: "cc" });
    const { text, restored } = withRestoredKeys("MINDDY_DATA_ROOT_KEY=new\n", { MINDDY_DATA_ROOT_KEY: "old", CRON_SECRET: "cc" });
    expect(restored).toEqual(["CRON_SECRET"]);
    expect(text).toBe("MINDDY_DATA_ROOT_KEY=new\nCRON_SECRET=cc\n");
  });

  it("takes from an archive only the keys its data was encrypted with", () => {
    const current = "MINDDY_PUBLIC_SUPABASE_URL=http://127.0.0.1:54421\nMINDDY_DATA_ROOT_KEY=mine\n";
    const archived = "MINDDY_PUBLIC_SUPABASE_URL=https://minddy.example.com\nMINDDY_DATA_ROOT_KEY=theirs\nAI_KEY_ENCRYPTION_SECRET=ai\n";
    expect(withArchivedDataKeys(current, archived)).toBe(
      "MINDDY_PUBLIC_SUPABASE_URL=http://127.0.0.1:54421\nMINDDY_DATA_ROOT_KEY=theirs\nAI_KEY_ENCRYPTION_SECRET=ai\n",
    );
  });
});

describe("the volumes an uninstall deletes (MIN-1297)", () => {
  it("takes the project's own, never those of a project whose name ends the same", () => {
    expect(
      projectVolumes(["supabase_db_minddy", "supabase_storage_minddy", "supabase_db_other_minddy", "minddy", "supabase_db_minddy_2"], "minddy"),
    ).toEqual(["supabase_db_minddy", "supabase_storage_minddy"]);
  });
});
