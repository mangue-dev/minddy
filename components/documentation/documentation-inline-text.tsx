import { INLINE_CODE_CLASS } from "@/components/inline-code";

/** Figure text supports inline code while preserving all other characters literally. */
export function DocumentationInlineText({ children }: { children: string }) {
  return <>{children.split(/(`[^`\n]+`)/g).map((part, index) => index % 2
    ? <code key={index} className={INLINE_CODE_CLASS}>{part.slice(1, -1)}</code>
    : part)}</>;
}
