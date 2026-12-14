"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link01Icon } from "@hugeicons/core-free-icons";
import { ShareLinkField } from "@/components/pages/share-choices";
import { ProjectMembers } from "@/components/project-members";
import { TAB_LIST_DENSE, TAB_TRIGGER_DENSE } from "@/components/tab-bar";
import { TypedMentionChip } from "@/components/typed-mention-chip";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SidePanel,
  SidePanelBody,
  SidePanelContent,
  SidePanelDescription,
  SidePanelHeader,
  SidePanelTitle,
} from "@/components/ui/side-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth-context";
import type { MessageKey } from "@/lib/i18n-keys";
import {
  closeProjectSharePanel,
  useProjectSharePanelRequest,
  type ProjectLink,
  type ProjectLinkShare,
  type ProjectSharePanelRequest,
} from "@/lib/project-share-panel";
import { useProjects } from "@/lib/projects-context";
import { useProjectPresence } from "@/lib/use-project-presence";
import { useCanInvite } from "@/lib/use-public-reachability";
import { cn } from "@/lib/utils";

type LinkKind = NonNullable<ProjectSharePanelRequest["linkShare"]>["kind"];

/** Two names share the row: each may take half of it, and is cut beyond. */
const TAB_NAME = "min-w-0 max-w-[50%] flex-initial";

const LINK_TITLE = {
  view: "shareOnlyView",
  page: "shareOnlyPage",
  database: "shareOnlyDatabase",
} as const satisfies Record<LinkKind, MessageKey<"Members">>;

const LINK_SHARED_TITLE = {
  view: "linkSharedView",
  page: "linkSharedPage",
  database: "linkSharedDatabase",
} as const satisfies Record<LinkKind, MessageKey<"Members">>;

/**
 * The project's share panel (MIN-1089).
 *
 * Its first part is the project itself: inviting people and the members with
 * their roles, the same member management as the project settings, so nobody
 * has to go there. Where the screen shows something that can be shared by
 * link, that link is a second tab; the panel always opens on the project.
 *
 * On a local instance nobody else can be invited (MIN-1166): the panel holds
 * only the link of what is on screen, without the project part.
 *
 * The same floating side panel as an issue, a sheet from the bottom on a
 * phone. Mounted once in the shell and opened through
 * lib/project-share-panel.ts.
 */
export function ProjectSharePanel() {
  const request = useProjectSharePanelRequest();
  // The closing panel keeps showing the project it was opened for.
  const [shown, setShown] = useState(request);
  if (request && request !== shown) setShown(request);
  // The panel belongs to the screen it was opened from: leaving that screen
  // (Back, a link, a shortcut) closes it instead of carrying it along.
  const pathname = usePathname();
  useEffect(() => closeProjectSharePanel, [pathname]);

  return (
    <SidePanel
      open={request !== null}
      onOpenChange={(open) => {
        if (!open) closeProjectSharePanel();
      }}
    >
      <SidePanelContent>
        {shown && <PanelBody key={shown.opening} request={shown} open={request !== null} />}
      </SidePanelContent>
    </SidePanel>
  );
}

