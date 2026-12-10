import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { readBoundedBytes } = await import("./bounded-response");

// MIN-1106: forge images were read whole before their size was checked.
describe("readBoundedBytes", () => {
  it("reads a body under the cap", async () => {
    const bytes = await readBoundedBytes(new Response(new Uint8Array([1, 2, 3])), 3);
    expect(bytes && [...new Uint8Array(bytes)]).toEqual([1, 2, 3]);
  });

  it("stops before reading a body that declares more than the cap", async () => {
    const response = new Response("x".repeat(10), { headers: { "content-length": "10" } });
    expect(await readBoundedBytes(response, 4)).toBeNull();
  });

  it("stops while reading a body that does not declare its length", async () => {
    let pulled = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1;
        controller.enqueue(new Uint8Array(4));
        if (pulled > 100) controller.close();
      },
    });
    expect(await readBoundedBytes(new Response(stream), 10)).toBeNull();
    expect(pulled).toBeLessThan(10);
  });
});
