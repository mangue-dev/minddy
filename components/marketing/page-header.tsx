import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "@/lib/utils";

/** The link above a page title that leads up to the page it belongs to. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="mb-7 -ml-1 inline-flex min-h-11 items-center gap-1.5 rounded-full pr-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" aria-hidden />
      {children}
    </Link>
  );
}

/**
 * How every public page opens: the title and its sentence on the left edge of
 * the content, then the page's own actions (`children`).
 */
export function PageHeader({
  title,
  description,
  back,
  children,
  className,
}: {
  title: string;
  description: string;
  back?: { href: string; label: string };
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("max-w-5xl", className)}>
      {back && <BackLink href={back.href}>{back.label}</BackLink>}
      <h1 className="text-[clamp(2.5rem,5.8vw,5rem)] leading-[1.06] font-medium tracking-[-0.055em] text-balance">{title}</h1>
      <p className="mt-7 max-w-2xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">{description}</p>
      {children}
    </header>
  );
}
