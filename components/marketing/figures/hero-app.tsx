import { useTranslations } from "next-intl";
import { AgentsIcon } from "@/components/agents-icon";
import { AgentsPage } from "./agents-page";
import { AppWindow, BoardTabIcon } from "./app-window";
import { AgentPlace, FinishedConversation, MessageField, PanelHeader } from "./conversation";
import { PROJECT_NAME } from "./figure-data";

/**
 * The hero's picture of minddy: the Agents page, with a conversation waiting
 * for an answer, one at work, and the one that has just fixed AUR-42. On a
 * phone, the same conversation in the panel the mobile app opens. The band
 * fades its lower end into the page.
 */
export function HeroApp() {
  const t = useTranslations("LandingPage");
  const tNav = useTranslations("Nav");
  const tAgents = useTranslations("AgentsPage");
  const tCode = useTranslations("CodeAgent");
  const tabs = [
    { label: `${tNav("tickets")} - ${PROJECT_NAME}`, icon: <BoardTabIcon /> },
    { label: tAgents("title"), icon: <AgentsIcon className="size-3.5" />, active: true },
  ];
  return (
    <div role="img" aria-label={t("heroAlt")}>
      <div aria-hidden className="select-none">
        <AppWindow rail="agents" tabs={tabs} className="mx-auto hidden h-[700px] w-full max-w-[1220px] rounded-b-none border-b-0 md:flex">
          <AgentsPage>
            <FinishedConversation className="mx-auto w-full max-w-[932px] flex-1 px-6 pt-4" />
            <div className="px-4 pb-4">
              <MessageField placeholder={tCode("composerPlaceholder", { cli: "Claude Code" })} />
              <AgentPlace />
            </div>
          </AgentsPage>
        </AppWindow>
        <div className="mx-[17px] flex h-[520px] flex-col overflow-hidden rounded-t-[28px] border border-b-0 border-foreground/10 bg-background text-foreground md:hidden">
          <PanelHeader mode="code" handle />
          <FinishedConversation folder="" className="px-4 pt-2" />
        </div>
      </div>
    </div>
  );
}
