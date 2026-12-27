"use client";

// The context row of Numo's composer: what it currently has in front of it.
// New pinned context is added from the composer's left-side add menu.
//
// The row never crosses the line. Anything that no longer fits is represented
// by a +X trigger whose popover shows the complete message context.

import { HugeiconsIcon } from "@hugeicons/react";
import { SemanticIssueGroup } from "@/components/semantic-issue-group";
import { AtIcon, Book02Icon, FileAttachmentIcon, Folder01Icon, Target01Icon, UserIcon } from "@hugeicons/core-free-icons";
import { useCallback, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { CommandGroup, CommandItem } from "@/components/ui/command";
import { SearchMenu } from "@/components/search-menu";
import { StatusIndicator } from "@/components/issue-indicators";
import { ObjectiveIconBadge } from "@/components/objective-icon";
import { ProjectOrb } from "@/components/project-orb";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { UserAvatar } from "@/components/user-avatar";
import { ContextPill } from "@/components/assistant/context-pill";
import {
  ScrollableContextRow,
  type AdaptiveContextItem,
} from "@/components/assistant/adaptive-context-row";
import { ResourcePills, type ResourceLike } from "@/components/resources";
import { displayName } from "@/lib/display-name";
import { issueIdentifier } from "@/lib/issue-constants";
import { issueTierKeyword, orderIssuesForSearch } from "@/lib/issue-search-order";
import { useMentionSources } from "@/lib/use-mention-sources";
import { useOfferedProject } from "@/lib/use-offered-projects";
import { usePagesQuery } from "@/lib/use-pages-query";
import { flattenPageTree } from "@/lib/pages";
import { useProjects } from "@/lib/projects-context";
import { useNumoBoard, useNumoMembers } from "@/lib/use-numo-mentionables";
import type { AssistantContextChip } from "@/lib/assistant-context";
import type { AssistantPinnedContext } from "@/lib/assistant-types";
import type { PendingResource } from "@/lib/use-attachment-uploads";
import { PageIconGlyph } from "@/components/page-icon";

// ── @ button: add context ─────────────────────────────────────────────

type AddKind = "member" | "project" | "issue" | "objective" | "page";

function AddContextButton({
  scopeProjectId,
  onAdd,
  disabled,
}: {
  scopeProjectId: string | null;
  onAdd: (item: AssistantPinnedContext) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("Assistant");
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<AddKind | null>(null);
  // The search field is CHECKED and cleared between the two steps —
  // and above all it remains mounted: it is he who keeps the focus when the list
  // changes, otherwise the focus falls back on the body and Radix closes the menu.
  const [query, setQuery] = useState("");
  const { projects } = useProjects();
  // Hidden projects and their items are not offered as context (MIN-751),
  // except the project in scope.
  const isOffered = useOfferedProject(scopeProjectId);
  const offeredProjects = useMemo(() => projects.filter((p) => isOffered(p.id)), [projects, isOffered]);
  const { members, loading: membersLoading } = useNumoMembers(
    open && kind === "member",
    scopeProjectId,
  );
  const boardOn = open && kind === "issue";
  const board = useNumoBoard(boardOn);
  // Exact project caches are only needed after the user chooses a contextual
  // entity type. Keeping the closed assistant mounted must not preload issues,
  // objectives, and pages on every project route.
  const needsProjectEntities =
    open && (kind === "issue" || kind === "objective" || kind === "page");
  const mentionSources = useMentionSources(
    scopeProjectId,
    needsProjectEntities,
  );
  // The page picker needs hierarchy in addition to the flat mention source.
  const pagesQuery = usePagesQuery(
    open && kind === "page" ? scopeProjectId : null,
  );
  const pages = useMemo(
    () =>
      flattenPageTree(pagesQuery.tree)
        // A page WITHOUT A TITLE cannot be pinned: the pill would be displayed
        // empty, and Numo would have nothing to name it.
        .filter((page) => page.title.trim()),
    [pagesQuery.tree],
  );

  // The Numo panel is a Sheet modal: react-remove-scroll blocks the scroll wheel
  // on anything set to <body>. We therefore carry the menu INTO the panel,
  // otherwise its list does not scroll (same fix as the history popover).
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const anchorRef = useCallback((node: HTMLDivElement | null) => {
    setContainer(
      node ? (node.closest('[data-slot="sheet-content"]') as HTMLElement | null) : null,
    );
  }, []);

  const projectById = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects],
  );

  const issues = useMemo(() => {
    const list = (board.data?.issues ?? []).filter((issue) => isOffered(issue.project_id));
    // Work under way first, then open issues, triage and closed ones last
    // — all remain selectable (MIN-726).
    return orderIssuesForSearch(list, (issue) => issue.status);
  }, [board.data, isOffered]);

  const close = () => {
    setOpen(false);
    setKind(null);
    setQuery("");
  };

  const pick = (item: AssistantPinnedContext) => {
    onAdd(item);
    close();
  };

  const KIND_ROWS: Array<{ kind: AddKind; icon: React.ReactNode; label: string }> = [
    { kind: "member", icon: <HugeiconsIcon icon={UserIcon} className="size-4" />, label: t("addContextMember") },
    { kind: "project", icon: <HugeiconsIcon icon={Folder01Icon} className="size-4" />, label: t("addContextProject") },
    { kind: "issue", icon: <HugeiconsIcon icon={FileAttachmentIcon} className="size-4" />, label: t("addContextIssue") },
    // The target remains NEUTRAL here: the line designates the notion “an objective”,
    // not a lens whose color we follow.
    {
      kind: "objective",
      icon: <HugeiconsIcon icon={Target01Icon} className="size-4" />,
      label: t("addContextObjective"),
    },
    // The wiki only exists in a project: out of project scope (conversation
    // global), the line would only lead to an empty list, so it only opens
    // not at all.
    ...(scopeProjectId
      ? [
          {
            kind: "page" as const,
            icon: <HugeiconsIcon icon={Book02Icon} className="size-4" />,
            label: t("addContextPage"),
          },
        ]
      : []),
  ];

  const loading =
    (kind === "member" && membersLoading) ||
    (boardOn && board.isPending) ||
    (kind === "page" && !!scopeProjectId && pagesQuery.loading);

  return (
    <div ref={anchorRef} className="shrink-0">
      <SearchMenu
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) {
            setKind(null);
            setQuery("");
          }
        }}
        align="end"
        container={container}
        tooltip={t("addContext")}
        searchValue={query}
        onSearchValueChange={setQuery}
        searchPlaceholder={
          kind === "member"
            ? t("addContextMemberSearch")
            : kind === "project"
              ? t("addContextProjectSearch")
              : kind === "issue"
                ? t("addContextIssueSearch")
                : kind === "objective"
                  ? t("addContextObjectiveSearch")
                  : kind === "page"
                    ? t("addContextPageSearch")
                    : t("addContext")
        }
        emptyText={loading ? t("addContextLoading") : undefined}
        // Wider than the w-60 by default: at the “ticket” stage we recognize
        // a line in its title, and 240px cuts it to a third.
        contentClassName="w-80"
        trigger={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={disabled}
            aria-label={t("addContext")}
            className="size-6 rounded-full text-muted-foreground"
          >
            <HugeiconsIcon icon={AtIcon} className="size-3.5" />
          </Button>
        }
      >
        {kind === null ? (
          <CommandGroup>
            {KIND_ROWS.map((row) => (
              <CommandItem
                key={row.kind}
                value={row.label}
                onSelect={() => {
                  setKind(row.kind);
                  setQuery("");
                }}
                className="gap-2"
              >
                <span className="text-muted-foreground">{row.icon}</span>
                {row.label}
              </CommandItem>
            ))}
          </CommandGroup>
        ) : (
          <CommandGroup>
            {kind === "member" &&
              members.map((m) => (
                <CommandItem
                  key={m.user_id}
                  value={`${displayName(m)} ${m.email ?? ""}`}
                  onSelect={() =>
                    pick({
                      kind: "member",
                      id: m.user_id,
                      label: displayName(m),
                      avatarSeed: m.avatar_seed,
                      ...(m.email ? { detail: m.email } : {}),
                    })
                  }
                  className="gap-2"
                >
                  <UserAvatar seed={m.avatar_seed} className="size-5" />
                  <span className="truncate">{displayName(m)}</span>
                </CommandItem>
              ))}
            {kind === "project" &&
              offeredProjects.map((p) => (
                <CommandItem
                  key={p.id}
                  value={`${p.name} ${p.key}`}
                  onSelect={() => pick({ kind: "project", id: p.id, label: p.name })}
                  className="gap-2"
                >
                  <ProjectOrb seed={projectOrbSeed(p)} iconUrl={p.icon_url} className="size-5" />
                  <span className="truncate">{p.name}</span>
                </CommandItem>
              ))}
            {kind === "objective" &&
              mentionSources.offered.objectives.map((objective) => (
                <CommandItem
                  key={objective.id}
                  value={`${objective.name} ${projectById.get(objective.project_id)?.name ?? ""}`}
                  onSelect={() =>
                    pick({
                      kind: "objective",
                      id: objective.id,
                      label: objective.name,
                      color: objective.color,
                      objectiveStatus: objective.status,
                    })
                  }
                  className="gap-2"
                >
                  <ObjectiveIconBadge
                    color={objective.color}
                    status={objective.status}
                    className="size-4 rounded-full"
                    iconClassName="size-2.5"
                  />
                  <span className="truncate">{objective.name}</span>
                </CommandItem>
              ))}
            {kind === "page" &&
              pages.map((page) => (
                <CommandItem
                  key={page.id}
                  value={page.id}
                  keywords={[page.title]}
                  onSelect={() =>
                    pick({
                      kind: "page",
                      id: page.id,
                      label: page.title,
                      icon: page.icon,
                    })
                  }
                  className="gap-2"
                >
                  {/* Her emoji when she has one, otherwise the figure from the wiki —
 that of the page tree and its context pill. */}
                  <span className="flex size-5 shrink-0 items-center justify-center text-sm">
                    <PageIconGlyph icon={page.icon} className="size-4" fallback={
                      <HugeiconsIcon icon={Book02Icon} className="size-4 text-muted-foreground" />
                    } />
                  </span>
                  <span className="truncate">{page.title}</span>
                </CommandItem>
              ))}
            {kind === "issue" &&
              issues.map((issue) => {
                const project = projectById.get(issue.project_id);
                const identifier = issueIdentifier(project?.key ?? "", issue.number);
                return (
                  <CommandItem
                    key={issue.id}
                    value={`${identifier} ${issue.title} ${project?.name ?? ""}`}
                    keywords={[identifier, issueTierKeyword(issue.status)]}
                    onSelect={() =>
                      pick({
                        kind: "issue",
                        id: issue.id,
                        label: identifier,
                        detail: issue.title,
                      })
                    }
                    className="gap-2"
                  >
                    <StatusIndicator status={issue.status} className="size-4" />
                    <span className="truncate">
                      <span className="text-muted-foreground">{identifier}</span>{" "}
                      {issue.title}
                    </span>
                  </CommandItem>
                );
              })}
          </CommandGroup>
        )}
        {/* Issues of every readable project, found by meaning (MIN-718). */}
        {kind === "issue" && (
          <SemanticIssueGroup
            projectId={null}
            candidates={issues}
            idOf={(issue) => issue.id}
            statusOf={(issue) => issue.status}
            textOf={(issue) => {
              const project = projectById.get(issue.project_id);
              return { value: `${issueIdentifier(project?.key ?? "", issue.number)} ${issue.title} ${project?.name ?? ""}` };
            }}
            onSelect={(issue) => {
              const project = projectById.get(issue.project_id);
              pick({
                kind: "issue",
                id: issue.id,
                label: issueIdentifier(project?.key ?? "", issue.number),
                detail: issue.title,
              });
            }}
            renderItem={(issue) => {
              const project = projectById.get(issue.project_id);
              return (
                <>
                  <StatusIndicator status={issue.status} className="size-4" />
                  <span className="truncate">
                    <span className="text-muted-foreground">
                      {issueIdentifier(project?.key ?? "", issue.number)}
                    </span>{" "}
                    {issue.title}
                  </span>
                </>
              );
            }}
          />
        )}
      </SearchMenu>
    </div>
  );
}

