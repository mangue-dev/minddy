import { common } from "lowlight";

type LanguageFn = (typeof common)[string];

/**
 * Colors for Mermaid source: comments, quoted labels and the words that open a
 * diagram or a group. highlight.js ships no Mermaid grammar; without this one,
 * a diagram's code would load every other grammar to find that out.
 */
const mermaid: LanguageFn = (hljs) => ({
  name: "Mermaid",
  keywords: {
    keyword:
      "graph flowchart sequenceDiagram classDiagram stateDiagram erDiagram gantt pie " +
      "gitGraph mindmap timeline journey quadrantChart xychart kanban architecture " +
      "requirementDiagram C4Context subgraph end participant actor activate deactivate loop alt else opt " +
      "par critical break rect note title section direction class style classDef linkStyle",
    literal: "TB TD BT LR RL",
  },
  contains: [hljs.COMMENT("%%", "$"), hljs.QUOTE_STRING_MODE],
});

/** The grammars every surface starts with. */
export const COMMON_GRAMMARS = { ...common, mermaid };

export { mermaid as mermaidGrammar };
