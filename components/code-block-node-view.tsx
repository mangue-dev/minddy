"use client";

import { useMemo } from "react";
import { useEditorEditable } from "@/components/editor/use-editor-editable";
import type { AnyExtension, NodeViewRenderer } from "@tiptap/core";
import { Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { DecorationSet, EditorView } from "@tiptap/pm/view";
import {
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  useEditorState,
  type NodeViewProps,
} from "@tiptap/react";
import { useTranslations } from "next-intl";
import { withCodeBlockNodeView, type CodeBlockLowlight } from "@/components/code-block-lowlight";
import {
  codeLanguageLabel,
  currentCodeLanguageCatalog,
  loadFullCodeLanguageCatalog,
  localizedCodeLanguageOptions,
  subscribeToFullCatalog,
  useCodeLanguageCatalog,
} from "@/components/code-block-language-catalog";
import { SearchSelect } from "@/components/search-select";
import {
  CodeBlockLanguageTrigger,
  CodeBlockSurface,
} from "@/components/code-block-surface";
import { useDiagramBlock } from "@/components/mermaid-diagram";

/** A searchable language picker and copy control for live TipTap code blocks. */
export function CodeBlockView({ node, editor, getPos, updateAttributes }: NodeViewProps) {
  const editable = useEditorEditable(editor);
  const t = useTranslations("Common");
  const language = typeof node.attrs.language === "string" ? node.attrs.language : "";
  // The common grammars until the complete catalog is loaded: on a language
  // that is not common, or when the picker opens.
  const { options } = useCodeLanguageCatalog(language || undefined);
  const plainText = t("codePlainText");
  const localizedOptions = useMemo(() => localizedCodeLanguageOptions(options, plainText), [options, plainText]);

  // The cursor in the code: a diagram would hide what is being typed.
  const editing = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      if (!current || current.isDestroyed || !current.isEditable || !current.isFocused) return false;
      const { selection } = current.state;
      const pos = getPos();
      return selection instanceof TextSelection && typeof pos === "number"
        && selection.from > pos && selection.to < pos + node.nodeSize;
    },
  });
  const diagram = useDiagramBlock({
    code: node.textContent,
    language,
    editing: editing ?? false,
    // The cursor leaves the code it would otherwise keep on screen: the block
    // is selected as a whole, like an image.
    onShowDiagram: () => {
      const pos = getPos();
      if (editing && typeof pos === "number") editor.commands.setNodeSelection(pos);
    },
  });

  return (
    <NodeViewWrapper as="div">
      <CodeBlockSurface
        code={node.textContent}
        diagram={diagram}
        languageControl={
          <SearchSelect
            value={language || null}
            onChange={(value) => updateAttributes({ language: value || null })}
            onOpenChange={(open) => {
              if (open) void loadFullCodeLanguageCatalog().catch(() => undefined);
            }}
            options={localizedOptions}
            searchPlaceholder={t("codeLanguageSearch")}
            emptyText={t("codeLanguageEmpty")}
            contentClassName="w-80 max-w-[calc(100vw-2rem)]"
            trigger={
              <CodeBlockLanguageTrigger
                label={codeLanguageLabel(options, language, plainText)}
                disabled={!editable}
              />
            }
          />
        }
      >
        <NodeViewContent<"code"> as="code" />
      </CodeBlockSurface>
    </NodeViewWrapper>
  );
}

/**
 * Events in the block's header (language picker, wrap, copy, expand) are the
 * header's own. Tiptap keeps an event from ProseMirror only when it lands on
 * the `BUTTON` itself: a click on the label or the chevron inside it went to
 * ProseMirror, which moved the selection and focus into the code, and the
 * language menu, losing focus, closed as soon as it opened (MIN-728).
 */
export function stopCodeBlockChromeEvent({ event }: { event: Event }): boolean {
  const target = event.target as Element | null;
  if (!target || typeof target.closest !== "function") return false;
  if (event.type.startsWith("drag") || event.type === "drop") return false;
  return target.closest(".code-block-node-header") !== null;
}

