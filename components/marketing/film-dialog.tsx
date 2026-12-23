"use client";

import { Dialog } from "radix-ui";
import { CloseButton } from "@/components/ui/close-button";
import { FilmPlayer, type FilmPlayerLabels } from "./film-player";

export type Film = {
  src: string;
  poster: string;
  captions: string;
  language: string;
  captionsLabel: string;
  seconds: number;
  title: string;
  labels: FilmPlayerLabels;
};

/**
 * The film over the page. Its own dialog rather than the app's (`DialogContent`
 * has a header, a padding and a phone sheet): the picture is the whole window.
 */
export function FilmDialog({ film, onClose }: { film: Film; onClose: () => void }) {
  const { title, ...player } = film;
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/80 motion-safe:animate-in motion-safe:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-1/2 left-1/2 z-50 w-[min(calc(100vw-1.5rem),calc((100dvh-8rem)*16/9),72rem)] -translate-x-1/2 -translate-y-1/2 outline-none motion-safe:animate-in motion-safe:fade-in-0"
        >
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          <Dialog.Close asChild>
            <CloseButton className="absolute -top-12 right-0 bg-background text-foreground" />
          </Dialog.Close>
          <FilmPlayer {...player} captionsOn={false} autoStart />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
