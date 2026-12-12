// @vitest-environment jsdom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const runtime = vi.hoisted(() => ({ reachability: undefined as string | undefined }));

vi.mock("next-intl", () => ({
  useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}`,
}));
vi.mock("@hugeicons/react", () => ({ HugeiconsIcon: () => null }));
vi.mock("@/lib/runtime-config-provider", () => ({
  useOptionalRuntimeConfig: () =>
    runtime.reachability === undefined ? null : { publicReachability: runtime.reachability },
}));

import { ShareLinkField } from "./share-choices";

let host: HTMLDivElement;
let root: Root;

async function render() {
  await act(() => root.render(<ShareLinkField url="http://localhost:6463/f/abc" title="Board" />));
}

const text = () => host.textContent ?? "";

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // A device with a share sheet: the button would hand the link to it.
  vi.stubGlobal("navigator", { ...navigator, share: vi.fn() });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
  runtime.reachability = undefined;
});

describe("ShareLinkField reachability (MIN-867)", () => {
  it("says nothing and keeps the share sheet on a public instance", async () => {
    runtime.reachability = "public";
    await render();
    expect(text()).toContain("Common.share");
    expect(text()).not.toContain("Reachability.");
  });

  it("reads an instance without the field as public", async () => {
    await render();
    expect(text()).toContain("Common.share");
    expect(text()).not.toContain("Reachability.");
  });

  it("says the link opens on this computer only, and copies instead of sharing", async () => {
    runtime.reachability = "local";
    await render();
    expect(text()).toContain("Reachability.link_local");
    expect(text()).toContain("PublishPage.copyLink");
    expect(text()).not.toContain("Common.share");
  });

  it("keeps the share sheet on a private network, where other devices can open it", async () => {
    runtime.reachability = "network";
    await render();
    expect(text()).toContain("Reachability.link_network");
    expect(text()).toContain("Common.share");
  });
});
