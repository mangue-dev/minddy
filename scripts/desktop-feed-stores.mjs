import { put as blobPut } from "@vercel/blob";
import { AwsClient } from "aws4fetch";

/**
 * Where the desktop update feed is published (MIN-654).
 *
 * The feed is a folder of files with stable names under the `desktop/` prefix:
 * the manifests, the packages they cite, their blockmaps and signatures.
 * electron-updater resolves every name against the feed URL built into the
 * app, so any store that serves the folder over HTTPS will do.
 *
 * Two stores while installed apps move over:
 * - Vercel Blob, the original feed (`BLOB_READ_WRITE_TOKEN`). Installed apps
 *   read it until they update to a build that names the new URL.
 * - Cloudflare R2, the new feed behind `downloads.minddy.app`
 *   (`MINDDY_DESKTOP_R2_*`, a token limited to the downloads bucket).
 *
 * A publication writes every file to each configured store, the manifests last
 * in each one, so neither feed ever announces a package it does not hold yet.
 * Once the apps installed before the move have updated, Blob is dropped by
 * removing its token.
 */

export const FEED_PREFIX = "desktop";
export const DEFAULT_R2_BUCKET = "minddy-downloads";

const CONTENT_TYPES = [
  [/\.ya?ml$/, "text/yaml; charset=utf-8"],
  [/\.dmg$/, "application/x-apple-diskimage"],
  [/\.zip$/, "application/zip"],
  [/\.deb$/, "application/vnd.debian.binary-package"],
  [/\.rpm$/, "application/x-rpm"],
  [/\.asc$/, "application/pgp-signature"],
  [/^SHA256SUMS/, "text/plain; charset=utf-8"],
];

/** The type a browser and a package manager expect, from the file name. */
export function contentTypeFor(name) {
  return CONTENT_TYPES.find(([pattern]) => pattern.test(name))?.[1] ?? "application/octet-stream";
}

function blobStore(token, put) {
  return {
    name: "Vercel Blob",
    async upload(name, body, { cacheControlMaxAge }) {
      const { url } = await put(`${FEED_PREFIX}/${name}`, body, {
        access: "public",
        token,
        addRandomSuffix: false,
        allowOverwrite: true,
        cacheControlMaxAge,
      });
      return url;
    },
  };
}

function r2Store({ endpoint, bucket, accessKeyId, secretAccessKey }) {
  const client = new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region: "auto" });
  const base = `${endpoint}/${bucket}`;
  return {
    name: `Cloudflare R2 (${bucket})`,
    async upload(name, body, { cacheControlMaxAge }) {
      const key = `${FEED_PREFIX}/${name}`;
      const response = await client.fetch(`${base}/${key.split("/").map(encodeURIComponent).join("/")}`, {
        method: "PUT",
        body,
        headers: {
          "Content-Type": contentTypeFor(name),
          "Cache-Control": `public, max-age=${cacheControlMaxAge}`,
        },
      });
      if (!response.ok) {
        const detail = (await response.text().catch(() => "")).slice(0, 300);
        throw new Error(`R2 refused ${key}: HTTP ${response.status} ${detail}`.trim());
      }
      return `r2://${bucket}/${key}`;
    },
  };
}

/**
 * The stores configured in `env`. Throws on a half-configured R2 store: a
 * missing secret must not silently drop the new feed from a publication.
 */
export function desktopFeedStores(env = process.env, { put = blobPut } = {}) {
  const stores = [];

  const token = env.BLOB_READ_WRITE_TOKEN?.trim();
  if (token) stores.push(blobStore(token, put));

  const r2 = {
    endpoint: env.MINDDY_DESKTOP_R2_ENDPOINT?.trim().replace(/\/+$/, ""),
    accessKeyId: env.MINDDY_DESKTOP_R2_ACCESS_KEY_ID?.trim(),
    secretAccessKey: env.MINDDY_DESKTOP_R2_SECRET_ACCESS_KEY?.trim(),
  };
  const present = Object.entries(r2).filter(([, value]) => value);
  if (present.length > 0 && present.length < 3) {
    const missing = Object.entries({
      MINDDY_DESKTOP_R2_ENDPOINT: r2.endpoint,
      MINDDY_DESKTOP_R2_ACCESS_KEY_ID: r2.accessKeyId,
      MINDDY_DESKTOP_R2_SECRET_ACCESS_KEY: r2.secretAccessKey,
    })
      .filter(([, value]) => !value)
      .map(([key]) => key);
    throw new Error(`the R2 feed store is half configured: ${missing.join(", ")} missing.`);
  }
  if (present.length === 3) {
    if (!/^https:\/\/[^/]+$/.test(r2.endpoint)) {
      throw new Error("MINDDY_DESKTOP_R2_ENDPOINT must be the account's S3 URL, https://<account>.r2.cloudflarestorage.com.");
    }
    const bucket = env.MINDDY_DESKTOP_R2_BUCKET?.trim() || DEFAULT_R2_BUCKET;
    stores.push(r2Store({ ...r2, bucket }));
  }

  return stores;
}

/**
 * Writes `files`, in their order, to every store, one store after the other.
 * The caller puts the manifests last. A failure stops the publication before
 * the next store, so a store never announces what the previous one refused.
 */
export async function publishToStores(stores, files, { read, cacheControlMaxAge, log }) {
  for (const store of stores) {
    for (const name of files) {
      const location = await store.upload(name, await read(name), {
        cacheControlMaxAge: cacheControlMaxAge(name),
      });
      log(`${name} → ${location}`);
    }
  }
}
