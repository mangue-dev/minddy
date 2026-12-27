// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Conversation, ConversationContent, sentMessageTop } from "./conversation";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));

const VIEW = 500;
type Block = {
  id: string;
  from: "user" | "assistant";
  height: number;
  /** Where a message that joined the running turn starts inside its work. */
  joinedAt?: number;
};

/** jsdom lays nothing out: each block stacks under the one before, by its declared height. */
function layOut() {
  const boxOf = (element: Element) => {
    const content = document.querySelector("[data-content]")!;
    const scroller = content.parentElement!;
    let top = -scroller.scrollTop;
    if (element === content || element === scroller) return { top: element === content ? top : 0, bottom: 0 };
    for (const child of content.children) {
      const height = Number((child as HTMLElement).dataset.height);
      if (child === element) return { top, bottom: top + height };
      if (child.contains(element)) {
        const joined = top + Number((element as HTMLElement).dataset.joinedAt);
        return { top: joined, bottom: joined + 60 };
      }
      top += height;
    }
    return { top: 0, bottom: 0 };
  };
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return boxOf(this) as DOMRect;
  });
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(VIEW);
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
    const content = this.querySelector("[data-content]") as HTMLElement | null;
    if (!content) return 0;
    const blocks = [...content.children].reduce((sum, child) => sum + Number((child as HTMLElement).dataset.height), 0);
    const reserved = /calc\((\d+)px \+ 100%\)/.exec(content.style.minHeight);
    return Math.max(blocks, reserved ? Number(reserved[1]) + VIEW : 0);
  });
}

function thread(blocks: Block[], { conversationId = "c1" as string | null, replyCount = 0, busy = false } = {}) {
  return (
    <Conversation
      conversationId={conversationId}
      sentCount={blocks.filter((block) => block.from === "user" || block.joinedAt !== undefined).length}
      replyCount={replyCount}
      aria-busy={busy}
    >
      <ConversationContent data-content="">
        {blocks.map((block) => (
          <div key={block.id} data-from={block.from} data-height={block.height}>
            {block.joinedAt === undefined ? null : <div data-from="user" data-joined-at={block.joinedAt} />}
          </div>
        ))}
      </ConversationContent>
    </Conversation>
  );
}

let root: Root;
function render(node: ReactNode) {
  root = createRoot(document.body.appendChild(document.createElement("div")));
  const rerender = (next: ReactNode) => act(() => root.render(next));
  rerender(node);
  return { rerender };
}

const question = (id: string, height = 60): Block => ({ id, from: "user", height });
const answer = (id: string, height: number): Block => ({ id, from: "assistant", height });
const scroller = () => document.querySelector("[data-content]")!.parentElement!;
const past = [question("q1"), answer("a1", 1000)];

