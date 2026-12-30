"use client";

// What a DESCRIPTION can cite: the people I work with, and the projects,
// tickets, objectives and wiki pages of all my projects (MIN-1041). Only
// Numo's composer keeps a menu scoped to its context
// (lib/use-numo-mentionables.ts).
//
// The source of tickets and goals is the palette index
// (lib/use-search-index): it already carries each ticket and each objective of
// each project, it loads once per tab off the critical path, and it
// is shared. Citing a ticket therefore costs no additional query — that's what
// which makes the cross-project mention affordable where everyone's tickets can be loaded
// projects would not.
//
// COURANT project caches take precedence over the index snapshot, as for
// the palette (lib/palette-index-merge): a ticket created ten seconds ago is
// immediately quotable, and a deleted ticket ceases to be cited.

import { useCallback, useContext, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useAppNavigation, useAppRouter } from "@/lib/use-app-router";
import { displayName } from "@/lib/display-name";
import { issueIdentifier } from "@/lib/issue-constants";
import { contentMentionScanner } from "@/lib/mention-scan";
import { resolvedMentionProject } from "@/lib/mention-resolution";
import {
  mentionNavigationTarget,
  mentionProjectLookup,
  mentionTargetPath,
  type MentionTargetType,
} from "@/lib/mention-target";
import { mergeByProject } from "@/lib/palette-index-merge";
import { useProjects } from "@/lib/projects-context";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { useIssuesQuery } from "@/lib/use-issues-query";
import { useObjectivesQuery } from "@/lib/use-objectives-query";
import { usePagesQuery } from "@/lib/use-pages-query";
import { useSearchIndex } from "@/lib/use-search-index";
import { shareRequestToken } from "@/lib/share-request";
import { useShare } from "@/lib/share-context";
import { PageMentionScope } from "@/lib/page-mention-scope";
import { useShareGuestPeople } from "@/lib/use-share-guest-people";
import { useCollaboratorsQuery } from "@/lib/use-collaborators-query";
import { useOfferedProject } from "@/lib/use-offered-projects";
import { useFeatureMentions } from "@/lib/use-feature-mentions";
import { useIssuePanelActions } from "@/lib/issue-panel-context";
import { useOptionalPullRequestPanelActions } from "@/lib/pull-request-panel-context";
import { useOptionalPagePanelActions } from "@/lib/page-panel-context";
import { pagesHref, pushPagesHistory } from "@/lib/pages-navigation";
import type { DocumentEditorMentions } from "@/components/editor/document-editor";
import type { MentionLinks } from "@/components/mention-links";
import type { MentionOption } from "@/components/mention-suggest";
import type {
  MentionIssue,
  MentionObjective,
  MentionPage,
  MentionProject,
} from "@/lib/mention-scan";
import type { Collaborator, Member } from "@/lib/types";

const NO_PAGES: MentionPage[] = [];

function sameMentionPages(a: MentionPage[], b: MentionPage[]): boolean {
  return (
    a.length === b.length &&
    a.every(
      (page, i) =>
        page.id === b[i].id &&
        page.project_id === b[i].project_id &&
        page.title === b[i].title &&
        page.icon === b[i].icon
    )
  );
}

export interface MentionSources {
  projects: MentionProject[];
  issues: MentionIssue[];
  objectives: MentionObjective[];
  /** The COURANT project wiki pages (MIN-273). They do not come from
      the palette index: quoting a page from another project makes no sense —
      a wiki belongs to his project, and its title is unique only to him. */
  pages: MentionPage[];
  /** Every page of every project, from the palette index, for the surfaces
      that span projects: the task notebook and Numo, outside a project
      (MIN-899) or in one (MIN-969). It feeds the links and the menu, never
      the legacy label scan: a title is unique only within its project. */
  accountPages: MentionPage[];
  /** What a picker may PROPOSE (MIN-751): the same lists without my hidden
      projects, except the one on screen. The complete lists above keep
      resolving the mentions already written. */
  offered: {
    projects: MentionProject[];
    issues: MentionIssue[];
    objectives: MentionObjective[];
  };
  /** The pages a picker may propose: the project's own in a project, the
      account pages of offered projects otherwise. Apart from `offered` so a
      page rename does not rebuild the thousands of issue options. */
  offeredPages: MentionPage[];
  /** `accountPages` without the hidden projects (MIN-751), in a project too. */
  offeredAccountPages: MentionPage[];
  /** Request the index right away — call at the first “@” typed, rather
      than to wait for the dead time which usually arms it. */
  armNow: () => void;
}

