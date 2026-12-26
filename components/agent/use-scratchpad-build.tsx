"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { buildScratchpadPrompt } from "@/lib/scratchpad-prompt";
import { useBuildActions } from "./build-actions";
import { useCodeAgentLauncher, useNotebookCodeProject } from "./use-code-agent-launcher";

/** What a notebook gesture hands over: its Markdown, and how many tasks it moved to “In progress”. */
export interface ScratchpadNote {
  markdown: string;
  moved: number;
}

/**
 * The notebook's Agent actions (MIN-1206): the whole note from the header's
 * Agent button, or one section from the button by its title, sent to
 * minddy's code agent, opened in a connected app, or copied.
 *
 * `read` runs once per gesture, when the prompt is built: it starts the work
 * when the account starts work on copy (MIN-20) and returns the Markdown read
 * after that move, so the prompt carries the new markers. Null when there is
 * nothing to send. `close` closes the notebook before the assistant opens,
 * which flushes its autosave (scratchpad-editor.tsx).
 */
export function useScratchpadBuild({ read, section = false, close }: {
  read: () => ScratchpadNote | null;
  section?: boolean;
  close: () => void;
}) {
  const t = useTranslations("Scratchpad");
  const agent = useCodeAgentLauncher(useNotebookCodeProject(), close, { chooseProject: true });
  const moved = useRef(0);

  return useBuildActions({
    prompt: () => {
      const note = read();
      if (!note) {
        toast(t("emptyCopyToast"));
        return null;
      }
      moved.current = note.moved;
      return buildScratchpadPrompt(note.markdown, section ? { section: true } : undefined);
    },
    agent,
    copiedMessage: () => {
      const count = moved.current;
      if (section) return count > 0 ? t("copiedSectionMovedToast", { count }) : t("copiedSectionToast");
      return count > 0 ? t("copiedMovedToast", { count }) : t("copiedToast");
    },
    movedCount: () => moved.current,
  });
}
