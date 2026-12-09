import { afterEach, describe, expect, it, vi } from "vitest";
import { MAX_SINGLE_REQUEST_UPLOAD_BYTES, UPLOAD_PART_BYTES, parseStagedUploadReference } from
  "@/lib/attachment-upload-limits";
import { needsStagedUpload, stageUpload, StagedUploadRequestError } from "./staged-upload-client";

afterEach(() => vi.unstubAllGlobals());

describe("stageUpload", () => {
  it("keeps files that fit one request on the single request", () => {
    expect(needsStagedUpload(MAX_SINGLE_REQUEST_UPLOAD_BYTES)).toBe(false);
    expect(needsStagedUpload(MAX_SINGLE_REQUEST_UPLOAD_BYTES + 1)).toBe(true);
  });

  it("sends full parts in order and returns a reference the server accepts", async () => {
    const sent: Array<{ index: string; size: number; id: string }> = [];
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => {
      const form = init.body as FormData;
      sent.push({ index: String(form.get("index")), size: (form.get("part") as Blob).size,
        id: String(form.get("upload_id")) });
      return new Response(JSON.stringify({ ok: true }));
    }));
    const size = UPLOAD_PART_BYTES * 2 + 5;
    const progress: number[] = [];
    const reference = await stageUpload(new Blob([new Uint8Array(size)], { type: "video/mp4" }),
      "film.mp4", { onProgress: (ratio) => progress.push(ratio) });

    expect(sent.map((part) => [part.index, part.size])).toEqual([
      ["0", UPLOAD_PART_BYTES], ["1", UPLOAD_PART_BYTES], ["2", 5]]);
    expect(new Set(sent.map((part) => part.id))).toEqual(new Set([reference.upload_id]));
    expect(progress.at(-1)).toBe(1);
    expect(parseStagedUploadReference(JSON.stringify(reference))).toEqual(reference);
  });

  it("stops at the first refused part with the server's status", async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify({ error: "Full" }), { status: 507 }));
    vi.stubGlobal("fetch", fetch);
    const error = await stageUpload(new Blob([new Uint8Array(UPLOAD_PART_BYTES + 1)]), "a.bin")
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(StagedUploadRequestError);
    expect((error as StagedUploadRequestError).status).toBe(507);
    expect((error as Error).message).toBe("Full");
    expect(fetch).toHaveBeenCalledOnce();
  });
});
