import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { ChangelogFigure } from "@/components/changelog/figures";
import { BAND_TONES, type BandTone } from "@/components/marketing/card-tones";
import type { ChangelogFeatureSummary, ChangelogFigureName, ChangelogIllustration } from "@/lib/changelog-types";
import { cn } from "@/lib/utils";

/** One flat pastel per fragment, chosen so that a release never repeats one side by side. */
const TONES: Record<ChangelogFigureName, BandTone> = {
  invite: "lavender",
  "guest-comment": "sky",
  "model-tiers": "butter",
  "agent-conversation": "sage",
  commits: "sage",
  "mention-menu": "lavender",
  library: "sky",
  "numo-home": "butter",
  phone: "peach",
  "open-in-agent": "sage",
  database: "sky",
  "smart-fill": "lavender",
  "pr-comments": "sage",
  "mention-card": "sky",
  "live-page": "sky",
  search: "butter",
  routine: "peach",
  review: "sage",
  usage: "butter",
  objective: "lavender",
  tabs: "lavender",
  connections: "sky",
  relations: "peach",
  "code-agent": "lavender",
  computers: "sky",
  "self-host": "sage",
  "side-chat": "peach",
  "sub-agents": "sky",
};

/**
 * The illustration of a highlight: a real piece of the interface on a flat
 * pastel, cut by the panel's bottom edge. Decoration: the title and the text
 * beside it say what changed, so it is hidden from assistive tech and inert.
 */
export function HighlightPanel({ illustration, large = false }: {
  illustration: ChangelogIllustration;
  /** Beside its explanation, on a version page: taller, with the fragment enlarged to match. */
  large?: boolean;
}) {
  const tone = illustration.kind === "code" && Object.hasOwn(TONES, illustration.name)
    ? TONES[illustration.name as ChangelogFigureName] : "sage";
  return (
    <div aria-hidden inert className={cn("@container/panel h-[330px] overflow-hidden rounded-[28px] select-none sm:h-[400px]", BAND_TONES[tone], large && "@5xl:col-span-2 @5xl:h-[460px]")}>
      {illustration.kind === "image" ? (
        // eslint-disable-next-line @next/next/no-img-element -- release art lives on external hosts the image optimizer does not know
        <img src={illustration.url} width={illustration.width} height={illustration.height} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <div className={cn("h-full px-6 pt-9 sm:px-7 sm:pt-11 @xl/panel:px-18", large && "@2xl/panel:[zoom:1.2]")}>
          <ChangelogFigure name={illustration.name} />
        </div>
      )}
    </div>
  );
}

const CHEVRON = "mt-1.5 size-4.5 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none";

function HighlightTitle({ feature, chevron }: { feature: ChangelogFeatureSummary; chevron: string }) {
  return (
    <span className="mt-5 flex items-start justify-between gap-4 pr-1">
      <span>
        <span className="block text-xl leading-snug font-medium tracking-tight text-balance sm:text-[22px]">{feature.title}</span>
        <span className="mt-1 block max-w-md text-base leading-relaxed text-pretty text-muted-foreground">{feature.summary}</span>
      </span>
      <HugeiconsIcon icon={ArrowRight01Icon} className={cn(CHEVRON, chevron)} aria-hidden />
    </span>
  );
}

/** A highlight in the list of the public site: it leads to its explanation on the version's page. */
export function HighlightLink({ feature, href }: { feature: ChangelogFeatureSummary; href: string }) {
  return (
    <Link href={href} className="group block rounded-[28px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
      <HighlightPanel illustration={feature.illustration} />
      <HighlightTitle feature={feature} chevron="group-hover:translate-x-1" />
    </Link>
  );
}

/** A highlight in the app's window: its explanation opens in place. */
export function HighlightDisclosure({ feature }: { feature: ChangelogFeatureSummary }) {
  return (
    <details className="group">
      <summary className="block cursor-pointer list-none rounded-[28px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <HighlightPanel illustration={feature.illustration} />
        <HighlightTitle feature={feature} chevron="group-open:rotate-90" />
      </summary>
      <HighlightDetails feature={feature} className="mt-3 max-w-md" />
    </details>
  );
}

export function HighlightDetails({ feature, className }: { feature: ChangelogFeatureSummary; className?: string }) {
  return (
    <div className={cn("space-y-3 text-base leading-relaxed text-pretty text-muted-foreground", className)}>
      {feature.details.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
    </div>
  );
}
