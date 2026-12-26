"use client";

import { ArrowLeft01Icon, ArrowRight01Icon, CheckIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { SendShortcutTooltip } from "@/components/send-shortcut";
import { Button } from "@/components/ui/button";
import { GROUP_SURFACE } from "@/components/ui/card";
import { IconButton } from "@/components/ui/icon-button";
import { Spinner } from "@/components/ui/spinner";
import { composeAskUserReply, type AskUserOption, type AskUserQuestion } from "@/lib/ask-user";
import { isImeComposing } from "@/lib/keyboard/ime";
import { useIsSendShortcut } from "@/lib/keyboard/use-send-shortcut";
import { allowInputAutoFocus } from "@/lib/mobile-sheet-focus";
import { cn } from "@/lib/utils";

/**
 * The open `ask_user` questions (MIN-86, redrawn in MIN-1301), shared by Numo
 * and the code agent. The card takes the composer's place, and its surface:
 * same gray, same radius. It shows one question at a time, each option on its
 * own card. Choosing only selects; the main button moves to the next question
 * without an answer, then sends every answer at once. That button keeps its
 * spinner until the conversation takes the answer, which removes the card.
 *
 * Past questions are not drawn here: the thread folds them into a summary line
 * (`AskUserSummaryRow` in tool-call-display.tsx).
 */

interface AskUserCardProps {
  questions: AskUserQuestion[];
  /**
   * Sends the composed answers as a user message. False, or a promise of it,
   * when they could not be sent: the card then takes an answer again.
   */
  onAnswer: (text: string) => boolean | Promise<boolean>;
  /** Leaves the questions unanswered; false like `onAnswer`. */
  onSkip: () => boolean | Promise<boolean>;
}

/** The answer being prepared: the options chosen, and the person's own words. */
type Draft = { values: string[]; other: string };

const EMPTY_DRAFT: Draft = { values: [], other: "" };

function draftAnswer({ values, other }: Draft): string {
  return [...values, other.trim()].filter(Boolean).join(", ");
}

/** The white card of an option or of the free answer, edged by the accent once chosen. */
const answerCard = (chosen: boolean) =>
  cn(
    "rounded-lg bg-background ring-inset transition-shadow",
    chosen ? "ring-[1.5px] ring-primary" : "ring-1 ring-transparent",
  );

export function AskUserCard({ questions, onAnswer, onSkip }: AskUserCardProps) {
  const t = useTranslations("ToolCall");
  const tCommon = useTranslations("Common");
  const id = useId();
  const isSend = useIsSendShortcut();
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [current, setCurrent] = useState(0);
  const [pending, setPending] = useState<"answer" | "skip" | null>(null);
  const submitted = pending !== null;

  // The main button is disabled again on the question it opens, which would
  // drop the keyboard focus: it goes to that question's first answer instead.
  const answersRef = useRef<HTMLDivElement>(null);
  const focusAnswers = useRef(false);
  useEffect(() => {
    if (!focusAnswers.current) return;
    focusAnswers.current = false;
    const first = answersRef.current?.querySelector("input");
    if (first && (first.type !== "text" || allowInputAutoFocus())) first.focus();
  }, [current]);

  if (questions.length === 0) return null;

  const total = questions.length;
  const page = Math.min(current, total - 1);
  const question = questions[page];
  const draft = drafts[page] ?? EMPTY_DRAFT;
  const answers = questions.map((_, index) => draftAnswer(drafts[index] ?? EMPTY_DRAFT));
  const answered = answers[page] !== "";
  // The next question without an answer, back to the start after the last one.
  const nextOpen = questions
    .map((_, offset) => (page + offset) % total)
    .find((index) => index !== page && answers[index] === "");
  const questionId = `${id}-question`;

  const setDraft = (next: Draft) => setDrafts((previous) => ({ ...previous, [page]: next }));

  const choose = (label: string) => {
    if (!question.multiSelect) {
      setDraft({ values: [label], other: "" });
      return;
    }
    const values = draft.values.includes(label)
      ? draft.values.filter((value) => value !== label)
      : [...draft.values, label];
    setDraft({ ...draft, values });
  };

  const submit = async (kind: "answer" | "skip", send: () => boolean | Promise<boolean>) => {
    setPending(kind);
    let accepted = false;
    try {
      accepted = await send();
    } catch {
      // Not sent: the card takes an answer again, below.
    }
    if (!accepted) setPending(null);
  };

  const advance = () => {
    if (submitted || !answered) return;
    if (nextOpen !== undefined) {
      focusAnswers.current = true;
      setCurrent(nextOpen);
      return;
    }
    const reply = composeAskUserReply(questions.map((entry, index) => ({ question: entry.question, answer: answers[index] })));
    void submit("answer", () => onAnswer(reply));
  };

  // Enter in a field submits the form by itself; this adds the send shortcut.
  const onKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key !== "Enter") return;
    if (isImeComposing(event)) {
      event.preventDefault();
      return;
    }
    // Enter alone on a button presses that button.
    if (event.target instanceof HTMLButtonElement && !event.metaKey && !event.ctrlKey) return;
    if (!isSend(event)) return;
    event.preventDefault();
    advance();
  };

  return (
    <form
      {...GROUP_SURFACE}
      className="rounded-[26px] bg-control p-2.5 text-sm app-mobile:rounded-[30px]"
      aria-labelledby={questionId}
      onKeyDown={onKeyDown}
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        advance();
      }}
    >
      <div className="flex items-start gap-3 pt-1 pr-1 pb-2.5 pl-2.5">
        <p
          id={questionId}
          aria-live="polite"
          className="min-w-0 flex-1 py-0.5 text-[15px] leading-snug font-semibold app-mobile:text-base app-mobile:leading-snug [overflow-wrap:anywhere]"
        >
          {question.question}
        </p>
        {total > 1 ? (
          // The phone's taller arrows stay level with the first line of the question.
          <div className="flex shrink-0 items-center gap-0.5 app-mobile:-my-1.5 text-xs text-muted-foreground tabular-nums">
            <IconButton
              type="button"
              size="sm"
              className="size-6 bg-transparent"
              aria-label={t("previousQuestion")}
              disabled={submitted || page === 0}
              onClick={() => setCurrent(page - 1)}
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} className="size-3.5" />
            </IconButton>
            <span>{t("questionPosition", { current: page + 1, total })}</span>
            <IconButton
              type="button"
              size="sm"
              className="size-6 bg-transparent"
              aria-label={t("nextQuestion")}
              disabled={submitted || page === total - 1}
              onClick={() => setCurrent(page + 1)}
            >
              <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" />
            </IconButton>
          </div>
        ) : null}
      </div>

      <div
        // Remounted per question, so each one opens scrolled to its first answer.
        key={page}
        ref={answersRef}
        role={question.multiSelect || question.options.length === 0 ? "group" : "radiogroup"}
        aria-labelledby={questionId}
        className="flex max-h-[50dvh] flex-col gap-1.5 overflow-y-auto overscroll-contain rounded-lg app-mobile:max-h-[calc(var(--mobile-visible-height)*0.5)]"
      >
        {question.options.map((option, index) => (
          <AnswerOption
            key={index}
            name={`${id}-${page}`}
            option={option}
            multiple={question.multiSelect}
            checked={draft.values.includes(option.label)}
            disabled={submitted}
            recommended={option.recommended ? t("recommendedBadge") : null}
            onChoose={() => choose(option.label)}
          />
        ))}
        <input
          type="text"
          value={draft.other}
          disabled={submitted}
          placeholder={question.options.length === 0 ? t("freeAnswerPlaceholder") : t("otherOption")}
          aria-label={question.options.length === 0 ? t("freeAnswerPlaceholder") : t("otherOption")}
          aria-describedby={questionId}
          onChange={(event) => {
            const other = event.target.value;
            // One answer only: the person's own words replace the option.
            setDraft({ values: question.multiSelect || !other.trim() ? draft.values : [], other });
          }}
          className={cn(
            answerCard(draft.other.trim() !== ""),
            "h-11 w-full shrink-0 px-3.5 text-base outline-none placeholder:text-muted-foreground disabled:opacity-60 app-desktop:text-sm",
          )}
        />
      </div>

      <div className="flex items-center justify-between gap-2 pt-2.5">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="bg-transparent px-3 text-muted-foreground"
          disabled={submitted}
          onClick={() => void submit("skip", onSkip)}
        >
          {pending === "skip" && <Spinner />}
          {tCommon("skip")}
        </Button>
        {nextOpen === undefined ? (
          <SendShortcutTooltip label={t("answerSend")}>
            <Button type="submit" size="sm" className="px-3.5" disabled={submitted || !answered}>
              {pending === "answer" && <Spinner />}
              {t("answerSend")}
            </Button>
          </SendShortcutTooltip>
        ) : (
          <Button type="submit" size="sm" className="px-3.5" disabled={submitted || !answered}>
            {t("answerNext")}
          </Button>
        )}
      </div>
    </form>
  );
}

