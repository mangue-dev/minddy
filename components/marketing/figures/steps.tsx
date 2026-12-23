import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { GitPullRequestIcon } from "@hugeicons/core-free-icons";
import { AgentsIcon } from "@/components/agents-icon";
import { AgentsPage } from "./agents-page";
import { AppWindow, BoardTabIcon, DockedPanel, Laptop } from "./app-window";
import { BoardColumn, BoardViews, useAuroraCards } from "./board";
import { AgentPlace, MessageField, PanelHeader, WorkingConversation } from "./conversation";
import { CreateDialog } from "./create-dialog";
import { PROJECT_NAME, PULL_REQUEST } from "./figure-data";
import { PhoneConversation } from "./phone-apps";
import { PullRequestPage } from "./pull-request";

/**
 * The four steps of an issue, from its sentence to its pull request, one
 * figure each. Wide screens show minddy's window running off one side of the
 * panel; phones show the same moment on its own.
 */

const CLI = "Claude Code";

export function useTabs() {
  const tNav = useTranslations("Nav");
  const tAgents = useTranslations("AgentsPage");
  return {
    board: { label: `${tNav("tickets")} - ${PROJECT_NAME}`, icon: <BoardTabIcon /> },
    agents: { label: tAgents("title"), icon: <AgentsIcon className="size-3.5" /> },
  };
}

/** The strip under the pane, with the way to Numo. */
export function NumoFooter() {
  return <span className="flex items-center gap-1.5"><AgentsIcon className="size-4" />Numo</span>;
}

export function DescribeFigure() {
  const t = useTranslations("LandingPage");
  return (
    <div className="flex items-center justify-center px-3.5 py-13 lg:h-full lg:px-12">
      <CreateDialog className="w-full max-w-2xl xl:scale-[1.15]">{t("fig_describe")}</CreateDialog>
    </div>
  );
}

export function LaunchFigure() {
  const tCode = useTranslations("CodeAgent");
  const { todo, inProgress, inReview } = useAuroraCards();
  const tabs = useTabs();
  return (
    <>
      <div className="absolute inset-0 max-lg:hidden">
        <AppWindow
          rail="home"
          sidebarHidden
          tabs={[tabs.agents, { ...tabs.board, active: true }]}
          className="absolute top-[52px] right-[52px] h-[636px] w-[1130px]"
          footer={<NumoFooter />}
          panel={
            <DockedPanel>
              <PanelHeader mode="code" />
              <WorkingConversation className="flex-1 px-[26px] pt-3" />
              <MessageField running placeholder={tCode("composerPlaceholder", { cli: CLI })} className="mx-4" />
              <AgentPlace className="mx-4 mb-2" />
            </DockedPanel>
          }
        >
          <div className="flex min-w-0 flex-1 flex-col pr-[456px]">
            <BoardViews className="justify-end" />
            <div className="flex justify-end gap-3 pt-3">
              <BoardColumn status="todo" count={8} cards={todo} className="w-[352px]" />
              <BoardColumn status="in_progress" count={3} cards={inProgress} className="w-[352px]" />
            </div>
          </div>
        </AppWindow>
      </div>
      <div className="flex h-[430px] gap-3 pt-6 pl-6 lg:hidden">
        <BoardColumn status="in_progress" count={3} cards={inProgress} className="[--card-fill:var(--background)]" />
        <BoardColumn status="in_review" count={2} cards={inReview} className="[--card-fill:var(--background)]" />
      </div>
    </>
  );
}

/** The same conversation twice: on the computer that runs it, and on the phone that answers it. */
export function FollowFigure() {
  const tCode = useTranslations("CodeAgent");
  const tabs = useTabs();
  return (
    <div className="relative h-[620px] lg:h-full">
      <Laptop className="absolute top-9 right-3 origin-top-right max-lg:scale-[0.62] lg:top-[82px] lg:right-[34px]">
        <AppWindow
          rail="agents"
          tabs={[tabs.board, { ...tabs.agents, active: true }]}
          className="h-full rounded-none border-0"
          footer={<NumoFooter />}
        >
          <AgentsPage working>
            <WorkingConversation reply className="w-full flex-1 px-6 pt-4" />
            <div className="px-4 pb-1">
              <MessageField running placeholder={tCode("composerPlaceholder", { cli: CLI })} />
              <AgentPlace />
            </div>
          </AgentsPage>
        </AppWindow>
      </Laptop>
      <PhoneConversation className="absolute top-[200px] right-5 h-[724px] origin-top-right scale-[0.7] lg:top-[222px] lg:right-7 lg:scale-[0.76]" />
    </div>
  );
}

export function ReviewFigure() {
  const t = useTranslations("LandingPage");
  const tabs = useTabs();
  return (
    <>
      <AppWindow
        rail="pullRequests"
        sidebarHidden
        tabs={[tabs.board, { label: `#${PULL_REQUEST} ${t("fig_prTab")}`, icon: <HugeiconsIcon icon={GitPullRequestIcon} className="size-3.5" />, active: true }]}
        className="absolute inset-x-10 top-10 h-[1100px] max-lg:hidden"
      >
        <PullRequestPage className="flex-1" />
      </AppWindow>
      <div className="h-[560px] overflow-hidden pt-10 pl-5 lg:hidden">
        <PullRequestPage compact className="h-full w-[370px] rounded-tl-[20px] pr-8" />
      </div>
    </>
  );
}
