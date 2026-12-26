"use client";

import type { ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Note01Icon } from "@hugeicons/core-free-icons";
import { useTranslations } from "next-intl";
import { PriorityIndicator, StatusIndicator } from "@/components/issue-indicators";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { NumoFace } from "@/components/numo-face";
import { UserAvatar } from "@/components/user-avatar";
import { demoPortraitSource } from "@/lib/avatar-source";
import type { IssueStatus } from "@/lib/issue-constants";
import { cn } from "@/lib/utils";

/*
 * The pictures of a new account's Home (MIN-1354): still pieces of the app,
 * drawn with its own marks around one small example project, in the reader's
 * language. Decoration: their parents hide them from assistive technologies.
 */

type Person = Parameters<typeof demoPortraitSource>[0];

function Portrait({ who, className }: { who: Person; className: string }) {
  return <UserAvatar seed={demoPortraitSource(who)} alt="" className={cn("shrink-0", className)} />;
}

function Reference({ children }: { children: ReactNode }) {
  return <span className="text-3xs text-muted-foreground tabular-nums">{children}</span>;
}

function BoardCard({ reference, title, status, who }: { reference: string; title: string; status: IssueStatus; who?: Person }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-md bg-background px-3 pt-2.5 pb-3">
      <span className="flex h-4.5 items-center gap-1.5">
        <StatusIndicator status={status} className="size-3.5" />
        <Reference>{reference}</Reference>
        {who && <Portrait who={who} className="ml-auto size-4.5" />}
      </span>
      <span className="text-md leading-[1.35] font-medium">{title}</span>
    </div>
  );
}

function BoardColumn({ status, children }: { status: IssueStatus; children: ReactNode }) {
  const tStatus = useTranslations("Status");
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <span className="flex items-center gap-1.5 px-1 text-xs font-medium">
        <StatusIndicator status={status} className="size-3.5" />
        {tStatus(status)}
      </span>
      {children}
    </div>
  );
}

/** What a project looks like: a corner of its board, cut by the block. */
export function BoardArt() {
  const t = useTranslations("Home.art");
  return (
    <div className="flex items-start gap-2.5">
      <BoardColumn status="todo">
        <BoardCard reference="AUR-5" title={t("issueBulk")} status="todo" />
        <BoardCard reference="AUR-7" title={t("issueExport")} status="todo" who="tom" />
        <BoardCard reference="AUR-17" title={t("issueInline")} status="todo" />
      </BoardColumn>
      <BoardColumn status="in_progress">
        <BoardCard reference="AUR-3" title={t("issueChecklist")} status="in_progress" who="alice" />
        <BoardCard reference="AUR-4" title={t("issueCache")} status="in_progress" who="noah" />
      </BoardColumn>
    </div>
  );
}

function Property({ children }: { children: ReactNode }) {
  return <span className="inline-flex h-6.5 items-center gap-1.5 rounded-full bg-control pr-2.5 pl-2 text-xs">{children}</span>;
}

/** An issue being written, with the properties Smart Fill sets. */
export function IssueArt() {
  const t = useTranslations("Home.art");
  const tStatus = useTranslations("Status");
  const tPriority = useTranslations("Priority");
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-background px-5 pt-4.5 pb-5">
      <span className="text-xs text-muted-foreground">{t("newIssue")}</span>
      <span className="text-[0.9375rem] font-semibold">{t("issueContact")}</span>
      <span className="text-md leading-[1.45] text-muted-foreground">{t("issueContactBody")}</span>
      <span className="flex flex-wrap gap-1.5 pt-1.5">
        <Property><StatusIndicator status="todo" className="size-3.5" />{tStatus("todo")}</Property>
        <Property><PriorityIndicator priority="high" className="size-3.5" />{tPriority("high")}</Property>
        <Property><Portrait who="alice" className="size-4" />Alice</Property>
      </span>
    </div>
  );
}

export function PageArt() {
  const t = useTranslations("Home.art");
  return (
    <div className="flex flex-col gap-2.5">
      <span className="flex items-center gap-1.5 text-xs font-semibold">
        <HugeiconsIcon icon={Note01Icon} className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="truncate">{t("pageTitle")}</span>
      </span>
      {["w-full", "w-[86%]", "w-[62%]"].map((width) => (
        <span key={width} className={cn("h-1.5 rounded-full bg-control-hover", width)} />
      ))}
    </div>
  );
}

export function AgentArt() {
  const t = useTranslations("Home.art");
  const tasks: [IssueStatus, string][] = [["done", t("taskRead")], ["in_progress", t("taskReduce")], ["todo", t("taskTest")]];
  return (
    <div className="flex flex-col gap-1.5">
      <span className="flex items-center gap-1.5 text-xs font-semibold">
        <McpAgentLogo agent="claude" size={14} />
        <span className="flex-1">Claude Code</span>
        <Reference>AUR-3</Reference>
      </span>
      {tasks.map(([status, label]) => (
        <span key={status} className="flex items-center gap-2 text-xs">
          <StatusIndicator status={status} className="size-3.5" />
          <span className="truncate">{label}</span>
        </span>
      ))}
    </div>
  );
}

export function NumoArt() {
  const t = useTranslations("Home.art");
  return (
    <div className="flex flex-col gap-2.5 text-xs leading-[1.4]">
      <span className="self-end rounded-xl bg-control px-2.5 py-1.5">{t("ask")}</span>
      <span className="flex gap-2">
        <NumoFace className="w-5 shrink-0 self-start text-primary" outlineWidth={3} />
        {t("answer")}
      </span>
    </div>
  );
}

export function TeamArt() {
  const t = useTranslations("Home.art");
  const tMembers = useTranslations("Members");
  const people: [Person, string, string][] = [
    ["alice", "Alice", tMembers("roleMember")], ["tom", "Tom", tMembers("roleMember")], ["noah", "Noah", t("invited")],
  ];
  return (
    <div className="flex flex-col gap-2">
      {people.map(([who, name, role]) => (
        <span key={who} className="flex items-center gap-2 text-xs">
          <Portrait who={who} className="size-5" />
          <span className="flex-1">{name}</span>
          <span className="text-3xs text-muted-foreground">{role}</span>
        </span>
      ))}
    </div>
  );
}