export function codeBlockNodeView(): NodeViewRenderer {
  return ReactNodeViewRenderer(CodeBlockView, {
    stopEvent: stopCodeBlockChromeEvent,
  }) as unknown as NodeViewRenderer;
}

/* ── Highlighting before the complete catalog is loaded (MIN-910) ──────────
 * Every highlight.js grammar weighs ~240 KB gzip, and every Page paid for it
 * on its first load. The editor now starts with the 37 common grammars the
 * read-only views use. A block in another language shows plain text while
 * the rest loads, then takes its colors; the content is never touched. */

const PLAIN_TEXT = (value: string) => ({ type: "root" as const, children: [{ type: "text" as const, value }] });

/** The highlighter the lowlight plugin calls: it reads whichever catalog is
    loaded on each pass. */
const editorHighlighter = {
  highlight(language: string, value: string, options?: unknown) {
    const { catalog } = currentCodeLanguageCatalog();
    if (catalog.highlighter.registered(language)) {
      return catalog.highlighter.highlight(language, value, options as never);
    }
    void loadFullCodeLanguageCatalog().catch(() => undefined);
    return PLAIN_TEXT(value);
  },
  highlightAuto(value: string, options?: unknown) {
    return currentCodeLanguageCatalog().catalog.highlighter.highlightAuto(value, options as never);
  },
  listLanguages() {
    return currentCodeLanguageCatalog().catalog.highlighter.listLanguages();
  },
  // Until every grammar is known, a language may still be one of them: the
  // plugin then asks `highlight`, which shows it plain, rather than guessing
  // its colors with `highlightAuto`.
  registered(language: string) {
    const { catalog, full } = currentCodeLanguageCatalog();
    return !full || catalog.highlighter.registered(language);
  },
} as unknown as CodeBlockLowlight;

const REFRESH = new PluginKey("codeBlockHighlightRefresh");
const liveViews = new Set<EditorView>();
let refreshOnLoad: (() => void) | null = null;

/** Once the complete catalog is published, every live editor recomputes its
    code colors with a transaction that carries no step: nothing to save,
    undo or sync. */
function watchFullCatalog(): void {
  refreshOnLoad ??= subscribeToFullCatalog(() => {
    for (const view of liveViews) {
      if (!view.isDestroyed) view.dispatch(view.state.tr.setMeta(REFRESH, true));
    }
  });
}

type DecorationState = {
  init: (config: unknown, state: EditorState) => DecorationSet;
  apply: (tr: Transaction, value: DecorationSet, oldState: EditorState, newState: EditorState) => DecorationSet;
};

/** tiptap's lowlight plugin, recomputed on the refresh marker as on `init`. */
function refreshable(inner: Plugin): Plugin {
  const state = inner.spec.state as unknown as DecorationState;
  const plugin: Plugin<DecorationSet> = new Plugin<DecorationSet>({
    key: new PluginKey("lowlightRefreshable"),
    state: {
      init: (config, editorState) => state.init(config, editorState),
      apply: (tr, value, oldState, newState) =>
        tr.getMeta(REFRESH) ? state.init({}, newState) : state.apply(tr, value, oldState, newState),
    },
    props: { decorations: (editorState) => plugin.getState(editorState) },
    view: (view) => {
      if (!currentCodeLanguageCatalog().full) {
        watchFullCatalog();
        liveViews.add(view);
      }
      return { destroy: () => void liveViews.delete(view) };
    },
  });
  return plugin;
}

export function codeBlockEditorExtension(): AnyExtension {
  return withCodeBlockNodeView(codeBlockNodeView(), editorHighlighter).extend({
    addProseMirrorPlugins() {
      return (this.parent?.() ?? []).map((plugin) =>
        (plugin as unknown as { key: string }).key.startsWith("lowlight$") ? refreshable(plugin) : plugin);
    },
  });
}