let resized: (() => void)[] = [];
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  resized = [];
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback: () => void) { resized.push(callback); }
    observe() {}
    disconnect() {}
  });
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  layOut();
});
afterEach(() => {
  act(() => root?.unmount());
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("sentMessageTop", () => {
  it("leaves a peek of what precedes the message", () => {
    expect(sentMessageTop({ top: 1000, bottom: 1060 }, VIEW, false)).toBe(972);
  });

  it("shows the end of a message too long to leave room for its answer", () => {
    expect(sentMessageTop({ top: 1000, bottom: 2000 }, VIEW, false)).toBe(1750);
  });

  it("leaves a first message where it is, unless it is long", () => {
    expect(sentMessageTop({ top: 150, bottom: 210 }, VIEW, true)).toBe(0);
    expect(sentMessageTop({ top: 0, bottom: 900 }, VIEW, true)).toBe(650);
  });
});

describe("Conversation", () => {
  it("opens on the end of the conversation", () => {
    render(thread(past));
    expect(scroller().scrollTop).toBe(1060);
  });

  it("opens a running conversation of one message on its end, not on that message", () => {
    render(thread(past, { busy: true }));
    expect(scroller().scrollTop).toBe(1060);
  });

  it("opens on the end of messages read after the conversation", () => {
    const { rerender } = render(thread([]));
    rerender(thread(past));
    expect(scroller().scrollTop).toBe(1060);
  });

  it("stays on the end while an opened thread finishes laying out, then lets it grow", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const { rerender } = render(thread(past));
    rerender(thread([question("q1"), answer("a1", 1400)]));
    act(() => resized.forEach((notify) => notify()));
    expect(scroller().scrollTop).toBe(1460);
    vi.setSystemTime(Date.now() + 5000);
    rerender(thread([question("q1"), answer("a1", 2000)]));
    act(() => resized.forEach((notify) => notify()));
    expect(scroller().scrollTop).toBe(1460);
    vi.useRealTimers();
  });

  it("lets go of the end as soon as the reader scrolls an opened thread", () => {
    const { rerender } = render(thread(past));
    scroller().scrollTop = 200;
    act(() => { scroller().dispatchEvent(new Event("scroll", { bubbles: true })); });
    rerender(thread([question("q1"), answer("a1", 1400)]));
    act(() => resized.forEach((notify) => notify()));
    expect(scroller().scrollTop).toBe(200);
  });

  it("brings the message sent near the top, and stays there while the answer is written", () => {
    const { rerender } = render(thread(past));
    rerender(thread([...past, question("q2")], { busy: true }));
    expect(scroller().scrollTop).toBe(1032);
    rerender(thread([...past, question("q2"), answer("a2", 300)], { busy: true }));
    rerender(thread([...past, question("q2"), answer("a2", 2000)]));
    act(() => resized.forEach((notify) => notify()));
    expect(scroller().scrollTop).toBe(1032);
  });

  it("keeps the message in place when the work above it folds", () => {
    const { rerender } = render(thread(past));
    rerender(thread([...past, question("q2")], { busy: true }));
    rerender(thread([question("q1"), answer("a1", 200), question("q2")], { busy: true }));
    act(() => resized.forEach((notify) => notify()));
    expect(scroller().scrollTop).toBe(232);
  });

  it("follows a message that joined the running turn, then returns to its question once the work folds", () => {
    const { rerender } = render(thread([...past, question("q2"), answer("w2", 2000)], { busy: true }));
    rerender(thread([...past, question("q2"), { ...answer("w2", 2060), joinedAt: 2000 }], { busy: true }));
    expect(scroller().scrollTop).toBe(3092);
    rerender(thread([...past, question("q2"), { ...answer("w2", 40), joinedAt: 2000 }]));
    act(() => resized.forEach((notify) => notify()));
    expect(scroller().scrollTop).toBe(1032);
  });

  it("does not take the reader back to the message once they have scrolled", () => {
    const { rerender } = render(thread(past));
    rerender(thread([...past, question("q2")], { busy: true }));
    scroller().scrollTop = 300;
    act(() => { scroller().dispatchEvent(new Event("scroll", { bubbles: true })); });
    act(() => resized.forEach((notify) => notify()));
    expect(scroller().scrollTop).toBe(300);
  });

  it("does not move when a new conversation gets its id", () => {
    const { rerender } = render(thread([question("q1")], { conversationId: null, busy: true }));
    rerender(thread([question("q1"), answer("a1", 2000)], { busy: true }));
    expect(scroller().scrollTop).toBe(0);
  });

  it("goes to the end after an answer to a question, which has no bubble", () => {
    const { rerender } = render(thread(past));
    scroller().scrollTop = 0;
    rerender(thread(past, { replyCount: 1, busy: true }));
    expect(scroller().scrollTop).toBe(1060);
  });

  it("opens another conversation on its end, with no space left from the last one", () => {
    const { rerender } = render(thread(past));
    rerender(thread([...past, question("q2")], { busy: true }));
    rerender(thread([question("q3"), answer("a3", 700)], { conversationId: "c2" }));
    expect(scroller().scrollTop).toBe(760);
  });
});

describe("a wheel gesture around the thread", () => {
  /** The thread above its composer, as every host lays them out. */
  const column = (
    <div data-column="">
      {thread(past)}
      <div data-dock="">
        <div data-draft="" style={{ overflowY: "auto" }}><p data-line="" /></div>
      </div>
    </div>
  );
  const wheel = (selector: string, init: WheelEventInit) => {
    act(() => {
      document.querySelector(selector)!.dispatchEvent(new WheelEvent("wheel", { bubbles: true, ...init }));
    });
    return scroller().scrollTop;
  };
  beforeEach(() => {
    render(column);
    scroller().scrollTop = 400;
  });

  it("scrolls the thread from beside the composer and from the composer", () => {
    expect(wheel("[data-column]", { deltaY: -120 })).toBe(280);
    expect(wheel("[data-line]", { deltaY: 50 })).toBe(330);
    expect(wheel("[data-dock]", { deltaY: 2, deltaMode: WheelEvent.DOM_DELTA_LINE })).toBe(362);
  });

  it("leaves a gesture over the thread to the browser", () => {
    expect(wheel("[data-height]", { deltaY: 120 })).toBe(400);
  });

  it("leaves a draft longer than its field its own scrolling", () => {
    vi.spyOn(document.querySelector("[data-draft]")!, "scrollHeight", "get").mockReturnValue(VIEW + 200);
    expect(wheel("[data-line]", { deltaY: 120 })).toBe(400);
  });

  it("ignores zooming and horizontal gestures", () => {
    expect(wheel("[data-dock]", { deltaY: 120, ctrlKey: true })).toBe(400);
    expect(wheel("[data-dock]", { deltaX: 120, deltaY: 10 })).toBe(400);
  });

  it("stops the thread from returning to the message sent", () => {
    act(() => root.render(<div data-column="">{thread([...past, question("q2")], { busy: true })}</div>));
    expect(scroller().scrollTop).toBe(1032);
    // Within the slack under which the thread would count as still on the message.
    expect(wheel("[data-column]", { deltaY: -10 })).toBe(1022);
    act(() => resized.forEach((notify) => notify()));
    expect(scroller().scrollTop).toBe(1022);
  });
});
