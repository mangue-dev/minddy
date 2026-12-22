"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { TruncatedText } from "@/components/ui/truncated-text";
import { cn } from "@/lib/utils";

/**
 * The folder a project is linked to on a computer, whose full path shows on
 * hover or focus (MIN-1234). Without a path, from a computer whose desktop app
 * or runner does not report it yet, only a cut name opens.
 */
export function CodeFolderName({ name, path, className }: { name: string; path?: string; className?: string }) {
  if (!path) return <TruncatedText text={name} className={cn("truncate", className)} />;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0}
          className={cn("block min-w-0 truncate rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}>
          {name}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-sm font-mono wrap-anywhere">{path}</TooltipContent>
    </Tooltip>
  );
}
