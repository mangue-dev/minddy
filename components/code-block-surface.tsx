"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { AppIcon } from "@/components/icon";
import { ArrowDown01Icon, ArrowUp01Icon, TextWrapIcon as WrapText } from "@hugeicons/core-free-icons";
import {
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { cn } from "@/lib/utils";
import { oncePerPress } from "@/lib/overlay-dismiss";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CopyStateIcon, CopyStatus } from "@/components/ui/copy-state-icon";
import { useCopyFeedback } from "@/lib/use-copy-feedback";
import { toast } from "sonner";
import type { DiagramBlock } from "@/components/mermaid-diagram";

const COPY_RESET_MS = 2000;
const COLLAPSED_CODE_HEIGHT_PX = 460;

/** The language control shared by editable Page blocks and read-only Agent blocks. */
export function CodeBlockLanguageTrigger({
  label,
  disabled,
  className,
  ...props
}: ComponentProps<typeof Button> & {
  label: string;
  disabled: boolean;
}) {
  const t = useTranslations("Common");
  // The picker renders this as its `asChild` trigger: the ref, click handler
  // and ARIA state it injects must reach the button, or the menu never opens.
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label={t("codeLanguage")}
      {...props}
      disabled={disabled}
      className={cn("code-block-node-language-trigger", className)}
    >
      <span className="truncate">{label}</span>
      <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 shrink-0" />
    </Button>
  );
}

/** Read-only language label for rendered Agent code. It intentionally keeps
 * the selector's footprint and typography without exposing button semantics,
 * a chevron, or any click behavior. */
export function CodeBlockLanguageLabel({ label }: { label: string }) {
  return <span className="code-block-node-language-label">{label}</span>;
}

/**
 * The visual and interactive shell of the Markdown code block used in Pages.
 * Pages place editable TipTap content inside it; Agent responses provide a
 * read-only highlighted `<code>` node. Both therefore share the same language
 * header, wrap/copy controls, overflow measurement, and expand/collapse UI.
 */
export function CodeBlockSurface({
  code,
  languageControl,
  children,
  className,
  diagram = null,
}: {
  code: string;
  languageControl: ReactNode;
  children: ReactNode;
  className?: string;
  /** The drawing of a Mermaid block (`useDiagramBlock`). */
  diagram?: DiagramBlock | null;
}) {
  const t = useTranslations("Common");
  const tAssistant = useTranslations("Assistant");
  const { state: copyState, copied, copy: copyText } = useCopyFeedback(COPY_RESET_MS);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  // A read-only block whose lines scroll sideways must be reachable from the
  // keyboard; an editable block already takes focus through its content.
  const [scrollsInline, setScrollsInline] = useState(false);
  const [wrapped, setWrapped] = useState(true);
  const pre = useRef<HTMLPreElement | null>(null);

  useLayoutEffect(() => {
    const element = pre.current;
    if (!element) return;

    const measure = () => {
      const next = element.scrollHeight > COLLAPSED_CODE_HEIGHT_PX;
      setOverflows(next);
      if (!next) setExpanded(false);
      setScrollsInline(!element.isContentEditable && element.scrollWidth > element.clientWidth);
    };

    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [code, wrapped]);

  const copy = async () => {
    if (!(await copyText(code))) toast.error(t("copyFailed"));
  };

  return (
    <div
      ref={diagram?.anchor}
      className={cn("code-block-node-view", className)}
      data-view={diagram?.diagram ? "diagram" : "code"}
      data-diagram={diagram?.settled ? "settled" : undefined}
      data-expanded={expanded ? "true" : "false"}
      data-overflowing={overflows ? "true" : "false"}
      data-wrapped={wrapped ? "true" : "false"}
    >
      <div className="code-block-node-header" contentEditable={false}>
        {languageControl}
        <div className="code-block-node-actions">
          {diagram?.toggle}
          {!diagram?.diagram && (
            <Tooltip>
              <TooltipTrigger asChild>
                <IconButton
                  size="sm"
                  className="code-block-node-wrap"
                  aria-label={t("codeWrap")}
                  aria-pressed={wrapped}
                  data-active={wrapped ? "true" : "false"}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => setWrapped((current) => !current)}
                >
                  <AppIcon icon={WrapText} className="size-4" />
                </IconButton>
              </TooltipTrigger>
              <TooltipContent>{t("codeWrap")}</TooltipContent>
            </Tooltip>
          )}
          <Tooltip>
            <TooltipTrigger asChild>
              <IconButton
                size="sm"
                className={cn("code-block-node-copy", copied && "text-primary")}
                aria-label={t("copy")}
                data-copied={copied ? "true" : "false"}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => void copy()}
              >
                <CopyStateIcon copied={copied} />
              </IconButton>
            </TooltipTrigger>
            <TooltipContent>{copied ? t("copied") : t("copy")}</TooltipContent>
          </Tooltip>
          <CopyStatus state={copyState} copiedLabel={t("copied")} />
        </div>
      </div>
      {diagram?.diagram}
      {/* Hidden by CSS behind its diagram, never unmounted: in an editor this
          is the node ProseMirror writes the code in. */}
      <pre
        ref={pre}
        {...(scrollsInline ? { tabIndex: 0, role: "region", "aria-label": t("codeRegion") } : {})}
      >
        {children}
      </pre>
      {overflows && (
        <div className="code-block-node-expand" contentEditable={false}>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-expanded={expanded}
            onMouseDown={(event) => event.preventDefault()}
            onClick={oncePerPress(() => setExpanded((current) => !current))}
          >
            {expanded ? (
              <HugeiconsIcon icon={ArrowUp01Icon} className="size-3.5" />
            ) : (
              <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5" />
            )}
            {expanded ? tAssistant("collapse") : tAssistant("expand")}
          </Button>
        </div>
      )}
      {diagram?.notice}
    </div>
  );
}
