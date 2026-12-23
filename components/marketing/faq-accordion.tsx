import type { ReactNode } from "react";

/**
 * FAQ list of the public pages, built from `<details name="faq">` items: one
 * answer open at a time (the first one to begin with), no client JavaScript,
 * and closed answers stay reachable by find-in-page and text-fragment links
 * (the browser opens the matching item), which a hidden accordion panel is
 * not. The open/close height animation lives in `app/globals.css`
 * (`.faq-accordion`).
 *
 * `summary` holds plain text, not a heading: some screen readers expose it as
 * a button and drop a heading inside it.
 */
export function FaqAccordion({
  items,
  footer,
}: {
  items: ReadonlyArray<{ key: string; question: string; answer: string }>;
  /** Rendered after the items: the ask box (MIN-590). */
  footer?: ReactNode;
}) {
  return (
    <div className="faq-accordion flex w-full flex-col">
      {items.map((item, index) => (
        <details key={item.key} name="faq" open={index === 0} className="border-b border-border first:border-t">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-6 rounded-lg py-6 text-left text-lg leading-snug font-medium tracking-[-0.02em] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:text-xl [&::-webkit-details-marker]:hidden">
            {item.question}
            {/* A plus that loses its upright once the answer shows. */}
            <span aria-hidden className="relative mt-1 mr-1 size-4 shrink-0 text-muted-foreground lg:mt-1.5">
              <span className="absolute top-1/2 h-px w-full bg-current" />
              <span className="faq-accordion-mark absolute left-1/2 h-full w-px bg-current" />
            </span>
          </summary>
          <p className="max-w-[640px] pb-7 text-base leading-relaxed text-pretty text-muted-foreground lg:text-[17px] lg:leading-[1.55]">{item.answer}</p>
        </details>
      ))}
      {footer}
    </div>
  );
}
