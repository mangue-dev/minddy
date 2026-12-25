"use client";

import {
  createContext,
  useCallback,
  useContext,
  useId,
  useMemo,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
  type RefObject,
} from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { ImageViewer, heroThumbnailMotion } from "@/components/image-viewer";
import { previewNavigation } from "@/lib/preview-collection";

/** Marks an image that opens in the viewer, for its text's gallery. */
const GALLERY_IMAGE_ATTR = "data-markdown-preview";

/** Opens the gallery on an image; false when its text holds only that one. */
type OpenGallery = (image: HTMLImageElement) => boolean;

/** `openedId` is the layout id of the image the gallery's reader shows, while it is open. */
const MarkdownGalleryContext = createContext<{ show: OpenGallery; openedId: string | undefined } | null>(null);

/**
 * One text's images in one reader: an image of a pull request description,
 * a comment or a ticket opens it, and Previous and Next move through the
 * other images of the same text in their order. The images are read from the
 * text's element when one is opened, so the order is the one on screen. A
 * text with a single image keeps that image's own reader.
 */
export function MarkdownImageGallery({
  containerRef,
  children,
}: {
  containerRef: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  const groupId = useId();
  const [opened, setOpened] = useState<{
    images: { src: string; alt: string; layoutId: string | undefined }[];
    index: number;
    open: boolean;
  } | null>(null);
  const show = useCallback<OpenGallery>((image) => {
    const elements = [...(containerRef.current?.querySelectorAll<HTMLImageElement>(`img[${GALLERY_IMAGE_ATTR}]`) ?? [])];
    const index = elements.indexOf(image);
    if (elements.length < 2 || index < 0) return false;
    setOpened({
      images: elements.map((element) => ({
        src: element.getAttribute("src") ?? "",
        alt: element.alt,
        layoutId: element.dataset.heroThumbnail,
      })),
      index,
      open: true,
    });
    return true;
  }, [containerRef]);
  const current = opened ? opened.images[opened.index] : undefined;
  const navigation = opened
    ? previewNavigation(
        opened.images.map((_, index) => index),
        (index) => index === opened.index,
        (index) => setOpened({ ...opened, index }),
      )
    : undefined;
  const openedId = opened?.open ? current?.layoutId : undefined;
  const gallery = useMemo(() => ({ show, openedId }), [show, openedId]);
  // One group for the images and their reader, so an image finds its thumbnail.
  return (
    <LayoutGroup id={groupId}>
    <MarkdownGalleryContext.Provider value={gallery}>
      {children}
      {current ? (
        <ImageViewer
          src={current.src}
          alt={current.alt}
          label={current.alt || current.src.split("/").pop() || ""}
          open={opened?.open ?? false}
          layoutId={current.layoutId}
          navigation={navigation}
          onOpenChange={(open) => setOpened((state) => state && { ...state, open })}
        />
      ) : null}
    </MarkdownGalleryContext.Provider>
    </LayoutGroup>
  );
}

/**
 * Expand forge images in the shared reader, from the same authenticated source as their thumbnail.
 * With `onPreview`, the text that holds several images opens its own reader,
 * which moves through them, and this image only asks for it. `heroLayoutId`
 * then ties the image to that reader, and `previewOpen` says it shows there.
 */
export function MarkdownImage({
  previewable,
  onPreview,
  heroLayoutId,
  previewOpen = false,
  className,
  alt,
  ...props
}: ComponentPropsWithoutRef<"img"> & { previewable: boolean; onPreview?: () => void; heroLayoutId?: string; previewOpen?: boolean }) {
  const t = useTranslations("Resources");
  const gallery = useContext(MarkdownGalleryContext);
  const [ownOpen, setOpen] = useState(false);
  const canPreview = previewable && typeof props.src === "string" && !!props.src;
  const label = alt || t("preview");
  const show = (image: HTMLImageElement) => {
    if (onPreview) onPreview();
    else if (!gallery?.show(image)) setOpen(true);
  };
  // The opened image flies from its place in the text and back, like an image
  // in the notebook or a page.
  const heroId = useId();
  const reducedMotion = useReducedMotion();
  const layoutId = !canPreview || reducedMotion ? undefined : onPreview ? heroLayoutId : `markdown-image-${heroId}`;
  const open = onPreview ? previewOpen : ownOpen || (!!layoutId && gallery?.openedId === layoutId);

  return (
    // An image whose reader is shared belongs to that reader's group.
    <LayoutGroup id={onPreview || gallery ? undefined : heroId}>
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
        {...(canPreview && !onPreview ? { [GALLERY_IMAGE_ATTR]: "" } : {})}
        onClick={canPreview ? (event) => {
          event.preventDefault();
          event.stopPropagation();
          show(event.currentTarget);
        } : undefined}
        onKeyDown={canPreview ? (event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          event.stopPropagation();
          show(event.currentTarget);
        } : undefined}
      />
      {canPreview && !onPreview && (
        <ImageViewer src={props.src as string} alt={alt ?? ""} label={label} open={ownOpen} onOpenChange={setOpen} layoutId={layoutId} />
      )}
    </LayoutGroup>
  );
}