/**
 * Citable tickets and objectives, with STABLE ID from one rendering to another: this is
 * this identity that the markdown rendering scanner and the list of
 * editor's suggestions. Rebuilding them on each render would make it rest
 * the content under the caret.
 *
 * `projectId` is the current project, when the surface has one. The search
 * snapshot remains usable without mounting the three exact project queries;
 * callers can defer those queries until a mention picker is actually used.
 */
export function useMentionSources(
  projectId?: string | null,
  loadExactProjectData: boolean = true,
): MentionSources {
  const { index, armNow } = useSearchIndex();
  const { projects } = useProjects();
  const exactProjectId = loadExactProjectData ? (projectId ?? null) : null;
  // A share guest (MIN-1065) mentions the pages they reach, nothing else of
  // the project: its issues and objectives are not theirs to list.
  // The guest of a shared board view (MIN-1060) is the reverse: the issues
  // and objectives their view shows, and no page.
  const viewGuest = !!useShare()?.viewId;
  const memberProjectId = shareRequestToken() && !viewGuest ? null : exactProjectId;
  const { issues: freshIssues, loading: issuesLoading } =
    useIssuesQuery(memberProjectId);
  const { objectives: freshObjectives, loading: objectivesLoading } =
    useObjectivesQuery(memberProjectId);
  const { pages: projectPages, loading: pagesLoading } =
    usePagesQuery(viewGuest ? null : exactProjectId);

  const keyByProject = useMemo(
    () => new Map(projects.map((p) => [p.id, p.key])),
    [projects],
  );

  const mentionProjects = useMemo<MentionProject[]>(
    () =>
      projects.map((project) => ({
        id: project.id,
        name: project.name,
        key: project.key,
        avatarSeed: projectOrbSeed(project),
        iconUrl: project.icon_url,
      })),
    [projects],
  );

  const issues = useMemo<MentionIssue[]>(() => {
    const rows = mergeByProject(
      index?.issues ?? [],
      projectId ?? null,
      exactProjectId && !issuesLoading ? freshIssues : null,
    );
    return rows.flatMap((row) => {
      // Without its project key, a ticket has no identifier — therefore nothing
      // to write after the at sign. It leaves the list rather than entering it
      // under shaky wording.
      const key = keyByProject.get(row.project_id);
      if (!key) return [];
      return [
        {
          id: row.id,
          project_id: row.project_id,
          identifier: issueIdentifier(key, row.number),
          title: row.title,
          status: row.status,
        },
      ];
    });
  }, [index?.issues, projectId, exactProjectId, issuesLoading, freshIssues, keyByProject]);

  const objectives = useMemo<MentionObjective[]>(() => {
    const rows = mergeByProject(
      index?.objectives ?? [],
      projectId ?? null,
      exactProjectId && !objectivesLoading ? freshObjectives : null,
    );
    return rows.map((row) => ({
      id: row.id,
      project_id: row.project_id,
      name: row.name,
      color: row.color,
      status: row.status,
    }));
  }, [
    index?.objectives,
    projectId,
    exactProjectId,
    objectivesLoading,
    freshObjectives,
  ]);

  // Every save acknowledgement patches `version` and `updated_at` into the
  // pages list, which a mention never reads. Keep the previous list while the
  // cited fields are unchanged, so the options, the scanner and the links do
  // not rebuild for a save.
  const previousPages = useRef<MentionPage[]>(NO_PAGES);
  const pages = useMemo<MentionPage[]>(() => {
    const rows = !projectId
      ? []
      : exactProjectId && !pagesLoading
        ? projectPages
        : (index?.pages ?? []).filter((page) => page.project_id === projectId);
    const next = rows.map((page) => ({
      id: page.id,
      project_id: page.project_id,
      title: page.title,
      icon: page.icon,
    }));
    return sameMentionPages(previousPages.current, next) ? previousPages.current : next;
  }, [projectId, exactProjectId, pagesLoading, projectPages, index?.pages]);
  previousPages.current = pages;

  const previousAccountPages = useRef<MentionPage[]>(NO_PAGES);
  const accountPages = useMemo<MentionPage[]>(() => {
    const next = (index?.pages ?? []).map((page) => ({
      id: page.id,
      project_id: page.project_id,
      title: page.title,
      icon: page.icon,
    }));
    return sameMentionPages(previousAccountPages.current, next) ? previousAccountPages.current : next;
  }, [index?.pages]);
  previousAccountPages.current = accountPages;

  const isOffered = useOfferedProject(projectId);
  const offeredProjects = useMemo(() => offeredRows(mentionProjects, (p) => isOffered(p.id)), [mentionProjects, isOffered]);
  const offeredIssues = useMemo(() => offeredRows(issues, (i) => isOffered(i.project_id)), [issues, isOffered]);
  const offeredObjectives = useMemo(
    () => offeredRows(objectives, (o) => isOffered(o.project_id)),
    [objectives, isOffered],
  );
  const offeredAccountPages = useMemo(
    () => offeredRows(accountPages, (p) => isOffered(p.project_id)),
    [accountPages, isOffered],
  );
  const offered = useMemo(
    () => ({ projects: offeredProjects, issues: offeredIssues, objectives: offeredObjectives }),
    [offeredProjects, offeredIssues, offeredObjectives],
  );
  const offeredPages = projectId ? pages : offeredAccountPages;

  return {
    projects: mentionProjects,
    issues,
    objectives,
    pages,
    accountPages,
    offered,
    offeredPages,
    offeredAccountPages,
    armNow,
  };
}

