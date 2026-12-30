"use client";

import type { ComponentProps } from "react";
import { useIsCodeFenceIncomplete } from "streamdown";
import { ReadOnlyCodeBlock } from "@/components/assistant/shared-code-renderer";
import { INLINE_CODE_CLASS } from "@/components/inline-code";
import { cn } from "@/lib/utils";

type StreamdownCodeProps = ComponentProps<"code"> & {
  node?: unknown;
  "data-block"?: string | boolean;
};

/** Streamdown marks fenced code by cloning its child with `data-block`.
 * Replacing that child lets Agent responses use the Page code-block surface
 * without changing Streamdown's tables, links, incomplete-Markdown handling,
 * or inline code. */
export function PageCodeRenderer({
  children,
  className,
  node: _node,
  "data-block": dataBlock,
  ...props
}: StreamdownCodeProps) {
  const incomplete = useIsCodeFenceIncomplete();
  if (dataBlock !== undefined) {
    const language = className?.match(/(?:^|\s)language-([^\s]+)/)?.[1];
    const code = Array.isArray(children)
      ? children.map((child) => (typeof child === "string" ? child : "")).join("")
      : typeof children === "string"
        ? children
        : "";
    return (
      <ReadOnlyCodeBlock
        code={code}
        language={language}
        className="w-full"
        complete={!incomplete}
      />
    );
  }

  return (
    <code
      className={cn(INLINE_CODE_CLASS, className)}
      {...props}
    >
      {children}
    </code>
  );
}

export const PAGE_CODE_COMPONENTS = { code: PageCodeRenderer };
