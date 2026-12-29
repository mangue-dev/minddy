import { QueryClient } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";
import { warmQueries } from "./warm-queries";

const flush = () => new Promise((resolve) => setTimeout(resolve));

function setup(count: number) {
  const pending: (() => void)[] = [];
  const reads = Array.from({ length: count }, (_, index) => ({
    queryKey: ["read", index],
    queryFn: vi.fn(() => new Promise<unknown>((resolve) => pending.push(() => resolve(index)))),
  }));
  const started = () => reads.filter((read) => read.queryFn.mock.calls.length > 0).length;
  return { client: new QueryClient(), reads, pending, started };
}

it("runs a few reads at a time, in order, until all are cached", async () => {
  const { client, reads, pending, started } = setup(6);
  warmQueries(client, reads);
  await flush();
  expect(started()).toBe(4);
  pending[0]();
  await flush();
  expect(started()).toBe(5);
  while (started() < 6 || pending.length) { pending.shift()?.(); await flush(); }
  expect(reads.map((read) => client.getQueryData(read.queryKey))).toEqual([0, 1, 2, 3, 4, 5]);
});

it("starts nothing more once stopped", async () => {
  const { client, reads, pending, started } = setup(6);
  const stop = warmQueries(client, reads);
  await flush();
  stop();
  for (const finish of pending) finish();
  await flush();
  expect(started()).toBe(4);
});

it("goes on after a failed read", async () => {
  const client = new QueryClient();
  const next = vi.fn(async () => "ok");
  const fail = async () => { throw new Error("offline"); };
  warmQueries(client, [
    ...[0, 1, 2, 3].map((index) => ({ queryKey: ["bad", index], queryFn: fail })),
    { queryKey: ["next"], queryFn: next },
  ]);
  await flush();
  expect(next).toHaveBeenCalledTimes(1);
});
