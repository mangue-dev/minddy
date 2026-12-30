"use client";

import { cn } from "@/lib/utils";
import { code } from "@streamdown/code";
import type { ComponentProps, HTMLAttributes } from "react";
import { memo } from "react";
import { Streamdown } from "streamdown";
import { MARKDOWN_LINK_COMPONENTS } from "@/components/markdown-link";
import { splitKeepingMath, STREAMDOWN_MATH } from "@/components/ai-elements/message-math";
import { MATH_COMPONENTS } from "@/components/markdown-math";
import { SafeMarkdownImg } from "@/components/safe-markdown-image";
import { endsInsideCodeFence } from "@/lib/markdown-code";

// Numo answers and public board posts can carry an image whose address sends
// data to a third party on display: only minddy's own images load (MIN-1106).
const RESPONSE_COMPONENTS = { ...MARKDOWN_LINK_COMPONENTS, ...MATH_COMPONENTS, img: SafeMarkdownImg };

export type MessageProps = HTMLAttributes<HTMLDivElement> & {
  from: "user" | "assistant" | "system" | "tool";
};

export const Message = ({ className, from, ...props }: MessageProps) => (
  <div
    // `Conversation` finds the message just sent by it.
    data-from={from}
    className={cn(
      "group flex w-full max-w-[95%] flex-col gap-2",
      from === "user" ? "is-user ml-auto justify-end" : "is-assistant",
      className
    )}
    {...props}
  />
);

export type MessageContentProps = HTMLAttributes<HTMLDivElement>;

export const MessageContent = ({
  children,
  className,
  ...props
}: MessageContentProps) => (
  <div
    className={cn(
      "is-user:dark flex w-fit min-w-0 max-w-full flex-col gap-2 overflow-hidden text-sm",
      "group-[.is-user]:ml-auto group-[.is-user]:rounded-lg group-[.is-user]:bg-[color-mix(in_oklab,var(--primary)_14%,var(--background))] group-[.is-user]:px-4 group-[.is-user]:py-3 group-[.is-user]:text-foreground",
      "group-[.is-assistant]:text-foreground",
      className
    )}
    {...props}
  >
    {children}
  </div>
);

export type MessageResponseProps = ComponentProps<typeof Streamdown>;

const streamdownPlugins = { code, math: STREAMDOWN_MATH };

export const MessageResponse = memo(
  ({ className, components, ...props }: MessageResponseProps) => (
    <Streamdown
      // Streamdown reports a block as unfinished only while the text is said to
      // be animating. An open fence is what says so here: the text of an answer
      // is not told apart from a finished one that stops mid-block.
      isAnimating={typeof props.children === "string" && endsInsideCodeFence(props.children)}
      className={cn(
        "streamdown-compact size-full [&>*:first-child]:mt-0 [&>*:last-child]:mb-0",
        className
      )}
      plugins={streamdownPlugins}
      parseMarkdownIntoBlocksFn={splitKeepingMath}
      components={
        components
          ? { ...RESPONSE_COMPONENTS, ...components }
          : RESPONSE_COMPONENTS
      }
      {...props}
    />
  ),
  (prevProps, nextProps) =>
    prevProps.children === nextProps.children &&
    nextProps.isAnimating === prevProps.isAnimating
);

MessageResponse.displayName = "MessageResponse";
