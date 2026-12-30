"use client";

import { createElement, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  CodeBlockLanguageLabel,
  CodeBlockSurface,
} from "@/components/code-block-surface";
import {
  codeLanguageLabel,
  useCodeLanguageCatalog,
  type CodeBlockHighlighter,
} from "@/components/code-block-language-catalog";
import { useDiagramBlock } from "@/components/mermaid-diagram";

type HighlightNode = {
  type: string;
  value?: string;
  tagName?: string;
  properties?: { className?: string | string[] };
  children?: HighlightNode[];
};

function highlightedNode(node: HighlightNode, key: number): ReactNode {
  if (node.type === "text") return node.value ?? "";
  if (node.type !== "element") return null;
  const className = Array.isArray(node.properties?.className)
    ? node.properties.className.join(" ")
    : node.properties?.className;
  return createElement(
    "span",
    { className, key },
    node.children?.map(highlightedNode),
  );
}

function highlightedCode(
  highlighter: CodeBlockHighlighter,
  code: string,
  language: string | undefined,
): ReactNode {
  if (!language || !highlighter.registered(language)) return code;
  try {
    return (highlighter.highlight(language, code).children as HighlightNode[]).map(
      highlightedNode,
    );
  } catch {
    return code;
  }
}

/** Read-only twin of the Page and notebook code block. */
export function ReadOnlyCodeBlock({
  code,
  language,
  className,
  complete,
}: {
  code: string;
  language?: string;
  className?: string;
  /** False while a model is still writing the block: a diagram waits for its end. */
  complete?: boolean;
}) {
  const t = useTranslations("Common");
  const { highlighter, options } = useCodeLanguageCatalog(language);
  const languageLabel = codeLanguageLabel(options, language, t("codePlainText"));
  const diagram = useDiagramBlock({ code, language, complete });
  return (
    <CodeBlockSurface
      code={code}
      diagram={diagram}
      className={className}
      languageControl={<CodeBlockLanguageLabel label={languageLabel} />}
    >
      <code className={language ? `language-${language}` : undefined}>
        {highlightedCode(highlighter, code, language)}
      </code>
    </CodeBlockSurface>
  );
}
