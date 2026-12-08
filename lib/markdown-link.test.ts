// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { PlainMarkdownLink } from "@/components/markdown-link";
import {
  handleMarkdownLinkClick,
  MarkdownLinkMark,
} from "@/components/markdown-link-mark";
import {
  emailLinkAddress,
  isVercelAgentReviewUrl,
  MARKDOWN_LINK_CLASS,
  markdownLinkIconUrl,
  markdownLinkPresentation,
} from "@/lib/markdown-link";

describe("Markdown links", () => {
  it("routes public web links through the same-origin favicon endpoint", () => {
    expect(markdownLinkIconUrl("https://example.com/docs?q=one")).toBe(
      "/api/markdown-link-icon?url=https%3A%2F%2Fexample.com",
    );
    expect(markdownLinkIconUrl("mailto:hello@example.com")).toBeNull();
    expect(markdownLinkIconUrl("/projects/one")).toBeNull();
  });

  it("recognizes only Vercel Agent review actions", () => {
    expect(
      isVercelAgentReviewUrl(
        "https://vercel.com/vercel-agent/request-review?owner=example&repo=app&pr=1",
      ),
    ).toBe(true);
    expect(
      isVercelAgentReviewUrl(
        "https://vercel.example/vercel-agent/request-review?owner=example",
      ),
    ).toBe(false);
    expect(isVercelAgentReviewUrl("https://vercel.com/dashboard")).toBe(false);
  });

  it("adds the shared class and icon to TipTap-rendered links", () => {
    expect(MarkdownLinkMark.options.openOnClick).toBe(false);
    const editor = new Editor({
      content: '<p><a href="https://example.com/docs">Documentation</a></p>',
      extensions: [StarterKit.configure({ link: false }), MarkdownLinkMark],
    });

    const html = editor.getHTML();
    expect(html).toContain(`class="${MARKDOWN_LINK_CLASS}"`);
    expect(html).toContain("--markdown-link-icon:");
    expect(html).toContain("example.com");
    expect(html).not.toContain("%2Fdocs");
    editor.destroy();
  });

  it("selects an editable TipTap link on a plain click", () => {
    const editor = new Editor({
      content: '<p>Visit <a href="https://example.com">Example</a>.</p>',
      extensions: [StarterKit.configure({ link: false }), MarkdownLinkMark],
    });
    const link = editor.view.dom.querySelector("a");
    expect(link).not.toBeNull();

    const event = new MouseEvent("click", {
      button: 0,
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(event, "target", { value: link });

    expect(handleMarkdownLinkClick(editor.view, 1, event)).toBe(true);
    expect(event.defaultPrevented).toBe(true);
    expect(editor.state.selection.empty).toBe(true);
    expect(editor.isActive("link")).toBe(true);
    editor.destroy();
  });

  it("uses the globe-only presentation for other non-web links", () => {
    expect(markdownLinkPresentation("tel:+33123456789")).toEqual({
      class: MARKDOWN_LINK_CLASS,
    });
  });

  it("marks email links with their own kind and no site icon", () => {
    expect(markdownLinkPresentation("mailto:hello@example.com")).toEqual({
      class: MARKDOWN_LINK_CLASS,
      "data-link-kind": "email",
    });
    expect(emailLinkAddress("mailto:hello%2Bteam@example.com?subject=Hi")).toBe(
      "hello+team@example.com",
    );
    expect(emailLinkAddress("https://example.com")).toBeNull();
  });

  it("preserves a forge image button without the enriched link decoration", () => {
    const html = renderToStaticMarkup(
      createElement(
        PlainMarkdownLink,
        {
          href: "https://example.com/actions/request-review",
          target: "_blank",
          rel: "noreferrer",
        },
        createElement(
          "picture",
          null,
          createElement("source", {
            media: "(prefers-color-scheme: dark)",
            srcSet: "https://agents-vade-review.vercel.sh/request-review-dark.svg",
          }),
          createElement("img", {
            src: "https://agents-vade-review.vercel.sh/request-review-light.svg",
            alt: "Request Review",
          }),
        ),
      ),
    );

    expect(html).toContain("<picture>");
    expect(html).toContain('alt="Request Review"');
    expect(html).toContain("text-primary underline underline-offset-2");
    expect(html).not.toContain(MARKDOWN_LINK_CLASS);
    expect(html).not.toContain("--markdown-link-icon");
  });

  it("removes Vercel's review action when its image fails", async () => {
    const completeDescriptor = Object.getOwnPropertyDescriptor(
      HTMLImageElement.prototype,
      "complete",
    );
    Object.defineProperty(HTMLImageElement.prototype, "complete", {
      configurable: true,
      get: () => false,
    });
    (
      window as typeof window & { IS_REACT_ACT_ENVIRONMENT: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement("div");
    const root = createRoot(container);

    try {
      await act(async () => {
        root.render(
          createElement(
            PlainMarkdownLink,
            {
              href: "https://vercel.com/vercel-agent/request-review?owner=example",
              target: "_blank",
              rel: "noreferrer",
            },
            createElement("img", {
              src: "https://agents-vade-review.vercel.sh/request-review-light.svg",
              alt: "Request Review",
            }),
          ),
        );
      });

      const image = container.querySelector("img");
      expect(image).not.toBeNull();
      expect(container.querySelector("a")?.className).toContain("invisible");

      await act(async () => {
        image?.dispatchEvent(new Event("error"));
      });

      expect(container.querySelector("a")).toBeNull();
      expect(container.querySelector("img")).toBeNull();
    } finally {
      await act(async () => root.unmount());
      if (completeDescriptor) {
        Object.defineProperty(
          HTMLImageElement.prototype,
          "complete",
          completeDescriptor,
        );
      }
      delete (
        window as typeof window & { IS_REACT_ACT_ENVIRONMENT?: boolean }
      ).IS_REACT_ACT_ENVIRONMENT;
    }
  });
});
