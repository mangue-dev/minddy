"use client";

import { useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link01Icon } from "@hugeicons/core-free-icons";
import { ProjectMembers } from "@/components/project-members";
import { TAB_LIST_DENSE, TAB_TRIGGER_DENSE } from "@/components/tab-bar";
import { TypedMentionChip } from "@/components/typed-mention-chip";
import { Button } from "@/components/ui/button";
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
  type ProjectSharePanelRequest,
} from "@/lib/project-share-panel";
import { useProjects } from "@/lib/projects-context";
import { useProjectPresence } from "@/lib/use-project-presence";
import { cn } from "@/lib/utils";

type LinkKind = NonNullable<ProjectSharePanelRequest["linkShare"]>["kind"];

/** Two names share the row: each may take half of it, and is cut beyond. */
const TAB_NAME = "min-w-0 max-w-[50%] flex-initial";

const LINK_TITLE = {
  view: "shareOnlyView",
  page: "shareOnlyPage",
  database: "shareOnlyDatabase",
} as const satisfies Record<LinkKind, MessageKey<"Members">>;

/**
 * The project's share panel (MIN-1089).
 *
 * Its first part is the project itself: inviting people and the members with
 * their roles, the same member management as the project settings, so nobody
 * has to go there. Where the screen shows something that can be shared by
 * link, that link is a second tab; the panel always opens on the project.
 *
 * The same floating side panel as an issue, a sheet from the bottom on a
 * phone. Mounted once in the shell and opened through
 * lib/project-share-panel.ts.
 */
export function ProjectSharePanel() {
  const request = useProjectSharePanelRequest();
  // The closing panel keeps showing the project it was opened for.
  const last = useRef<ProjectSharePanelRequest | null>(null);
  // A new opening starts on the project tab again.
  const opening = useRef(0);
  if (request && request !== last.current) opening.current += 1;
  if (request) last.current = request;
  const shown = request ?? last.current;

  return (
    <SidePanel
      open={request !== null}
      onOpenChange={(open) => {
        if (!open) closeProjectSharePanel();
      }}
    >
      <SidePanelContent>
        {shown && <PanelBody key={opening.current} request={shown} open={request !== null} />}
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
        <SidePanelDescription className="sr-only">{t("inviteToProject")}</SidePanelDescription>
      </SidePanelHeader>
      <SidePanelBody className="pt-0">
        {linkShare ? (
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
            <TabsContent value="link" className="mt-4 flex flex-col items-start gap-3">
              <div className="flex flex-col gap-1">
                <h3 className="text-sm font-medium">{t(LINK_TITLE[linkShare.kind])}</h3>
                <p className="text-sm text-muted-foreground">
                  {t("shareByLinkHint", { name: linkShare.name })}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  closeProjectSharePanel();
                  linkShare.onOpen();
                }}
              >
                <HugeiconsIcon icon={Link01Icon} />
                {linkShare.label}
              </Button>
            </TabsContent>
          </Tabs>
        ) : (
          members
        )}
      </SidePanelBody>
    </>
  );
}
