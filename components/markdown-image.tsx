"use client";

import { useId, useState, type ComponentPropsWithoutRef } from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { ImageViewer, heroThumbnailMotion } from "@/components/image-viewer";

/**
 * Expand forge images in the shared reader, from the same authenticated source as their thumbnail.
 * With `onPreview`, the text that holds several images opens its own reader,
 * which moves through them, and this image only asks for it.
 */
export function MarkdownImage({
  previewable,
  onPreview,
  className,
  alt,
  ...props
}: ComponentPropsWithoutRef<"img"> & { previewable: boolean; onPreview?: () => void }) {
  const t = useTranslations("Resources");
  const [ownOpen, setOpen] = useState(false);
  const open = onPreview ? false : ownOpen;
  const canPreview = previewable && typeof props.src === "string" && !!props.src;
  const label = alt || t("preview");
  const show = onPreview ?? (() => setOpen(true));
  // The opened image flies from its place in the text and back, like an image
  // in the notebook or a page.
  const heroId = useId();
  const reducedMotion = useReducedMotion();
  const layoutId = canPreview && !onPreview && !reducedMotion ? `markdown-image-${heroId}` : undefined;

  return (
    <LayoutGroup id={heroId}>
      <motion.img
        {...(props as Omit<ComponentPropsWithoutRef<typeof motion.img>, "alt">)}
        layoutId={layoutId}
        layoutDependency={open}
        {...heroThumbnailMotion(open, reducedMotion, layoutId)}
        alt={alt ?? ""}
        loading="lazy"
        className={cn("inline-block max-w-full", canPreview && "cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}
        role={canPreview ? "button" : undefined}
        tabIndex={canPreview ? 0 : undefined}
        aria-label={canPreview ? `${t("preview")}: ${label}` : undefined}
        onClick={canPreview ? (event) => {
          event.preventDefault();
          event.stopPropagation();
          show();
        } : undefined}
        onKeyDown={canPreview ? (event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          event.stopPropagation();
          show();
        } : undefined}
      />
      {canPreview && !onPreview && (
        <ImageViewer src={props.src as string} alt={alt ?? ""} label={label} open={open} onOpenChange={setOpen} layoutId={layoutId} />
      )}
    </LayoutGroup>
  );
}
