import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ drain: vi.fn(), wakes: vi.fn(), reminders: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/numo/turns", () => ({ drainNumoTurns: h.drain, runHandedOffNumoTurn: vi.fn() }));
vi.mock("@/lib/server/numo/wake", () => ({ drainNumoWakeTurns: h.wakes }));
vi.mock("@/lib/server/numo/watch-clock", () => ({ drainNumoWatchTurns: h.reminders }));
vi.mock("@/lib/server/ai-consent", () => ({ runAsBackgroundAiWork: (run: () => unknown) => run() }));

const { GET } = await import("@/app/api/cron/numo-turns/route");

const request = () => new NextRequest("http://minddy:3000/api/cron/numo-turns", {
  headers: { authorization: "Bearer a-cron-secret" },
});
/** The scheduler's own limit (`JOB_TIMEOUT_MS` in `deploy/self-hosted/scheduler.mjs`). */
const SCHEDULER_LIMIT_MS = 300_000;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("CRON_SECRET", "a-cron-secret");
  h.drain.mockReset().mockResolvedValue({ claimed: 1 });
  h.wakes.mockReset().mockResolvedValue({ ran: 2 });
  h.reminders.mockReset().mockResolvedValue({ ran: 0 });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it("reports what a short pass did", async () => {
  const response = await GET(request());
  expect(response.status).toBe(200);
  await expect(response.json()).resolves.toEqual({ ok: true, claimed: 1, wakes: 2, reminders: 0 });
});

it("answers the scheduler in time while a long turn keeps running (MIN-1391)", async () => {
  let finishTurn!: (value: { claimed: number }) => void;
  const turn = new Promise<{ claimed: number }>((resolve) => { finishTurn = resolve; });
  h.drain.mockReturnValue(turn);

  let response: Response | undefined;
  void GET(request()).then((answer) => { response = answer; });
  await vi.advanceTimersByTimeAsync(SCHEDULER_LIMIT_MS - 30_000);

  expect(response?.status).toBe(202);
  await expect(response!.json()).resolves.toEqual({ ok: true, running: true });
  finishTurn({ claimed: 1 });
  await expect(turn).resolves.toEqual({ claimed: 1 });
});

it("logs a turn that fails after the answer left", async () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  let failTurn!: (error: Error) => void;
  h.drain.mockReturnValue(new Promise((_resolve, reject) => { failTurn = reject; }));
  const answer = GET(request());
  await vi.advanceTimersByTimeAsync(SCHEDULER_LIMIT_MS - 30_000);
  expect((await answer).status).toBe(202);

  failTurn(new TypeError("database gone"));
  await vi.waitFor(() => expect(errors).toHaveBeenCalledWith(
    "[cron/numo-turns] pass that outlasted its answer:", "TypeError"));
});
