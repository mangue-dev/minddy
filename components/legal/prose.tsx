import { Children, isValidElement, type ComponentProps, type ReactNode } from "react";
import { ContentsLayout } from "@/components/marketing/contents-layout";

/**
 * Layout primitives for legal pages (mentions, CGU, confidentiality,
 * cookies). Server-safe: no interactivity, these pages are pure text. The
 * Markdown export renders the same primitives (lib/server/legal-markdown.ts).
 */

export function LegalTitle({ title, updated }: { title: string; updated: string }) {
  return (
    <div className="mb-9 lg:mb-16">
      <h1 className="max-w-[1100px] text-[clamp(2.75rem,5.6vw,5rem)] leading-[1.03] font-medium tracking-[-0.05em] text-balance hyphens-auto lg:hyphens-manual">{title}</h1>
      <p className="mt-4 text-base tracking-[-0.008em] text-muted-foreground lg:mt-6 lg:text-lg">{updated}</p>
    </div>
  );
}

/**
 * A whole legal page: its title, then its contents beside its sections. The
 * contents list the `Section` children, so a section cannot be missing there.
 */
export function LegalDocument({
  title,
  updated,
  contentsLabel,
  children,
}: {
  title: string;
  updated: string;
  contentsLabel: string;
  children: ReactNode;
}) {
  const sections = Children.toArray(children).flatMap((child) =>
    isValidElement<ComponentProps<typeof Section>>(child) && child.type === Section
      ? [{ id: child.props.id, title: child.props.title }]
      : []);
  return (
    <>
      <LegalTitle title={title} updated={updated} />
      <ContentsLayout sections={sections} label={contentsLabel}>
        <div className="max-w-[758px] space-y-14 lg:space-y-20 lg:pt-3">{children}</div>
      </ContentsLayout>
    </>
  );
}

export function Section({
  id,
  title,
  children,
}: {
  /** The section's anchor, the same in every language so that a link survives a language change. */
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 space-y-4 lg:space-y-5">
      <h2 className="text-[26px] leading-[1.2] font-medium tracking-[-0.03em] text-balance lg:text-[34px]">{title}</h2>
      {children}
    </section>
  );
}

/** Current paragraph of legal pages. */
export function P({ children }: { children: ReactNode }) {
  return <p className={BODY}>{children}</p>;
}

const BODY = "text-[17px] leading-[1.65] tracking-[-0.007em] text-foreground/80 lg:text-[19px]";

/** Introductory text for a list. */
export function Intro({ children }: { children: ReactNode }) {
  return <p className={BODY}>{children}</p>;
}

export function List({ children }: { children: ReactNode }) {
  return (
    <ul className={`list-outside list-disc space-y-3 pl-6 marker:text-muted-foreground/70 ${BODY}`}>
      {children}
    </ul>
  );
}

/** “Term, then its definition” rows, used for data, legal bases and durations. */
export function TermList({ items }: { items: { term: string; desc: string }[] }) {
  return (
    <Rows>
      {items.map((item) => <Row key={item.term} label={item.term} value={item.desc} />)}
    </Rows>
  );
}

/** “Label / value” line, side by side on a wide screen and stacked on a phone. */
export function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid gap-y-1 border-b border-border py-5 text-[17px] leading-[1.6] tracking-[-0.008em] sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-x-10 lg:text-lg">
      <dt className="font-medium text-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-foreground/80">{value}</dd>
    </div>
  );
}

export function Rows({ children }: { children: ReactNode }) {
  return <dl className="border-t border-border">{children}</dl>;
}

/** External link to legal pages (subcontractors, CNIL, etc.). */
export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="text-foreground underline underline-offset-4 transition-colors hover:text-muted-foreground"
    >
      {children}
    </a>
  );
}

export function MailLink({ address }: { address: string }) {
  return (
    <a
      href={`mailto:${address}`}
      className="text-foreground underline underline-offset-4 transition-colors hover:text-muted-foreground"
    >
      {address}
    </a>
  );
}

/**
 * Table of cookies: name, purpose, duration, with a mandatory/optional label.
 * On a phone each row stacks, so nothing scrolls sideways; the explicit roles
 * keep it a table there, where `display` would otherwise take them away.
 */
export function CookieTable({
  caption,
  badge,
  description,
  headers,
  rows,
}: {
  caption: string;
  /** Omitted for local storage, which is not a consent category. */
  badge?: string;
  description: string;
  headers: { name: string; purpose: string; duration: string };
  rows: { name: string; purpose: string; duration: string }[];
}) {
  return (
    <div>
      <h3 className="text-xl leading-snug font-medium tracking-[-0.02em] lg:text-[23px]">{caption}</h3>
      {badge && <p className="mt-1.5 text-base font-medium text-primary">{badge}</p>}
      <div className="mt-2"><P>{description}</P></div>
      {/* Fixed widths: the three tables on the page align with each other. */}
      <table role="table" className="mt-5 block w-full border-collapse border-t border-border text-left tracking-[-0.007em] sm:table sm:table-fixed sm:border-t-0">
        <thead role="rowgroup" className="max-sm:sr-only">
          <tr role="row" className="border-b border-border text-[15px] text-muted-foreground">
            <th role="columnheader" scope="col" className="w-[30%] py-3 pr-5 font-normal">{headers.name}</th>
            <th role="columnheader" scope="col" className="w-[47%] py-3 pr-5 font-normal">{headers.purpose}</th>
            <th role="columnheader" scope="col" className="w-[23%] py-3 font-normal">{headers.duration}</th>
          </tr>
        </thead>
        <tbody role="rowgroup" className="block sm:table-row-group">
          {rows.map((row) => (
            <tr role="row" key={row.name} className="block border-b border-border py-5 sm:table-row">
              <td role="cell" className="block align-top [font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace] text-[15px] leading-[1.6] break-words sm:table-cell sm:py-5 sm:pr-5 sm:text-sm sm:leading-[1.8]">
                {row.name}
              </td>
              <td role="cell" className="mt-1 block align-top leading-[1.55] text-foreground/80 sm:table-cell sm:py-5 sm:pr-5 lg:text-[17px]">
                {row.purpose}
              </td>
              <td role="cell" className="mt-1 block align-top text-[15px] leading-[1.55] text-muted-foreground sm:table-cell sm:py-5 sm:text-base sm:text-foreground/80 lg:text-[17px]">{row.duration}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