function PanelBody({ request, open }: { request: ProjectSharePanelRequest; open: boolean }) {
  const { projectId, linkShare } = request;
  const t = useTranslations("Members");
  const { user } = useAuth();
  const { projects } = useProjects();
  const project = projects.find((candidate) => candidate.id === projectId);
  const others = useProjectPresence(open ? projectId : null);
  // The person looking at the panel is in the project too.
  const presentIds = useMemo(
    () => new Set(user ? [user.id, ...others] : others),
    [others, user],
  );
  const [tab, setTab] = useState<"project" | "link">("project");
  const canInvite = useCanInvite();

  const members = (
    <div className="flex flex-col gap-6">
      <ProjectMembers projectId={projectId} enabled={open} layout="panel" presentIds={presentIds} />
    </div>
  );

  return (
    <>
      <SidePanelHeader data-mobile-sheet-header className="border-b-0 pb-3">
        {/* The project is named the way a text names it: as its mention. */}
        <SidePanelTitle className="leading-normal">
          {t.rich("sharePanelTitle", {
            project: () => <TypedMentionChip type="project" id={projectId} />,
          })}
        </SidePanelTitle>
        <SidePanelDescription className="sr-only">
          {!canInvite && linkShare ? linkShare.label : t("inviteToProject")}
        </SidePanelDescription>
      </SidePanelHeader>
      <SidePanelBody className="pt-0">
        {linkShare && !canInvite ? (
          <LinkShare linkShare={linkShare} enabled={open} />
        ) : linkShare ? (
          <Tabs value={tab} onValueChange={(value) => setTab(value === "link" ? "link" : "project")}>
            <TabsList variant="line" className={cn(TAB_LIST_DENSE, "w-full -translate-x-3")}>
              {/* Each tab carries the name of what it shares: the project,
                  then the view, page or database on screen. */}
              <TabsTrigger value="project" className={cn(TAB_TRIGGER_DENSE, TAB_NAME)}>
                <span className="truncate">{project?.name ?? t("inviteToProject")}</span>
              </TabsTrigger>
              <TabsTrigger value="link" className={cn(TAB_TRIGGER_DENSE, TAB_NAME)}>
                <span className="truncate">{linkShare.name}</span>
              </TabsTrigger>
            </TabsList>
            <TabsContent value="project" className="mt-4">{members}</TabsContent>
            {/* The tab, the title and the sentence all name the one element
                the link opens: inviting shares the project, this does not. */}
            <TabsContent value="link" className="mt-4">
              <LinkShare linkShare={linkShare} enabled={open} />
            </TabsContent>
          </Tabs>
        ) : (
          members
        )}
      </SidePanelBody>
    </>
  );
}

/**
 * The second tab: the link of the one element on screen. It says whether a
 * link exists; when one does, who can open it and the address to copy are
 * right here, and the element's own sharing flow keeps everything else.
 */
function LinkShare({ linkShare, enabled }: { linkShare: ProjectLinkShare; enabled: boolean }) {
  const t = useTranslations("Members");
  const tView = useTranslations("ShareView");
  const tPage = useTranslations("PublishPage");
  const { link } = linkShare;
  const { data, isPending } = useQuery({
    queryKey: link?.queryKey ?? ["project-link", "none"],
    queryFn: link?.queryFn ?? (() => null),
    select: link?.select,
    enabled: enabled && !!link,
    staleTime: 30_000,
  });
  const shared = (link && data) || null;
  const hint = (level: ProjectLink["level"]) =>
    linkShare.kind === "view"
      ? tView(level === "password" ? "hintPassword" : "hintPublic")
      : tPage(level === "password" ? "hintPassword" : "hintPublic");
  const open = () => {
    closeProjectSharePanel();
    linkShare.onOpen();
  };

  if (link && isPending) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-9 w-full" />
      </div>
    );
  }
  if (shared) {
    return (
      <div className="flex flex-col items-start gap-3">
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-medium">{t(LINK_SHARED_TITLE[linkShare.kind])}</h3>
          <p className="text-sm text-muted-foreground">{hint(shared.level)}</p>
        </div>
        <div className="w-full">
          <ShareLinkField url={shared.url} title={linkShare.name} />
        </div>
        <Button type="button" variant="outline" onClick={open}>
          {t("manageLink")}
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-start gap-3">
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-medium">{t(LINK_TITLE[linkShare.kind])}</h3>
        <p className="text-sm text-muted-foreground">{t("shareByLinkHint", { name: linkShare.name })}</p>
      </div>
      <Button type="button" variant="outline" onClick={open}>
        <HugeiconsIcon icon={Link01Icon} />
        {linkShare.label}
      </Button>
    </div>
  );
}
