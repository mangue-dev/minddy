"use client";

import { useId } from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { ImageViewer, heroThumbnailMotion, useSharedReader } from "@/components/image-viewer";
import { AppTooltip } from "@/components/ui/app-tooltip";
import type { CodeImage } from "@/lib/code-agent/events";
import { previewNavigation } from "@/lib/preview-collection";

/** How many thumbnails a line shows before its counter. */
const VISIBLE = 4;

/**
 * A thumbnail keeps the image's shape at the line's height, between a narrow
 * portrait and a wide screenshot; past that it crops.
 */
function thumbnailRatio(image: CodeImage): number {
  if (!image.width || !image.height) return 1;
  return Math.min(2, Math.max(2 / 3, image.width / image.height));
}

/**
 * The images a tool call read, as thumbnails at the right end of its
 * line, aligned from one line to the next (MIN-1203). Each flies into the reader, which moves through the call's images;
 * past the first few, a counter says how many more there are.
 */
export function CodeImageStrip({ images, more = 0 }: { images: readonly CodeImage[]; more?: number }) {
  const t = useTranslations("CodeAgent");
  const id = useId();
  const reducedMotion = useReducedMotion();
  const { key: shownIndex, open, show, onOpenChange } = useSharedReader<number>();
  if (images.length === 0 && more === 0) return null;
  const shown = images.slice(0, VISIBLE);
  const hidden = images.length - shown.length;
  const extra = hidden + more;
  // An image under the counter has no thumbnail to fly from.
  const layoutIdOf = (index: number) => (reducedMotion || index >= VISIBLE ? undefined : `code-image-${id}-${index}`);
  const opened = shownIndex === null ? null : images[shownIndex] ?? null;
  const indexes = images.map((_, index) => index);
  const navigation = shownIndex === null
    ? undefined
    : previewNavigation(indexes, (index) => index === shownIndex, show);

  return (
    <LayoutGroup id={id}>
    <span className="ml-auto flex shrink-0 items-center gap-1">
      {shown.map((image, index) => (
        <AppTooltip key={`${index}:${image.name}`} label={image.name}>
          <button
            type="button"
            onClick={() => show(index)}
            aria-label={t("imageOpen", { name: image.name })}
            style={{ aspectRatio: thumbnailRatio(image) }}
            className="h-6 shrink-0 cursor-zoom-in overflow-hidden rounded-[5px] border border-border bg-surface-sunken outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <motion.img src={image.preview} alt="" className="size-full object-cover"
              layoutId={layoutIdOf(index)} layoutDependency={open && shownIndex === index}
              {...heroThumbnailMotion(open && shownIndex === index, reducedMotion, layoutIdOf(index))} />
          </button>
        </AppTooltip>
      ))}
      {extra > 0 ? (
        hidden > 0 ? (
          <button
            type="button"
            onClick={() => show(VISIBLE)}
            aria-label={t("imagesMore", { count: extra })}
            className="rounded-[5px] px-1 text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            +{extra}
          </button>
        ) : (
          <AppTooltip label={t("imagesNotPreviewed", { count: extra })}>
            <span className="px-1 text-xs text-muted-foreground" aria-label={t("imagesNotPreviewed", { count: extra })}>
              +{extra}
            </span>
          </AppTooltip>
        )
      ) : null}
      {opened ? (
        <ImageViewer
          src={opened.preview}
          alt={opened.name}
          label={opened.name}
          open={open}
          layoutId={shownIndex === null ? undefined : layoutIdOf(shownIndex)}
          navigation={navigation}
          onOpenChange={onOpenChange}
        />
      ) : null}
    </span>
    </LayoutGroup>
  );
}
