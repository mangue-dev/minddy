"use client";

import { useState, type FormEvent } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUp02Icon } from "@hugeicons/core-free-icons";
import { MAX_QUESTION_CHARS } from "@/lib/faq-question-limits";

/** The pages that carry a FAQ section, mirroring `FAQ_SECTIONS` on the server. */
export type FaqAskSection = "landing" | "pricing" | "mcp" | "selfHosting";

export interface FaqAskStrings {
  placeholder: string;
  submitAria: string;
  loading: string;
  error: string;
}

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "answered"; answer: string }
  | { kind: "failed" };

/**
 * The question box under a FAQ (MIN-590): one field, and the answer written
 * under it like the accordion's own. The strings cross as props, not through
 * `useTranslations`: this is a marketing page, and the public browser feed
 * carries only the whitelisted namespaces (`lib/public-client-messages.ts`),
 * the same envelope as the dictation demo.
 */
export function FaqAsk({
  section,
  locale,
  strings,
}: {
  section: FaqAskSection;
  locale: string;
  strings: FaqAskStrings;
}) {
  const [question, setQuestion] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const ask = async (event: FormEvent) => {
    event.preventDefault();
    const asked = question.trim();
    if (!asked || status.kind === "loading") return;
    setStatus({ kind: "loading" });
    try {
      const res = await fetch("/api/faq/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: asked, section, locale }),
      });
      const data = (await res.json().catch(() => null)) as
        | { answer?: string }
        | null;
      if (res.ok && typeof data?.answer === "string" && data.answer) {
        setStatus({ kind: "answered", answer: data.answer });
        setQuestion("");
      } else {
        setStatus({ kind: "failed" });
      }
    } catch {
      setStatus({ kind: "failed" });
    }
  };

  const note = "px-6 pt-5 text-base leading-relaxed text-pretty lg:text-[17px]";
  return (
    <div data-slot="faq-ask" className="mt-7">
      <form
        onSubmit={(event) => void ask(event)}
        className="flex h-[60px] items-center gap-3 rounded-full bg-control pr-2.5 pl-6 focus-within:ring-3 focus-within:ring-ring/50"
      >
        <input
          value={question}
          placeholder={strings.placeholder}
          aria-label={strings.placeholder}
          maxLength={MAX_QUESTION_CHARS}
          autoComplete="off"
          enterKeyHint="send"
          disabled={status.kind === "loading"}
          className="h-full min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-50 lg:text-[17px]"
          onChange={(event) => setQuestion(event.target.value)}
        />
        <button
          type="submit"
          aria-label={strings.submitAria}
          disabled={status.kind === "loading"}
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-foreground text-background transition-colors hover:bg-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
        >
          <HugeiconsIcon icon={ArrowUp02Icon} className="size-[18px]" aria-hidden />
        </button>
      </form>
      <div aria-live="polite">
        {status.kind === "loading" ? <p className={`${note} text-muted-foreground`}>{strings.loading}</p> : null}
        {status.kind === "answered" ? <p className={`${note} text-muted-foreground`}>{status.answer}</p> : null}
        {status.kind === "failed" ? <p role="alert" className={`${note} text-destructive`}>{strings.error}</p> : null}
      </div>
    </div>
  );
}
