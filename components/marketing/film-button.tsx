"use client";

import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import type { Film } from "./film-dialog";

const FilmDialog = dynamic(() => import("./film-dialog").then((module) => module.FilmDialog), { ssr: false });

/**
 * Opens the film over the page. A link to the file itself, so it also works
 * before hydration and in a new tab; the player loads on the first click.
 */
export function FilmButton({ film, className, children }: { film: Film; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <a
        href={film.src}
        className={className}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          setOpen(true);
        }}
      >
        {children}
      </a>
      {open && <FilmDialog film={film} onClose={() => setOpen(false)} />}
    </>
  );
}
