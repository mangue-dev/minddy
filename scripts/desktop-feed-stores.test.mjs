import assert from "node:assert/strict";
import test from "node:test";

import { contentTypeFor, desktopFeedStores, publishToStores } from "./desktop-feed-stores.mjs";

const R2 = {
  MINDDY_DESKTOP_R2_ENDPOINT: "https://account.r2.cloudflarestorage.com/",
  MINDDY_DESKTOP_R2_ACCESS_KEY_ID: "test-access-key",
  MINDDY_DESKTOP_R2_SECRET_ACCESS_KEY: "test-secret-key",
};

function withFetch(handler, run) {
  const original = globalThis.fetch;
  globalThis.fetch = handler;
  return run().finally(() => {
    globalThis.fetch = original;
  });
}

test("no variable configures no store", () => {
  assert.deepEqual(desktopFeedStores({}), []);
});

test("a half configured R2 store is refused, naming what is missing", () => {
  assert.throws(
    () => desktopFeedStores({ MINDDY_DESKTOP_R2_ENDPOINT: R2.MINDDY_DESKTOP_R2_ENDPOINT }),
    /MINDDY_DESKTOP_R2_ACCESS_KEY_ID, MINDDY_DESKTOP_R2_SECRET_ACCESS_KEY missing/
  );
});

test("an endpoint that already names a bucket or path is refused", () => {
  assert.throws(
    () => desktopFeedStores({ ...R2, MINDDY_DESKTOP_R2_ENDPOINT: "https://account.r2.cloudflarestorage.com/minddy-downloads" }),
    /account's S3 URL/
  );
});

test("both stores configured: Blob first, then R2", () => {
  const stores = desktopFeedStores({ BLOB_READ_WRITE_TOKEN: "blob-token", ...R2 }, { put: async () => ({}) });
  assert.deepEqual(
    stores.map((store) => store.name),
    ["Vercel Blob", "Cloudflare R2 (minddy-downloads)"]
  );
});

test("Blob keeps its contract: stable names under desktop/, overwrite allowed", async () => {
  const calls = [];
  const [store] = desktopFeedStores(
    { BLOB_READ_WRITE_TOKEN: "blob-token" },
    {
      put: async (pathname, body, options) => {
        calls.push({ pathname, options });
        return { url: `https://blob.example/${pathname}` };
      },
    }
  );
  const url = await store.upload("latest-mac.yml", Buffer.from("version: 1.0.0\n"), { cacheControlMaxAge: 60 });
  assert.equal(url, "https://blob.example/desktop/latest-mac.yml");
  assert.deepEqual(calls[0], {
    pathname: "desktop/latest-mac.yml",
    options: {
      access: "public",
      token: "blob-token",
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60,
    },
  });
});

test("R2 receives a signed path-style PUT with the type and cache lifetime", async () => {
  const [store] = desktopFeedStores({ ...R2, MINDDY_DESKTOP_R2_BUCKET: "downloads-test" });
  const requests = [];
  await withFetch(
    async (request) => {
      requests.push(request);
      return new Response(null, { status: 200 });
    },
    () => store.upload("minddy-1.2.3-arm64.dmg", Buffer.from("dmg"), { cacheControlMaxAge: 31_536_000 })
  );
  assert.equal(requests.length, 1);
  const [request] = requests;
  assert.equal(request.method, "PUT");
  assert.equal(request.url, "https://account.r2.cloudflarestorage.com/downloads-test/desktop/minddy-1.2.3-arm64.dmg");
  assert.equal(request.headers.get("content-type"), "application/x-apple-diskimage");
  assert.equal(request.headers.get("cache-control"), "public, max-age=31536000");
  assert.match(request.headers.get("authorization"), /^AWS4-HMAC-SHA256 Credential=test-access-key\/\d{8}\/auto\/s3\/aws4_request/);
  assert.ok(request.headers.get("x-amz-content-sha256"));
});

test("an R2 refusal fails with its status and stops before the manifest", async () => {
  const [store] = desktopFeedStores(R2);
  const sent = [];
  await withFetch(
    async (request) => {
      sent.push(new URL(request.url).pathname);
      return new Response("<Error><Code>AccessDenied</Code></Error>", { status: 403 });
    },
    () =>
      assert.rejects(
        publishToStores([store], ["minddy-1.2.3-arm64.zip", "latest-mac.yml"], {
          read: async () => Buffer.from("x"),
          cacheControlMaxAge: () => 60,
          log: () => {},
        }),
        /R2 refused desktop\/minddy-1\.2\.3-arm64\.zip: HTTP 403 .*AccessDenied/
      )
  );
  assert.deepEqual(sent, ["/minddy-downloads/desktop/minddy-1.2.3-arm64.zip"]);
});

test("every store gets the files in the given order, manifest last in each", async () => {
  const written = [];
  const store = (name) => ({
    name,
    upload: async (file) => {
      written.push(`${name}:${file}`);
      return file;
    },
  });
  await publishToStores([store("a"), store("b")], ["pkg.zip", "latest-mac.yml"], {
    read: async () => Buffer.alloc(0),
    cacheControlMaxAge: () => 60,
    log: () => {},
  });
  assert.deepEqual(written, ["a:pkg.zip", "a:latest-mac.yml", "b:pkg.zip", "b:latest-mac.yml"]);
});

test("content types follow the published file kinds", () => {
  assert.equal(contentTypeFor("latest-linux-arm64.yml"), "text/yaml; charset=utf-8");
  assert.equal(contentTypeFor("minddy-1.2.3-x64.deb"), "application/vnd.debian.binary-package");
  assert.equal(contentTypeFor("minddy-1.2.3-x64.rpm"), "application/x-rpm");
  assert.equal(contentTypeFor("minddy-1.2.3-x64.AppImage.asc"), "application/pgp-signature");
  assert.equal(contentTypeFor("SHA256SUMS-linux-x64"), "text/plain; charset=utf-8");
  assert.equal(contentTypeFor("minddy-1.2.3-x64.AppImage"), "application/octet-stream");
  assert.equal(contentTypeFor("minddy-1.2.3-arm64.zip.blockmap"), "application/octet-stream");
});
