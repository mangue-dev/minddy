"use client";

import { useState } from "react";
import Link from "next/link";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import type { McpAgentId } from "@/lib/mcp-agents";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";
import { INK_COPY } from "./landing-layout";

export type McpConnectTool = {
  id: McpAgentId;
  label: string;
  href: string;
  guide: string;
  /** The command, configuration or address to copy, under the first step. */
  artifact: string;
  copy: string;
  steps: { title: string; body?: string }[];
};

/**
 * One assistant at a time: a list that opens in place on phones, and beside
 * its panel on a wide screen, where every panel shares one cell so the band
 * keeps its height. All of them are in the server's HTML.
 */
export function McpConnect({ tools, copied, copyFailed }: { tools: McpConnectTool[]; copied: string; copyFailed: string }) {
  const [open, setOpen] = useState<McpAgentId | null>(tools[0].id);
  return (
    <ul className="max-lg:divide-y max-lg:divide-border max-lg:border-y max-lg:border-border lg:grid lg:grid-cols-[minmax(220px,340px)_minmax(0,1fr)] lg:grid-rows-[repeat(8,auto)_1fr] lg:gap-x-12">
      {tools.map((tool, index) => {
        const active = tool.id === open;
        // Closed everywhere on a phone, a wide screen still shows the first one.
        const shown = active || (open === null && index === 0);
        return (
          <li key={tool.id} className="lg:contents">
            <button
              type="button"
              aria-expanded={active}
              aria-controls={`connect-${tool.id}`}
              onClick={() => setOpen(active && !window.matchMedia("(min-width: 64rem)").matches ? null : tool.id)}
              className={cn(
                "flex w-full cursor-pointer items-center gap-3.5 rounded-xl py-5 text-left text-lg font-medium tracking-[-0.02em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:col-start-1 lg:h-[58px] lg:rounded-[18px] lg:px-5 lg:py-0",
                shown ? "lg:bg-background lg:text-foreground" : "lg:hover:bg-background/40",
              )}
            >
              <McpAgentLogo agent={tool.id} size={22} />
              {tool.label}
              <span aria-hidden className="relative mr-1 ml-auto size-4 text-muted-foreground lg:hidden">
                <span className="absolute top-1/2 h-px w-full bg-current" />
                {!active && <span className="absolute left-1/2 h-full w-px bg-current" />}
              </span>
            </button>
            <div
              id={`connect-${tool.id}`}
              className={cn(
                "pb-8 lg:col-start-2 lg:row-span-full lg:row-start-1 lg:flex lg:flex-col lg:rounded-[28px] lg:bg-background lg:p-11 lg:text-foreground",
                !active && "max-lg:hidden",
                !shown && "lg:invisible",
              )}
            >
              <p className="mb-8 flex items-center gap-3.5 text-[28px] font-medium tracking-[-0.04em] max-lg:hidden">
                <McpAgentLogo agent={tool.id} size={30} />
                {tool.label}
              </p>
              <ol className="flex flex-col gap-6">
                {tool.steps.map((step, position) => (
                  <li key={step.title} className="flex gap-4 lg:gap-5">
                    <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-control text-sm font-medium tabular-nums">{position + 1}</span>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <h3 className="text-base font-medium lg:text-lg lg:leading-6">{step.title}</h3>
                      {step.body && <p className="mt-1 max-w-[36em] text-base leading-normal text-pretty text-muted-foreground">{step.body}</p>}
                      {position === 0 && (
                        <div className="mt-4 rounded-[18px] bg-control p-5 max-lg:-ml-11">
                          <pre tabIndex={0} role="region" aria-label={`${tool.label}: ${step.title}`} className="rounded-md font-mono text-[13px] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring lg:max-h-[128px] lg:overflow-y-auto"><code>{tool.artifact}</code></pre>
                          <CopyButton text={tool.artifact} label={tool.copy} copiedLabel={copied} failedLabel={copyFailed} className={cn(INK_COPY, "mt-5 max-lg:w-full")} />
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
              <Link href={tool.href} className="mt-6 inline-flex min-h-11 items-center self-start rounded-sm text-base font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:mt-auto lg:ml-12">
                {tool.guide}
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