// ── The row ──────────────────────────── ─────────────────────────────

export function AssistantContextBar({
  lead = [],
  chips,
  resources = [],
  pending = [],
  disabledKeys,
  onToggle,
  onRemove,
  onRemoveResource,
  onRemovePending,
  onAdd,
  scopeProjectId,
  inputDisabled,
  showAddButton = true,
}: {
  /** What comes before the context, such as the workflow of a message. */
  lead?: readonly AdaptiveContextItem[];
  chips: AssistantContextChip[];
  resources?: ResourceLike[];
  pending?: PendingResource[];
  disabledKeys: ReadonlySet<string>;
  /** Turns off/on an ambient pill (the eye). */
  onToggle: (key: string) => void;
  /** Remove a pill pinned by hand or the quoted selection (the cross). */
  onRemove: (key: string) => void;
  onRemoveResource?: (resource: ResourceLike) => void;
  onRemovePending?: (localId: string) => void;
  /** Pins an item from the row's own add button, which only shows with it. */
  onAdd?: (item: AssistantPinnedContext) => void;
  scopeProjectId: string | null;
  inputDisabled?: boolean;
  showAddButton?: boolean;
}) {
  const items: AdaptiveContextItem[] = [
    ...lead,
    ...chips.map((chip) => ({
      key: `context:${chip.key}`,
      render: () => (
        <ContextPill
          chip={chip}
          radius="md"
          className="shadow-none"
          disabled={disabledKeys.has(chip.key)}
          {...(chip.pinned || chip.removable
            ? { onRemove: () => onRemove(chip.key) }
            : { onToggle: () => onToggle(chip.key) })}
        />
      ),
    })),
    ...resources.map((resource) => ({
      key: `resource:${resource.id ?? resource.storage_path ?? resource.file_name}`,
      render: () => (
        <ResourcePills
          resources={[resource]}
          radius="md"
          // One line shared with the context chips: the compact form.
          variant="pill"
          className="flex-nowrap"
          pillClassName="shadow-none"
          // The composer's own attachments, not sent yet (MIN-742).
          draft
          onRemove={onRemoveResource}
        />
      ),
    })),
    ...pending
      .filter((resource) => resource.status === "uploading")
      .map((resource) => ({
        key: `pending:${resource.localId}`,
        render: () => (
          <ResourcePills
            pending={[resource]}
            radius="md"
            // One line shared with the context chips: the compact form.
            variant="pill"
            className="flex-nowrap"
            pillClassName="shadow-none"
            onRemovePending={onRemovePending}
          />
        ),
      })),
  ];

  if (items.length === 0 && !showAddButton) return null;

  return (
    // Inside the composer, whose radius sets the gutter (chat-input.tsx).
    <div className="flex items-center gap-1.5 px-[var(--composer-gutter,10px)] pt-[var(--composer-gutter,10px)]">
      <ScrollableContextRow items={items} className="flex-1" />
      {showAddButton && onAdd && (
        <AddContextButton
          scopeProjectId={scopeProjectId}
          onAdd={onAdd}
          disabled={inputDisabled}
        />
      )}
    </div>
  );
}
