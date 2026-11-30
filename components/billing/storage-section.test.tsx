// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { StorageUsage } from "@/lib/storage-usage";

const mocks = vi.hoisted(() => ({
  managed: true,
  storage: null as StorageUsage | null,
  pending: false,
  enabled: [] as boolean[],
}));

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string, values?: Record<string, string>) =>
    values ? `${key}:${Object.values(values).join("/")}` : key,
}));
vi.mock("@/lib/use-billing-query", () => ({
  useBillingSummary: () => ({ status: { managedBilling: mocks.managed } }),
  useStorageUsage: (enabled: boolean) => {
    mocks.enabled.push(enabled);
    return {
      data: mocks.pending ? undefined : { storage: mocks.storage },
      isPending: mocks.pending,
    };
  },
}));

vi.mock("@/components/icon", () => ({ AppIcon: () => null }));
vi.mock("@/components/app-link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

const { StorageSection } = await import("./storage-section");

const GIB = 1024 ** 3;
function usage(attachments: number, data: number): StorageUsage {
  return {
    limitBytes: GIB,
    usedBytes: attachments + data,
    categories: [
      { id: "attachments", bytes: attachments },
      { id: "pages", bytes: 0 },
      { id: "inline", bytes: 0 },
      { id: "numo", bytes: 0 },
      { id: "pullRequests", bytes: 0 },
      { id: "data", bytes: data },
    ],
  };
}

let host: HTMLDivElement;
let root: Root;

async function render(node: React.ReactNode) {
  await act(() => root.render(node));
  return host;
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  mocks.managed = true;
  mocks.storage = null;
  mocks.pending = false;
  mocks.enabled = [];
});

describe("StorageSection", () => {
  it("states the used share of the plan and the size of each category", async () => {
    mocks.storage = usage(GIB / 2, 2 * 1024 ** 2);
    const page = await render(<StorageSection />);
    expect(page.querySelector('[role="img"]')?.getAttribute("aria-label"))
      .toBe("storageUsedOf:514 MB/1 GB");
    expect(page.textContent).toContain("storageUsedOf:514 MB/1 GB");
    const row = [...page.querySelectorAll("li")]
      .find((item) => item.textContent?.includes("storageAttachments"));
    expect(row?.textContent).toContain("512 MB");
    expect(page.querySelector('[role="status"]')).toBeNull();
  });

  it("links to the library, where the counted files are listed", async () => {
    mocks.storage = usage(10, 10);
    const link = (await render(<StorageSection />)).querySelector('a[href="/library"]');
    expect(link?.textContent).toBe("storageOpenLibrary");
  });

  it("says that new files are refused once the storage is full", async () => {
    mocks.storage = usage(GIB, 10);
    const page = await render(<StorageSection />);
    expect(page.querySelector('[role="status"]')?.textContent).toBe("storageFull");
  });

  it("renders nothing on a self-hosted instance, without asking for the figures", async () => {
    mocks.managed = false;
    expect((await render(<StorageSection />)).innerHTML).toBe("");
    expect(mocks.enabled).toEqual([false]);
  });

  it("renders nothing when the figures could not be read", async () => {
    expect((await render(<StorageSection />)).innerHTML).toBe("");
  });
});
