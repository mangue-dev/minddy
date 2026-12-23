import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { MinddyLogo } from "@/components/minddy-logo";
import { StatusIndicator } from "@/components/issue-indicators";
import { cn } from "@/lib/utils";
import { BAND_TONES } from "./card-tones";
import { WIDE } from "./landing-layout";

/** Real issues of minddy's own project, with the status each one has there. */
const ISSUES = {
  backlog: [1255, 1263],
  done: [1246, 1253, 1249, 1132],
} as const;

/** Who makes minddy, and what is on the board that makes it. */
export async function SectionMaker() {
  const [t, tStatus] = await Promise.all([getTranslations("LandingPage"), getTranslations("Status")]);
  return (
    <section aria-labelledby="maker-title" className={cn(WIDE, "pt-24 lg:pt-32")}>
      <div className={cn("grid overflow-hidden rounded-[28px] lg:h-[600px] lg:grid-cols-[minmax(0,700fr)_minmax(0,660fr)] lg:rounded-[40px]", BAND_TONES.butter)}>
        <div className="p-6 pb-9 lg:self-center lg:py-0 lg:pr-10 lg:pl-15">
          <h2 id="maker-title" className="text-[28px] leading-[1.12] font-medium tracking-[-0.04em] text-balance text-foreground lg:text-[clamp(2.75rem,3.9vw,3.5rem)] lg:leading-[1.07] lg:tracking-[-0.05em]">{t("maker_title")}</h2>
          <p className="mt-2.5 max-w-[470px] text-base leading-normal font-medium text-pretty lg:mt-7 lg:text-xl">{t("maker_body")}</p>
          <div className="mt-8 text-base lg:mt-10 lg:text-lg">
            <p className="flex items-center gap-2 font-medium text-foreground">
              <Image src="/marketing/clement-guerin.webp" alt="" width={28} height={28} unoptimized className="size-7 rounded-full bg-white" />
              Clément Guérin
            </p>
            <p className="mt-1 text-base">{t("maker_role")}</p>
          </div>
        </div>
        <div className="ml-5 overflow-hidden rounded-tl-[20px] bg-background px-4 pt-6 text-foreground max-lg:h-[420px] lg:mt-[72px] lg:ml-0 lg:px-8 lg:pt-7 lg:pr-0">
          <p className="flex items-center gap-2.5 text-lg font-medium tracking-[-0.02em]"><MinddyLogo className="size-[22px]" />minddy</p>
          {(["backlog", "done"] as const).map((status) => (
            <div key={status} className="mt-6">
              <h3 className="border-b border-border pb-3 text-sm font-medium text-muted-foreground">{tStatus(status)}</h3>
              <ul className="divide-y divide-border">
                {ISSUES[status].map((number) => (
                  <li key={number} className="flex h-[54px] items-center gap-3 text-base whitespace-nowrap">
                    <StatusIndicator status={status} className="size-[18px] shrink-0" />
                    <span className="w-[76px] shrink-0 text-sm text-muted-foreground max-lg:hidden">MIN-{number}</span>
                    {t(`maker_issue${number}`)}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