/** One option: the whole card is the label of a native radio or checkbox. */
function AnswerOption({
  name,
  option,
  multiple,
  checked,
  disabled,
  recommended,
  onChoose,
}: {
  name: string;
  option: AskUserOption;
  multiple: boolean;
  checked: boolean;
  disabled: boolean;
  recommended: ReactNode;
  onChoose: () => void;
}) {
  return (
    <label
      className={cn(
        answerCard(checked),
        "flex min-h-11 shrink-0 items-center gap-3.5 px-3.5 py-2.5",
        disabled ? "opacity-60" : !checked && "hover:ring-input",
      )}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 [overflow-wrap:anywhere]">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 leading-snug font-medium">
          {option.label}
          {recommended ? (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-3xs font-medium text-primary">{recommended}</span>
          ) : null}
        </span>
        {option.description ? (
          <span className="text-md leading-snug text-muted-foreground">{option.description}</span>
        ) : null}
      </span>
      <span className="relative grid size-[18px] shrink-0 place-items-center">
        <input
          type={multiple ? "checkbox" : "radio"}
          name={name}
          checked={checked}
          disabled={disabled}
          onChange={onChoose}
          className={cn(
            "size-full appearance-none border-[1.5px] border-muted-foreground/70 bg-background outline-none checked:border-primary",
            multiple ? "rounded-[5px] checked:bg-primary" : "rounded-full checked:border-[5.5px]",
          )}
        />
        {multiple && checked ? (
          <HugeiconsIcon
            icon={CheckIcon}
            className="pointer-events-none absolute size-3.5 text-primary-foreground"
            aria-hidden
          />
        ) : null}
      </span>
    </label>
  );
}