/** `rows` itself when nothing is left out, so its consumers keep their identity. */
function offeredRows<T>(rows: T[], keep: (row: T) => boolean): T[] {
  const kept = rows.filter(keep);
  return kept.length === rows.length ? rows : kept;
}

/**
 * Where does each quotable element lead — the project of a ticket, a goal or
 * of a page, resolved by its id.
 *
 * The resolution is done by READING and not by putting the pill: the node does not
 * carries only the type and the id (see components/mention-node.ts), and this is what
 * makes a mention written before this navigation click just as much.
 * A mention whose element is not in the sources — the index is not
 * yet arrived, the ticket belongs to a project that we left — returns `null`
 * and rest of the text.
 */
const NO_MEMBERS: Member[] = [];
const NO_PROJECTS: Array<{ id: string; name: string }> = [];

export function useMentionLinksFor(
  sources: {
    issues: MentionIssue[];
    objectives: MentionObjective[];
    pages: MentionPage[];
    /** People and projects the surface already shows, so their pills need
     no server round trip (MIN-734). */
    members?: ReadonlyArray<Pick<Member, "user_id" | "email" | "full_name">>;
    projects?: Array<{ id: string; name: string }>;
    references?: Parameters<typeof mentionProjectLookup>[0]["references"];
  },
  onOpenIssue?: (projectId: string, issueId: string) => void,
): MentionLinks {
  const router = useAppRouter();
  const openDestination = useAppNavigation();
  const pathname = usePathname();
  const { openIssue, closeIssue } = useIssuePanelActions();
  const pagePanel = useOptionalPagePanelActions();
  const pullRequestPanel = useOptionalPullRequestPanelActions();
  const { issues, objectives, pages, references } = sources;
  const members = sources.members ?? NO_MEMBERS;
  const projects = sources.projects ?? NO_PROJECTS;

  // What the surface holds first, then the project the server named when it
  // resolved the pill: Home's word cites issues no list on Home holds, and
  // its pills stayed inert without it. Read at call time, so a pill that
  // re-renders on its resolution finds it.
  const projectOf = useMemo(() => {
    const local = mentionProjectLookup({ issues, objectives, pages, references });
    return (type: MentionTargetType, id: string) =>
      local(type, id) ?? (type === "issue" || type === "objective" || type === "page" || type === "secret"
        ? resolvedMentionProject(type, id)
        : undefined);
  }, [issues, objectives, pages, references]);

  return useMemo<MentionLinks>(() => {
    const href: MentionLinks["href"] = (type, id) =>
      mentionTargetPath(type, id, projectOf(type, id));
    const statusByIssueId = new Map(issues.map((issue) => [issue.id, issue.status]));
    const titleByIssueId = new Map(issues.map((issue) => [issue.id, issue.title]));
    const statusByObjectiveId = new Map(
      objectives.flatMap((objective) =>
        objective.status ? [[objective.id, objective.status] as const] : [],
      ),
    );
    const labels = new Map<string, string>([
      ...issues.map((issue) => [`issue:${issue.id}`, issue.identifier] as [string, string]),
      ...objectives.map((objective) => [`objective:${objective.id}`, objective.name] as [string, string]),
      // An untitled page is known, not unavailable: an empty label, which
      // the pill reads as “Untitled” (components/typed-mention-chip.tsx).
      ...pages.map((page) => [`page:${page.id}`, page.title.trim()] as [string, string]),
      ...members.map((member) => [`member:${member.user_id}`, displayName(member)] as [string, string]),
      ...projects.map((project) => [`project:${project.id}`, project.name] as [string, string]),
    ]);
    return {
      href,
      issueStatus: (id) => statusByIssueId.get(id) ?? null,
      issueTitle: (id) => titleByIssueId.get(id) || null,
      objectiveStatus: (id) => statusByObjectiveId.get(id) ?? null,
      label: (type, id) => labels.get(`${type}:${id}`) ?? null,
      navigate: (type, id) => {
        const target = mentionNavigationTarget(type, id, projectOf(type, id));
        if (!target) return;
        if (target.kind === "issue-panel") {
          // An issue opened from a page panel replaces it: the issue panel
          // lies beneath, and would otherwise open out of sight.
          pagePanel?.closePage();
          (onOpenIssue ?? openIssue)(target.projectId, target.issueId);
        } else if (target.kind === "page-panel" && pagePanel) {
          pagePanel.openPage(target.projectId, target.pageId);
        } else if (target.kind === "pull-request-panel" && pullRequestPanel) {
          pullRequestPanel.openPullRequest(target.prId);
        } else {
          closeIssue();
          const targetProjectId = projectOf(type, id);
          const base = targetProjectId ? pagesHref(targetProjectId) : null;
          if (
            type === "page" &&
            base &&
            (pathname === base || pathname.startsWith(`${base}/`))
          ) {
            openDestination(target.href, () => pushPagesHistory(target.href));
          } else {
            router.push(target.href);
          }
        }
      },
    };
  }, [projectOf, issues, objectives, pages, members, projects, router, openDestination, pathname, onOpenIssue, openIssue, closeIssue, pagePanel, pullRequestPanel]);
}

