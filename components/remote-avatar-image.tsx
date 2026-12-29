"use client";

import { useCallback, type ComponentProps, type ReactElement } from "react";
import { Slot } from "radix-ui";
import { reportImageFailed, reportImageLoaded, useImageFailed } from "@/lib/image-retry";

/**
 * An avatar image served over the network. While it cannot be loaded,
 * `fallback` takes its place instead of the browser's broken-image icon, along
 * with the props a wrapping tooltip sets on its trigger.
 */
export function RemoteAvatarImage({
  src,
  alt,
  className,
  fallback,
  ref,
  ...props
}: Omit<ComponentProps<"img">, "src" | "onLoad" | "onError"> & {
  src: string;
  alt: string;
  /** Takes the forwarded props and `ref`, and carries its own style and name. */
  fallback: ReactElement;
}) {
  const failed = useImageFailed(src);
  const attach = useCallback(
    (image: HTMLImageElement | null) => {
      if (image) reportEarlyFailure(image, src);
      if (typeof ref === "function") return ref(image);
      if (ref) ref.current = image;
    },
    [ref, src],
  );
  if (failed) return <Slot.Root {...props} ref={ref}>{fallback}</Slot.Root>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      ref={attach}
      src={src}
      alt={alt}
      className={className}
      onLoad={() => reportImageLoaded(src)}
      onError={() => reportImageFailed(src)}
    />
  );
}

/** A server-rendered image can fail before React listens to it: no `onError`
    then. `decode()` settles it, since a drawing without intrinsic dimensions
    also reports a width of 0 in some browsers. */
function reportEarlyFailure(image: HTMLImageElement, src: string) {
  if (!image.complete || image.naturalWidth > 0) return;
  image.decode().catch(() => {
    if (image.isConnected && image.getAttribute("src") === src) reportImageFailed(src);
  });
}
