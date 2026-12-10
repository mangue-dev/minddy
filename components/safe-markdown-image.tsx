"use client";

import type { ComponentPropsWithoutRef } from "react";
import { MARKDOWN_LINK_CLASS } from "@/lib/markdown-link";
import { isAutoloadImageSrc } from "@/lib/markdown-image-source";

/**
 * A Markdown image from text a person in the project did not write: a Numo
 * answer, a public board post or comment. Images minddy serves display as
 * usual; any other address becomes a link, so reading the text never sends a
 * request to a server its author chose (MIN-1106). A plain image, as Numo's
 * renderer drew it before: this module reaches the public manual, whose
 * client catalog does not carry the image viewer's messages.
 */
export function SafeMarkdownImg({
  node: _node,
  src,
  alt,
  ...props
}: ComponentPropsWithoutRef<"img"> & { node?: unknown }) {
  if (isAutoloadImageSrc(src)) {
    // eslint-disable-next-line @next/next/no-img-element -- the address is minddy's own or inline; the optimizer adds nothing here.
    return <img {...props} src={src} alt={alt ?? ""} loading="lazy" className="max-w-full rounded-md" />;
  }
  if (typeof src !== "string" || !/^https?:\/\//i.test(src)) {
    return alt ? <span>{alt}</span> : null;
  }
  return (
    <a href={src} target="_blank" rel="noopener noreferrer nofollow" className={MARKDOWN_LINK_CLASS}>
      {alt || src}
    </a>
  );
}
