"use client";

import { createContext, useContext, useMemo, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Image01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icon";
import { ImageViewer } from "@/components/image-viewer";
import { MarkdownImage } from "@/components/markdown-image";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { SafeMarkdownImg } from "@/components/safe-markdown-image";
import { citedImageIndex, type CitedImageRef } from "@/lib/markdown-cited-images";
import { previewNavigation } from "@/lib/preview-collection";

/**
 * The local images one answer cites, by marker index (MIN-1203). A context
 * rather than a closure in the renderer's components: the Markdown renderer
 * only re-renders when its text changes, and a context reaches its images
 * all the same.
 */
interface CitedImages {
  refs: readonly CitedImageRef[];
  open(index: number): void;
}

const CitedImagesContext = createContext<CitedImages | null>(null);

/**
 * Holds the answer's images and its one reader: an image opens it, and
 * Previous and Next move through the answer's other previews in their order.
 */
export function CitedImagesProvider({ refs, children }: { refs: readonly CitedImageRef[]; children: ReactNode }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const value = useMemo(() => ({ refs, open: setOpenIndex }), [refs]);
  const opened = openIndex === null ? null : refs[openIndex]?.image ?? null;
  const previewed = refs.flatMap((ref, index) => (ref.image ? [index] : []));
  const navigation = openIndex === null
    ? undefined
    : previewNavigation(previewed, (index) => index === openIndex, setOpenIndex);
  const label = openIndex === null ? "" : refs[openIndex]?.alt || opened?.name || "";
  return (
    <CitedImagesContext.Provider value={value}>
      {children}
      {opened ? (
        <ImageViewer
          src={opened.preview}
          alt={label}
          label={label}
          open
          navigation={navigation}
          onOpenChange={(open) => { if (!open) setOpenIndex(null); }}
        />
      ) : null}
    </CitedImagesContext.Provider>
  );
}

/** An image in an answer: a cited local image as its preview or its name, any other as usual. */
export function CitedMarkdownImg(props: ComponentPropsWithoutRef<"img"> & { node?: unknown }) {
  const cited = useContext(CitedImagesContext);
  const index = citedImageIndex(props.src);
  const ref = index === undefined ? undefined : cited?.refs[index];
  if (index === undefined) return <SafeMarkdownImg {...props} />;
  if (!ref || !cited) return null;
  return <CitedImage reference={ref} onPreview={() => cited.open(index)} />;
}

function CitedImage({ reference, onPreview }: { reference: CitedImageRef; onPreview: () => void }) {
  const t = useTranslations("Assistant");
  const { image, name, alt } = reference;
  if (!image) {
    // Never the address itself: the name says which file, the path stays on the disk.
    return (
      <AppTooltip label={t("citedImageUnavailable", { name })}>
        <span
          className="inline-flex max-w-full items-center gap-1 rounded-md bg-surface-sunken px-1.5 py-0.5 align-middle text-xs text-muted-foreground"
          role="img"
          aria-label={t("citedImageUnavailable", { name })}
        >
          <AppIcon icon={Image01Icon} className="size-3.5 shrink-0" aria-hidden />
          <span className="min-w-0 truncate" aria-hidden>{name}</span>
        </span>
      </AppTooltip>
    );
  }
  return (
    <MarkdownImage
      previewable
      onPreview={onPreview}
      src={image.preview}
      alt={alt || image.name}
      width={image.width}
      height={image.height}
      className="h-auto max-h-80 w-auto rounded-md border border-border"
    />
  );
}
