/**
 * The blog (MIN-1177): articles that answer the questions developers type
 * into a search engine or ask an assistant ("how to…", "is … enough?",
 * "which … has…?").
 *
 * Unlike the route table (`lib/public-routes.ts`), the blog is English only.
 * The questions it answers are asked in English, and an article earns its
 * place by being precise and current, which six hand-kept copies of every
 * article would not stay. Each article therefore has one URL, `/blog/<slug>`,
 * served in English whatever the visitor's locale preference.
 *
 * This module holds what the proxy, the sitemap and the metadata need, and
 * nothing that reads files: the proxy runs it on every request. The body of
 * an article is Markdown in `content/blog/<slug>.md`, read by
 * `lib/server/blog.ts`.
 */

export const BLOG_ROOT = "/blog";

/**
 * The one-sentence presentation of minddy that every article, store listing
 * and directory entry repeats word for word. `lib/blog.test.ts` checks that
 * the landing's answer to "What is minddy?", which opens its Markdown version,
 * starts with it.
 */
export const MINDDY_ONE_LINER = "minddy is an open-source project management app for software teams.";

/** The index's title and description, in metadata and structured data. */
export const BLOG_TITLE = "minddy blog";
export const BLOG_DESCRIPTION =
  "Answers to the questions developers ask about tracking issues and bugs, planning work alone or in a small team, and handing tickets to AI coding agents.";

/** What the index says under its title; the metadata keeps the longer sentence. */
export const BLOG_LEDE = "Answers for developers who track work and use coding agents.";

/** The drawings of `components/blog/blog-illustration.tsx`. */
export type BlogIllustrationName = "promptMenu" | "phone" | "githubIssues" | "scratchpad";

export interface BlogArticle {
  slug: string;
  /** The question or promise in the title, as a searcher would type it. */
  title: string;
  /** Meta description: 110 to 170 characters that name the answer. */
  description: string;
  /** First publication, in short ISO. */
  publishedAt: string;
  /** Last change of substance (not a typo fix), in short ISO. */
  updatedAt: string;
  /** What the article is about, drawn on its card and above its text, one per article. */
  illustration: BlogIllustrationName;
  /** The flat color behind the illustration. */
  tone: "sage" | "peach" | "sky" | "butter" | "lavender";
}

/** Newest first: the order of the blog's index. */
export const BLOG_ARTICLES = [
  {
    slug: "how-to-write-tickets-for-ai-coding-agents",
    title: "How to write tickets an AI coding agent can actually execute",
    description:
      "What a ticket needs before Claude Code, Codex or Cursor can work on it: the problem, the expected behavior, the constraints, a plan to review and checks it can run.",
    publishedAt: "2026-12-16",
    updatedAt: "2026-12-16",
    illustration: "promptMenu",
    tone: "sage",
  },
  {
    slug: "issue-trackers-with-a-mobile-app",
    title: "Which issue trackers have a real mobile app?",
    description:
      "Linear, Jira, GitHub, Plane, YouTrack, OpenProject and minddy on iPhone and Android: what each mobile app does, what it needs, and whether it works self-hosted.",
    publishedAt: "2026-12-16",
    updatedAt: "2026-12-16",
    illustration: "phone",
    tone: "peach",
  },
  {
    slug: "is-github-issues-enough",
    title: "Is GitHub Issues enough for project management?",
    description:
      "When GitHub Issues and Projects are enough for a solo developer or a small team, the signs that you need more, and what to add without leaving GitHub behind.",
    publishedAt: "2026-12-16",
    updatedAt: "2026-12-16",
    illustration: "githubIssues",
    tone: "sky",
  },
  {
    slug: "how-to-manage-tasks-as-a-solo-developer",
    title: "How to manage tasks and bugs as a solo developer",
    description:
      "A simple system for a solo developer: one inbox for every idea and bug, a short list for the week, and the signs that an issue tracker has become worth it.",
    publishedAt: "2026-12-16",
    updatedAt: "2026-12-16",
    illustration: "scratchpad",
    tone: "butter",
  },
] as const satisfies readonly BlogArticle[];

export type BlogSlug = (typeof BLOG_ARTICLES)[number]["slug"];

export function blogArticlePath(slug: string): string {
  return `${BLOG_ROOT}/${slug}`;
}

export function blogArticleBySlug(slug: string): BlogArticle | null {
  return BLOG_ARTICLES.find((article) => article.slug === slug) ?? null;
}

/** The anchor of a heading, from its text: "Is it enough?" → "is-it-enough". */
export function blogHeadingId(text: string): string {
  return text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** The sections of an article's Markdown body, for its table of contents. */
export function blogSections(markdown: string): { id: string; title: string }[] {
  // An example in a code block may hold headings of its own.
  const prose = markdown.replace(/^```[\s\S]*?^```/gm, "");
  return [...prose.matchAll(/^## (.+)$/gm)].map(([, heading]) => {
    // The rendered heading has no Markdown marks, and its anchor comes from what it shows.
    const title = heading.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*`]/g, "").trim();
    return { id: blogHeadingId(title), title };
  });
}

/** Every blog URL: the index and each article. */
export const BLOG_PATHS: ReadonlySet<string> = new Set([
  BLOG_ROOT,
  ...BLOG_ARTICLES.map((article) => blogArticlePath(article.slug)),
]);

/** The index changes whenever an article does. */
export const BLOG_LAST_MODIFIED = BLOG_ARTICLES
  .map((article) => article.updatedAt)
  .reduce((latest, date) => (date > latest ? date : latest));
