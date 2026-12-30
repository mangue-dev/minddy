"use client";

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { useTranslations } from "next-intl";
import { CodeSimpleIcon, FlowSquareIcon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icon";
import { IconButton } from "@/components/ui/icon-button";
import { useResolvedTheme } from "@/components/theme-provider";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { isMermaidLanguage, mermaidLoaded, renderMermaid, type DiagramResult } from "@/lib/mermaid-render";

/** How long typing pauses before a diagram is drawn again. */
const TYPING_PAUSE_MS = 500;
/** A diagram is prepared a little before it scrolls into view. */
const NEAR_VIEWPORT = "200px";

/** Draws every diagram at once, on screen or not: what a print needs. */
export const EagerDiagrams = createContext(false);

/** The drawing, scrolling sideways inside its block when it is wider. */
function MermaidDiagram({ svg }: { svg: SVGSVGElement }) {
  const t = useTranslations("Common");
  const box = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    // `accTitle` in the source names the drawing; otherwise minddy does.
    if (!svg.hasAttribute("aria-labelledby")) svg.setAttribute("aria-label", t("diagramAlt"));
    element.replaceChildren(svg);
    const measure = () => setScrolls(element.scrollWidth > element.clientWidth);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [svg, t]);

  return (
    <div
      ref={box}
      className="code-block-diagram"
      contentEditable={false}
      // Reachable from the keyboard only when there is something to scroll.
      {...(scrolls ? { tabIndex: 0, role: "region", "aria-label": t("diagram") } : {})}
    />
  );
}

export interface DiagramBlock {
  /** Watched to draw the diagram when the block nears the screen. */
  anchor: RefObject<HTMLDivElement | null>;
  /** The drawing, or null while the block shows its code. */
  diagram: ReactNode;
  /** The button that switches between the two. */
  toggle: ReactNode;
  /** Why the code is shown instead of the diagram. */
  notice: ReactNode;
  /** The current code was drawn or refused: nothing more to wait for. */
  settled: boolean;
}

/**
 * The diagram side of a code block, for the editor and the read-only views
 * alike. Null for any language but Mermaid.
 *
 * The code stays on screen until its drawing is ready, and comes back when the
 * code is invalid, so a block never goes blank.
 */
export function useDiagramBlock({
  code,
  language,
  complete = true,
  editing = false,
  onShowDiagram,
}: {
  code: string;
  language: string | null | undefined;
  /** False while the block is still being written by a model. */
  complete?: boolean;
  /** The cursor is in the block: its code stays shown. */
  editing?: boolean;
  onShowDiagram?: () => void;
}): DiagramBlock | null {
  const t = useTranslations("Common");
  const eager = useContext(EagerDiagrams);
  const theme = useResolvedTheme();
  const anchor = useRef<HTMLDivElement>(null);
  const mermaid = isMermaidLanguage(language);
  const drawable = mermaid && complete && code.trim() !== "";
  const [view, setView] = useState<"diagram" | "code">("diagram");
  const [near, setNear] = useState(false);
  const [drawn, setDrawn] = useState<{ code: string; result: DiagramResult } | null>(null);
  const draw = drawable && (near || eager);
  // Someone is typing: not the first drawing, nor a change of theme.
  const waitForPause = editing || (drawn !== null && drawn.code !== code);

  useEffect(() => {
    if (editing) setView("code");
  }, [editing]);

  useEffect(() => {
    if (!drawable || near || eager) return;
    const element = anchor.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    let live = true;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setNear(true);
    }, { rootMargin: NEAR_VIEWPORT });
    observer.observe(element);
    // Once a diagram loaded the library, the page's others cost nothing more
    // to draw, and a print then finds them ready.
    void mermaidLoaded.then(() => {
      if (live) setNear(true);
    });
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [drawable, near, eager]);

  // Read when the code changes, not a reason to draw again by itself.
  const pause = useRef(waitForPause);
  useLayoutEffect(() => {
    pause.current = waitForPause;
  });
  useEffect(() => {
    if (!draw) return;
    let live = true;
    const timer = setTimeout(() => {
      void renderMermaid(code, theme).then((result) => {
        if (live) setDrawn({ code, result });
      });
    }, pause.current ? TYPING_PAUSE_MS : 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [draw, code, theme]);

  if (!mermaid) return null;

  const result = drawable ? drawn?.result : undefined;
  const settled = drawable && drawn?.code === code;
  const svg = result?.status === "ready" ? result.svg : null;
  const shown = view === "diagram" && svg !== null;
  const label = shown ? t("diagramShowCode") : t("diagramShow");

  return {
    anchor,
    settled,
    diagram: shown ? <MermaidDiagram svg={svg} /> : null,
    toggle: drawable ? (
      <Tooltip>
        <TooltipTrigger asChild>
          <IconButton
            size="sm"
            aria-label={label}
            disabled={!svg}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              if (!shown) onShowDiagram?.();
              setView(shown ? "code" : "diagram");
            }}
          >
            <AppIcon icon={shown ? CodeSimpleIcon : FlowSquareIcon} className="size-4" />
          </IconButton>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    ) : null,
    notice: settled && result && result.status !== "ready" ? (
      <p className="code-block-diagram-notice" role="status" contentEditable={false}>
        {result.status === "invalid"
          ? t("diagramInvalid", { line: result.line })
          : t("diagramUnavailable")}
      </p>
    ) : null,
  };
}

/**
 * Resolves once `count` diagrams under `root` are drawn or refused, or after
 * `timeout`: a print must not leave before them, nor wait forever.
 */
export function diagramsSettled(root: HTMLElement, count: number, timeout = 10_000): Promise<void> {
  const done = () => root.querySelectorAll('[data-diagram="settled"]').length >= count;
  if (done()) return Promise.resolve();
  return new Promise((resolve) => {
    const finish = () => {
      observer.disconnect();
      clearTimeout(timer);
      resolve();
    };
    const observer = new MutationObserver(() => {
      if (done()) finish();
    });
    const timer = setTimeout(finish, timeout);
    observer.observe(root, { subtree: true, childList: true, attributeFilter: ["data-diagram"] });
  });
}
