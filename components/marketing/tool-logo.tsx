import { siGithub, siJira, siLinear, siNotion, siOpenproject, siPlane, siShortcut } from "simple-icons";
import { MinddyLogo } from "@/components/minddy-logo";
import { cn } from "@/lib/utils";

/** The marks of the compared products, by comparison slug. Taiga publishes none we can reuse. */
const MARKS: Partial<Record<string, { path: string }>> = {
  "github-issues": siGithub,
  jira: siJira,
  linear: siLinear,
  notion: siNotion,
  openproject: siOpenproject,
  plane: siPlane,
  shortcut: siShortcut,
};

/**
 * A product's mark in the color of its text, next to its name. A product
 * without a mark gets its initial, so the stacked rows of a phone still say
 * whose cell is whose.
 */
export function ToolLogo({ slug, name, className }: { slug: string; name: string; className?: string }) {
  if (slug === "minddy") return <span aria-hidden className="inline-flex shrink-0"><MinddyLogo className={cn("h-auto", className)} /></span>;
  const mark = MARKS[slug];
  if (!mark) {
    return (
      <span aria-hidden className={cn("@container inline-flex shrink-0 items-center justify-center rounded-full bg-current", className)}>
        <span className="text-[62cqw] leading-none font-semibold text-background">{name.charAt(0)}</span>
      </span>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden focusable="false" className={cn("shrink-0 fill-current", className)}>
      <path d={mark.path} />
    </svg>
  );
}
