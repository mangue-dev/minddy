// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PageTaskSurface } from "./page-task-surface";
import { useTaskSurface, type TaskSurface } from "@/components/scratchpad/task-surface";

const openIntent = vi.fn();
const toastError = vi.fn();
const launcher = vi.hoisted(() => ({
  canCode: true,
  projectId: undefined as string | null | undefined,
  leave: null as null | (() => void | Promise<boolean>),
  agent: () => {},
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("sonner", () => ({ toast: { error: (message: string) => toastError(message) } }));
vi.mock("@/lib/assistant-panel-context", () => ({ useAssistantPanelActions: () => ({ openIntent }) }));
vi.mock("@/components/agent/use-code-agent-launcher", () => ({
  useCanCodeIn: () => launcher.canCode,
  useCodeAgentLauncher: (projectId: string | null, leave: () => void | Promise<boolean>) => {
    launcher.projectId = projectId;
    launcher.leave = leave;
    return projectId ? launcher.agent : null;
  },
}));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let root: Root | undefined;
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = undefined;
  document.body.innerHTML = "";
  openIntent.mockReset();
  toastError.mockReset();
  launcher.canCode = true;
  launcher.projectId = undefined;
  launcher.leave = null;
});

async function mount(flush: () => Promise<boolean>) {
  let surface: TaskSurface | null = null;
  function Probe() {
    surface = useTaskSurface();
    return null;
  }
  root = createRoot(document.body.appendChild(document.createElement("div")));
  await act(async () => root!.render(createElement(PageTaskSurface,
    { projectId: "project", pageId: "page", pageTitle: "Roadmap", flush, children: createElement(Probe) })));
  return {
    surface: () => surface!,
    async promote() {
      await act(async () => {
        surface!.promote("Ship it");
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
    },
  };
}

describe("page task actions wait for a successful save (MIN-705)", () => {
  it("does not open Numo on the persisted page while the save failed", async () => {
    const flush = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const h = await mount(flush);

    await h.promote();
    expect(openIntent).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith("saveFailed");

    // Once the retry saves, the same gesture opens the action exactly once.
    await h.promote();
    expect(flush).toHaveBeenCalledTimes(2);
    expect(openIntent).toHaveBeenCalledTimes(1);
    expect(openIntent).toHaveBeenCalledWith(expect.objectContaining({
      action: "promote",
      pageContext: { projectId: "project", pageId: "page", pageTitle: "Roadmap" },
    }));
  });
});

describe("the page's code agent", () => {
  it("runs in the page's project, once what is pending is saved", async () => {
    const flush = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const h = await mount(flush);
    expect(launcher.projectId).toBe("project");
    expect(h.surface().agent).toBe(launcher.agent);

    // A failed save stops the launch and says so; the next one lets it go.
    await expect(launcher.leave!()).resolves.toBe(false);
    expect(toastError).toHaveBeenCalledWith("saveFailed");
    await expect(launcher.leave!()).resolves.toBe(true);
    expect(toastError).toHaveBeenCalledOnce();
  });

  it("is not offered where the person cannot code in the project", async () => {
    launcher.canCode = false;
    const h = await mount(vi.fn().mockResolvedValue(true));
    expect(launcher.projectId).toBeNull();
    expect(h.surface().agent).toBeNull();
  });
});
