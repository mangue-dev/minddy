import type { ReactNode } from "react";
import { TableOfContents, type ContentsSection } from "./table-of-contents";

/** The two columns under a long page's title: its contents, then its text. */
export function ContentsLayout({
  sections,
  label,
  children,
}: {
  sections: readonly ContentsSection[];
  /** The accessible name of the contents, and the phone fold's visible one. */
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-y-10 lg:grid-cols-[minmax(0,357fr)_minmax(0,819fr)] lg:gap-x-16">
      {/* The column stretches to the text's height, which is what lets the contents stick. */}
      <div>
        <TableOfContents sections={sections} label={label} />
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
