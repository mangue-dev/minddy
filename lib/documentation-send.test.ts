import { describe, expect, it } from "vitest";
import { DOCUMENTATION_ASSISTANT_IDS, documentationAssistantLink, documentationMarkdownUrl } from "./documentation-send";

describe("documentation send-to links", () => {
  it("names the article's Markdown on the official manual, in the reader's language", () => {
    expect(documentationMarkdownUrl("code-runner", "en")).toBe("https://www.minddy.app/docs/code-runner.md");
    expect(documentationMarkdownUrl("code-runner", "pt-BR")).toBe("https://www.minddy.app/pt-br/documentacao/code-runner.md");
  });

  it("carries the whole prompt in each assistant's query, spaces as %20", () => {
    const prompt = "Read https://www.minddy.app/docs/issues.md\n\nThen help me & answer?";
    for (const id of DOCUMENTATION_ASSISTANT_IDS) {
      const url = new URL(documentationAssistantLink(id, prompt));
      expect(url.protocol).toBe("https:");
      expect(url.searchParams.get("q")).toBe(prompt);
      expect(url.search).not.toContain("+");
    }
  });
});
