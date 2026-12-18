"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Download01Icon } from "@hugeicons/core-free-icons";
import { fileDownloadHref } from "@/lib/page-files";

/**
 * A stored video in rendered Markdown, a comment for instance (MIN-1209): the
 * browser's own player, never started by itself. A file the browser cannot
 * decode falls back to the link it was written as, with Download.
 */
export function MarkdownVideo({ src, name }: { src: string; name: string }) {
  const t = useTranslations("Pages");
  const [unplayable, setUnplayable] = useState(false);
  const label = name.trim() || t("blockVideo");
  if (unplayable) {
    return (
      <a
        href={fileDownloadHref(src) ?? src}
        download={label}
        className="inline-flex items-center gap-1 underline underline-offset-2"
        aria-label={`${label}: ${t("videoUnplayable")}`}
      >
        <HugeiconsIcon icon={Download01Icon} className="size-3.5" />
        {label}
      </a>
    );
  }
  return (
    <video
      src={src}
      controls
      playsInline
      preload="metadata"
      aria-label={label}
      onError={() => setUnplayable(true)}
      className="my-2 block max-h-[60vh] w-full rounded-md"
    />
  );
}
