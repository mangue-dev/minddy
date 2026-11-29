"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ReloadIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";

/**
 * The frame every tutorial figure is drawn in. The drawing is decorative (the
 * tutorial's two sentences say what it shows), so it is hidden from assistive
 * technology and takes no pointer; the replay button sits above it.
 */
export function FigureStage({
  canReplay,
  onReplay,
  children,
}: {
  canReplay: boolean;
  onReplay: () => void;
  children: ReactNode;
}) {
  const t = useTranslations("Tutorials");
  return (
    <>
      <div
        aria-hidden
        className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 select-none [&_*]:pointer-events-none"
      >
        {children}
      </div>
      {canReplay && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("replay")}
          onClick={onReplay}
          className="absolute top-1 right-1 size-7 rounded-full bg-transparent text-muted-foreground"
        >
          <HugeiconsIcon icon={ReloadIcon} className="size-3.5" />
        </Button>
      )}
    </>
  );
}

/** An issue card of the board, at the size a tutorial frame holds. */
export function FigureCard({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`w-[17rem] rounded-2xl bg-background text-sm ${className ?? ""}`}>{children}</div>
  );
}
