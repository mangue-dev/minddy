import { HugeiconsIcon } from "@hugeicons/react";
import { LinkSquare01Icon } from "@hugeicons/core-free-icons";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CARD_TONES } from "@/components/marketing/card-tones";
import { CopyButton } from "@/components/marketing/copy-button";
import { PlatformDownloadLink } from "@/components/marketing/platform-download-link";
import { COMMAND_MENU_SHORTCUT_TEXT, type ImportGuide } from "@/lib/import-guides";

/**
 * The export steps of a competitor's own tool, on its comparison page and on
 * the lists of its alternatives (MIN-1136). The first two steps are the
 * onboarding import guide's, so the page and the project wizard describe the
 * same export; the last one replaces the wizard's "drop the file below" with
 * where the file goes in minddy. `className` sets the section's spacing, which
 * depends on the section above it. Without `downloadHref` the card has no
 * button, for a page whose next section already offers the download.
 */
export async function ImportSection({ guide, downloadHref, className }: { guide: ImportGuide; downloadHref?: string; className?: string }) {
  const [t, to, tCommon] = await Promise.all([
    getTranslations("Alternatives"),
    getTranslations("Onboarding"),
    getTranslations("Common"),
  ]);
  const shortcut = COMMAND_MENU_SHORTCUT_TEXT;
  return (
    <section id="import" className={cn("scroll-mt-24 px-4 sm:px-6", className)}>
      <div className={cn("mx-auto grid max-w-6xl gap-8 rounded-2xl p-6 sm:p-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]", CARD_TONES.peach)}>
        <div className="flex min-w-0 flex-col items-start">
          <h2 className="text-3xl leading-tight font-medium tracking-[-0.035em] text-balance sm:text-4xl">{t("importTitle", { name: guide.label })}</h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed opacity-80">{t("importBody")}</p>
          {downloadHref && <Button asChild size="lg" className="mt-7 rounded-full"><PlatformDownloadLink href={downloadHref} location="comparison" /></Button>}
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <ol className="ml-5 flex list-decimal flex-col gap-3 text-sm leading-relaxed marker:opacity-60">
            <li>{to(`importGuide_${guide.id}_1`, { shortcut })}</li>
            <li>{to(`importGuide_${guide.id}_2`, { shortcut })}</li>
            <li>{t("importStepFile", { guide: guide.id })}</li>
          </ol>
          {guide.command && (
            <div className="flex min-w-0 flex-col items-start gap-3">
              <pre tabIndex={0} role="region" aria-label={t("importCommandLabel", { name: guide.label })}
                className="w-full min-w-0 overflow-x-auto overscroll-x-contain rounded-xl bg-background/50 p-4 font-mono text-xs leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                <code>{guide.command}</code>
              </pre>
              <CopyButton text={guide.command} label={to("importCopyCommand")} copiedLabel={tCommon("copied")} failedLabel={tCommon("copyFailed")}
                className="min-h-11 rounded-full border-current/15 bg-background/65 px-4 text-current hover:bg-background/90 hover:text-current" />
            </div>
          )}
          {guide.docUrl && (
            <a href={guide.docUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-sm text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current">
              {to("importGuideDoc", { name: guide.label })}<HugeiconsIcon icon={LinkSquare01Icon} className="size-3.5" aria-hidden />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
