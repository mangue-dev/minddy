"use client";

import { useEffect, useState } from "react";
import type { Editor } from "@tiptap/core";
import { pullRequestLinks, pullRequestLinkStatesKey } from "@/components/markdown-link-mark";
import { useMentionHoverAvailable } from "@/components/mention-hover";
import { usePullRequestLinkStates } from "@/lib/use-pull-request-link";

/** A link being typed is read once the typing pauses. */
const SETTLE_MS = 400;

const sameLinks = (left: readonly string[], right: readonly string[]) =>
  left.length === right.length && left.every((href, index) => href === right[index]);

/**
 * Gives the links of an editor to pull requests minddy holds the icon of their
 * state, as links rendered from Markdown have (components/markdown-link.tsx).
 * In the signed-in app only: elsewhere no pull request can be read.
 */
export function EditorPullRequestLinks({ editor }: { editor: Editor | null }) {
  const available = useMentionHoverAvailable();
  return available && editor ? <PullRequestLinkIcons editor={editor} /> : null;
}

function PullRequestLinkIcons({ editor }: { editor: Editor }) {
  const [hrefs, setHrefs] = useState<string[]>([]);
  const states = usePullRequestLinkStates(hrefs);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const read = () => {
      if (editor.isDestroyed) return;
      const next = pullRequestLinks(editor.state.doc);
      setHrefs((current) => (sameLinks(current, next) ? current : next));
    };
    const onTransaction = ({ transaction }: { transaction: { docChanged: boolean } }) => {
      if (!transaction.docChanged) return;
      clearTimeout(timer);
      timer = setTimeout(read, SETTLE_MS);
    };
    read();
    // `transaction`, not `update`: a document loaded without announcing itself counts too.
    editor.on("transaction", onTransaction);
    return () => {
      clearTimeout(timer);
      editor.off("transaction", onTransaction);
    };
  }, [editor]);

  useEffect(() => {
    const show = () => {
      if (editor.isDestroyed) return;
      const shown = pullRequestLinkStatesKey.getState(editor.state)?.states;
      if (!shown || (shown.size === 0 && states.size === 0)) return;
      editor.view.dispatch(editor.state.tr.setMeta(pullRequestLinkStatesKey, states).setMeta("addToHistory", false));
    };
    // The view exists once the editor is created; reading it earlier throws.
    if (editor.isInitialized) {
      show();
      return;
    }
    editor.on("create", show);
    return () => { editor.off("create", show); };
  }, [editor, states]);

  return null;
}