/**
 * What to pass to `<DocumentEditor mentions={…} />`: the proposed list
 * after the “@”, and the rule which rereads a text already written.
 *
 * The menu offers anything from anywhere (MIN-1041): the surface's members
 * first, then everyone I share a project with; the surface project's pages
 * first, then the pages of my other projects, which name their project. A
 * reader who cannot see a target gets an “unavailable” pill from the server
 * (lib/server/mention-access.ts), so offering it leaks nothing. Hidden
 * projects stay out of the menu (MIN-751), and repository skills stay those
 * of the surface's project. The plain-text scan still reads the project's own
 * pages alone: a title is unique only within its project.
 */
export function useDescriptionMentions(
  projectId: string | null | undefined,
  members: Member[],
  onOpenIssue?: (projectId: string, issueId: string) => void,
): DocumentEditorMentions {
  const { projects, issues, objectives, pages, accountPages, offered, offeredAccountPages, armNow } =
    useMentionSources(projectId);
  // People from my other projects load at the first "@", as the features do.
  const [armed, setArmed] = useState(false);
  const collaborators = useCollaboratorsQuery(armed);
  // On a page, the guests of its share links are people like the others
  // (MIN-1065). They load with the page, not at the first "@": the menu
  // that opens must already list them.
  const share = useShare();
  const guest = !!shareRequestToken() && !share?.viewId;
  const onPage = useContext(PageMentionScope) || guest;
  const guestPeople = useShareGuestPeople(projectId, onPage);
  const people = useMemo(
    () => {
      const known = mergePeople(members, collaborators);
      if (!guestPeople?.length) return known;
      return [...known, ...guestPeople.map((person): MentionPerson => ({
        user_id: person.id,
        email: null,
        full_name: person.label,
        avatar_seed: person.id,
      }))];
    },
    [members, collaborators, guestPeople],
  );
  // The surface's own pages come from its exact query, the other projects'
  // from the palette index.
  const linkedPages = useMemo(
    () => (projectId
      ? [...pages, ...accountPages.filter((page) => page.project_id !== projectId)]
      : accountPages),
    [projectId, pages, accountPages],
  );
  const entityLinks = useMentionLinksFor(
    { issues, objectives, pages: linkedPages, members: people, projects },
    onOpenIssue,
  );
  // Pull requests, routines, the notebook, cycles, MCP servers and skills
  // (MIN-872): loaded at the first "@", labeled from what they loaded.
  const features = useFeatureMentions(projectId, useOfferedProject(projectId));
  const links = useMemo<MentionLinks>(() => ({
    ...entityLinks,
    label: (type, id, meta) => entityLinks.label?.(type, id, meta) ?? features.label(type, id, meta),
    detail: features.detail,
    projectId: projectId ?? null,
  }), [entityLinks, features, projectId]);
  // A share guest (MIN-1065) is offered the pages of the shared branch, the
  // project's members and the link's other guests: what the link shows. The
  // rest of the menu belongs to an account: other projects, issues, pull
  // requests, routines.
  const onQuery = useCallback(() => {
    if (guest) return;
    armNow();
    features.arm();
    setArmed(true);
  }, [armNow, features, guest]);

  // Split from the pages: renaming a page rebuilds its few rows, not the
  // thousands of ticket rows of the index.
  const entityOptions = useMemo<MentionOption[]>(
    () => [
      ...people.map((m) => ({
        type: "member" as const,
        id: m.user_id,
        label: displayName(m),
        avatarSeed: m.avatar_seed,
        keywords: m.email ? [m.email] : [],
      })),
      // Only what I may be offered (MIN-751); the scan and the links below
      // still resolve every mention already written.
      ...offered.projects.map((project) => ({
        type: "project" as const,
        id: project.id,
        label: project.name,
        avatarSeed: project.avatarSeed,
        iconUrl: project.iconUrl,
        keywords: [project.key],
      })),
      ...offered.issues.map((i) => ({
        type: "issue" as const,
        id: i.id,
        label: i.identifier,
        detail: i.title,
        status: i.status,
        keywords: [i.title],
      })),
      ...offered.objectives.map((o) => ({
        type: "objective" as const,
        id: o.id,
        label: o.name,
        color: o.color,
        // The status glyph replaces the target in the suggestion (MIN-785).
        objectiveStatus: o.status,
      })),
    ],
    [people, offered],
  );
  const projectNames = useMemo(
    () => new Map(projects.map((project) => [project.id, project.name])),
    [projects],
  );
  // The surface project's pages first and bare, the others naming their
  // project, since two wikis may both hold a “Guide”.
  const pageOptions = useMemo(
    () => (projectId
      ? [...pages, ...offeredAccountPages.filter((page) => page.project_id !== projectId)]
      : offeredAccountPages),
    [projectId, pages, offeredAccountPages],
  );
  const options = useMemo<MentionOption[]>(
    () => [
      ...entityOptions,
      // A page WITHOUT A TITLE is not quotable: “@” followed by nothing denotes
      // nothing, and the pill would appear empty.
      ...pageOptions
        .filter((p) => p.title.trim())
        .map((p) => {
          const project = p.project_id === projectId ? undefined : projectNames.get(p.project_id);
          return {
            type: "page" as const,
            id: p.id,
            label: p.title,
            icon: p.icon,
            ...(project ? { detail: project } : {}),
          };
        }),
      ...(guest ? [] : features.options),
    ],
    [entityOptions, pageOptions, projectId, projectNames, features.options, guest],
  );

  const scan = useMemo(
    () => contentMentionScanner({ members, projects, issues, objectives, pages }),
    [members, projects, issues, objectives, pages],
  );

  // Memorized: the object is read as a downstream IDENTITY — the editor reconstructs
  // its extensions when its options change, and the context of the destinations
  // would give back all the pills. Making it new on each rendering would do the
  // two with each strike.
  return useMemo(
    () => ({ options, scan, links, onQuery }),
    [options, scan, links, onQuery],
  );
}

/** What the menu and a pill read of a person, a member or a collaborator. */
type MentionPerson = Pick<Member, "user_id" | "email" | "full_name" | "avatar_seed">;

/** The surface's members, then the people of my other projects it does not
    already hold. */
function mergePeople(members: Member[], collaborators: Collaborator[]): MentionPerson[] {
  if (collaborators.length === 0) return members;
  const known = new Set(members.map((member) => member.user_id));
  const extra = collaborators.filter((person) => !known.has(person.user_id));
  return extra.length === 0 ? members : [...members, ...extra];
}
