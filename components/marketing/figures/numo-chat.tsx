import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { BOARD_ICON } from "@/components/feature-icons";
import { cn } from "@/lib/utils";
import { Orb } from "./app-window";
import { Answer, CopyMark, MessageField, PanelHeader, UserMessage, WorkHeader } from "./conversation";
import { PROJECT_NAME } from "./figure-data";
import { IssueRef } from "./issue-ref";

const UNASSIGNED = [
  { number: 44, title: "fig_issuePromo" },
  { number: 45, title: "fig_issueEmails" },
  { number: 46, title: "fig_issueOrders" },
] as const;

/**
 * Numo answering a question about the board, then offering to act. The panel's
 * corners share their center with the round buttons (16 px, 20 px in) and with
 * the message field (26 px, 10 px in).
 */
export function NumoChat({ className }: { className?: string }) {
  const t = useTranslations("LandingPage");
  const tAgent = useTranslations("Agent");
  const tBoard = useTranslations("Board");
  const tAssistant = useTranslations("Assistant");
  const chip = "flex h-7 items-center gap-1.5 rounded-full bg-background px-2.5 text-xs font-medium text-foreground";
  return (
    <div className={cn("flex flex-col rounded-[36px] bg-background text-foreground", className)}>
      <PanelHeader mode="chat" className="px-5 pt-5" />
      <div className="flex flex-1 flex-col px-5 pt-2 lg:px-7">
        <UserMessage>{t("fig_numoAsk")}</UserMessage>
        <div className="mt-8"><WorkHeader done>{tAgent("workedForSeconds", { seconds: 6 })}</WorkHeader></div>
        <Answer className="mt-3">{t("fig_numoLead")}</Answer>
        <ul className="my-2.5 flex flex-col gap-2 text-sm">
          {UNASSIGNED.map(({ number, title }) => (
            <li key={number} className="flex items-center gap-1.5">
              <span className="mx-1 size-[5px] shrink-0 rounded-full bg-foreground" />
              <IssueRef number={number} status="todo" />
              <span className="min-w-0 truncate">{t(title)}</span>
            </li>
          ))}
        </ul>
        <Answer>{t("fig_numoOffer")}</Answer>
        <span className="mt-2 mb-4"><CopyMark /></span>
      </div>
      <MessageField
        className="m-2.5 mt-0"
        placeholder={tAssistant("inputPlaceholder")}
        chips={
          <>
            <span className={chip}><Orb />{PROJECT_NAME}</span>
            <span className={chip}><HugeiconsIcon icon={BOARD_ICON} className="size-3.5 text-muted-foreground" />{tBoard("defaultViewName")}</span>
          </>
        }
      />
    </div>
  );
}
