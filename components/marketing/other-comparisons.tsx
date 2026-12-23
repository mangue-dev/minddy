import type { ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";
import type { RelatedLink } from "@/lib/server/related-links";
import { HairlineList } from "./hairline-list";
import { TEXT } from "./landing-layout";

/** Where a comparison or a list sends its reader next: `children` (the other products), then one row per page. */
export async function OtherComparisons({ links, children }: { links: readonly RelatedLink[]; children?: ReactNode }) {
  const t = await getTranslations("ToolLists");
  return (
    <nav aria-labelledby="other-comparisons" className={cn(TEXT, "grid gap-7 pt-20 pb-8 lg:grid-cols-[minmax(0,520fr)_minmax(0,720fr)] lg:gap-0 lg:pt-36 lg:pb-16")}>
      <h2 id="other-comparisons" className="text-[32px] leading-[1.06] font-medium tracking-[-0.045em] text-balance lg:max-w-[7em] lg:text-[54px]">
        {t("otherLists")}
      </h2>
      <div>
        {children}
        {links.length > 0 && (
          <HairlineList className={cn(children && "mt-8 lg:mt-9")}>
            {links.map((link) => (
              <li key={link.path}>
                <Link
                  href={link.path}
                  className="group flex min-h-[72px] items-center justify-between gap-6 rounded-sm py-4 text-lg leading-snug font-medium tracking-[-0.02em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:text-[19px]"
                >
                  {link.title}
                  <HugeiconsIcon icon={ArrowRight01Icon} className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden />
                </Link>
              </li>
            ))}
          </HairlineList>
        )}
      </div>
    </nav>
  );
}
