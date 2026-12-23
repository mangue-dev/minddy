import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import {
  BLOG_ARTICLES, BLOG_LAST_MODIFIED, BLOG_PATHS, MINDDY_ONE_LINER, blogArticleBySlug, blogSections,
} from "@/lib/blog";

vi.mock("server-only", () => ({}));
const { blogMarkdownResponse } = await import("@/lib/server/blog");

const CONTENT_DIR = join(process.cwd(), "content", "blog");
const body = (slug: string) => readFileSync(join(CONTENT_DIR, `${slug}.md`), "utf8");

describe("blog registry (MIN-1177)", () => {
  it("pairs every registered article with exactly one Markdown file", () => {
    const files = readdirSync(CONTENT_DIR).filter((name) => name.endsWith(".md")).map((name) => name.slice(0, -3));
    expect(files.sort()).toEqual(BLOG_ARTICLES.map((article) => article.slug).sort());
  });

  it("keeps the presentation sentence identical to the landing's answer to What is minddy?", () => {
    expect(en.Landing.faq_what_a.startsWith(`${MINDDY_ONE_LINER} `)).toBe(true);
  });

  it("gives every article a search-sized description and ordered real dates, newest first", () => {
    for (const article of BLOG_ARTICLES) {
      expect(article.description.length, article.slug).toBeGreaterThanOrEqual(110);
      expect(article.description.length, article.slug).toBeLessThanOrEqual(170);
      for (const date of [article.publishedAt, article.updatedAt]) {
        expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10)).toBe(date);
      }
      expect(article.updatedAt >= article.publishedAt, article.slug).toBe(true);
    }
    const published = BLOG_ARTICLES.map((article) => article.publishedAt);
    expect(published).toEqual([...published].sort().reverse());
    expect(BLOG_LAST_MODIFIED).toBe(BLOG_ARTICLES.map((article) => article.updatedAt).sort().at(-1));
  });

  it("writes bodies the page can render: no title of their own, question-led sections", () => {
    for (const { slug } of BLOG_ARTICLES) {
      const markdown = body(slug);
      expect(markdown, slug).not.toMatch(/^# /m);
      const sections = markdown.match(/^## .+$/gm) ?? [];
      expect(sections.length, slug).toBeGreaterThanOrEqual(3);
      // The answer comes first, before any heading.
      expect(markdown.trimStart().startsWith("##"), slug).toBe(false);
    }
  });

  it("links only to existing blog articles", () => {
    for (const { slug } of BLOG_ARTICLES) {
      for (const [, target] of body(slug).matchAll(/\]\((\/blog\/[^)#]+)/g)) {
        expect(BLOG_PATHS.has(target), `${slug} → ${target}`).toBe(true);
      }
    }
    expect(blogArticleBySlug("not-an-article")).toBeNull();
  });
});

describe("blog Markdown delivery (MIN-1177)", () => {
  it("returns an article with its title, date and presentation sentence", async () => {
    const [article] = BLOG_ARTICLES;
    const response = blogMarkdownResponse(`https://www.minddy.app/blog/${article.slug}.md`);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/markdown");
    expect(response.headers.get("Link")).toContain(`/blog/${article.slug}>; rel="canonical"`);
    const text = await response.text();
    expect(text.startsWith(`# ${article.title}\n\nUpdated ${article.updatedAt}. ${MINDDY_ONE_LINER}`)).toBe(true);
  });

  it("lists every article on the index and refuses an unknown slug", async () => {
    const index = await blogMarkdownResponse("https://www.minddy.app/blog.md").text();
    for (const article of BLOG_ARTICLES) expect(index).toContain(`/blog/${article.slug}.md`);
    expect(blogMarkdownResponse("https://www.minddy.app/blog/unknown.md").status).toBe(404);
  });
});

describe("blog table of contents (MIN-1246)", () => {
  it("lists an article's sections, not the headings of its code examples", () => {
    expect(blogSections("Answer.\n\n## Is it *enough*?\n\n```markdown\n## Problem\n```\n\n### Detail\n\n## Et après ?\n")).toEqual([
      { id: "is-it-enough", title: "Is it enough?" },
      { id: "et-apres", title: "Et après ?" },
    ]);
    const sections = blogSections(body("how-to-write-tickets-for-ai-coding-agents"));
    expect(sections.map(({ title }) => title)).not.toContain("Problem");
    expect(new Set(sections.map(({ id }) => id)).size).toBe(sections.length);
  });
});
