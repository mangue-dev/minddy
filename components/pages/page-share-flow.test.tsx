// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PageShareFlow } from "./page-share-flow";

const fetchShare = vi.fn();
vi.mock("@/lib/pages-api", () => ({ fetchPageShareApi: (...args: unknown[]) => fetchShare(...args) }));
vi.mock("@/components/pages/page-publish-dialog", () => ({
  PagePublishDialog: () => "dialog",
  pageShareKey: (pageId: string) => ["page-share", pageId],
}));
vi.mock("@/components/pages/page-share-wizard", () => ({ PageShareWizard: () => "wizard" }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLElement | null = null;

async function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  const tree = () => createElement(QueryClientProvider, { client }, createElement(PageShareFlow, {
    projectId: "project", pageId: "page", title: "Notes", descendantCount: 0, open: true, onOpenChange: () => {},
  }));
  await act(async () => root!.render(tree()));
  // The link's state resolves, then the surface is chosen.
  for (let turn = 0; turn < 20 && container.textContent === ""; turn += 1) {
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 5)); });
  }
  return { client, rerender: () => act(async () => root!.render(tree())) };
}

afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  container?.remove();
  root = null;
  fetchShare.mockReset();
});

describe("what Share… opens", () => {
  it("is the wizard for a page without a link, and stays it once the link exists", async () => {
    fetchShare.mockResolvedValue({ share: null, guests: [] });
    const { client, rerender } = await mount();
    expect(container?.textContent).toBe("wizard");

    // The wizard just created the link: its last step must not be replaced.
    await act(async () => { client.setQueryData(["page-share", "page"], { share: { token: "t" }, guests: [] }); });
    await rerender();
    expect(container?.textContent).toBe("wizard");
  });

  it("is the dialog for a page that already has a link", async () => {
    fetchShare.mockResolvedValue({ share: { token: "t" }, guests: [] });
    await mount();
    expect(container?.textContent).toBe("dialog");
  });
});
