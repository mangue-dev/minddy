import { createHash } from "node:crypto";
import type { RepoProviderId } from "@/lib/repo-providers";
import {
  DEMO_DEFAULT_BRANCH,
  DEMO_STATE_VERSION,
  DEMO_TEMPLATE_IDS,
  type DemoCheck,
  type DemoCommit,
  type DemoFile,
  type DemoPull,
  type DemoRepoState,
  type DemoTemplateId,
} from "./model";

/**
 * The pull requests a demo repository starts with (MIN-1094), one per case
 * the interface must handle: ready to merge, draft, failing checks, conflict,
 * review requested, resolved and open threads, merged, large diff. "Add a fake
 * pull request" makes another one from the same templates.
 *
 * Pure: the clock and the ids come from the caller, so a test can pin them.
 */

/** The people of the demo repository. None of them is a real account. */
export const DEMO_PEOPLE = ["maya-chen", "leo-martin", "sofia-alvarez", "noah-kim"] as const;
const [MAYA, LEO, SOFIA, NOAH] = DEMO_PEOPLE;

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function demoSha(seed: string): string {
  return createHash("sha1").update(seed).digest("hex");
}

interface BuildContext {
  provider: RepoProviderId;
  repoFullName: string;
  number: number;
  now: number;
  nextId: () => number;
}

interface TemplateSpec {
  title: string;
  body: string;
  author: string;
  head: string;
  /** How long ago it was opened. */
  age: number;
  files: DemoFile[];
  /** Commit messages, oldest first, with the paths each one touches. */
  commits: Array<{ message: string; author?: string; paths: string[] }>;
  checks: Array<Omit<DemoCheck, "id" | "startedAt" | "completedAt"> & { agoMinutes?: number }>;
  draft?: boolean;
  conflict?: boolean;
  behind?: boolean;
  state?: DemoPull["state"];
  deployment?: boolean;
  requestedReviewers?: string[];
  /** Filled after the pull request exists: reviews, comments, threads. */
  decorate?: (pull: DemoPull, ctx: BuildContext) => void;
}

const iso = (time: number) => new Date(time).toISOString();

function buildPull(template: DemoTemplateId, spec: TemplateSpec, ctx: BuildContext): DemoPull {
  const opened = ctx.now - spec.age;
  const seed = `${ctx.provider}:${ctx.repoFullName}:${ctx.number}`;
  const baseSha = demoSha(`${seed}:base`);
  const step = spec.commits.length > 0 ? Math.min(HOUR, spec.age / (spec.commits.length + 1)) : 0;
  const commits: DemoCommit[] = [];
  spec.commits.forEach((commit, index) => {
    commits.push({
      sha: demoSha(`${seed}:commit:${index}`),
      message: commit.message,
      author: commit.author ?? spec.author,
      authoredAt: iso(opened + step * index),
      parentSha: index === 0 ? baseSha : commits[index - 1].sha,
      paths: commit.paths,
    });
  });
  const headSha = commits.at(-1)?.sha ?? baseSha;
  const checks: DemoCheck[] = spec.checks.map(({ agoMinutes, ...check }) => {
    const started = ctx.now - (agoMinutes ?? 20) * MINUTE;
    return {
      ...check,
      id: ctx.nextId(),
      startedAt: iso(started),
      completedAt: check.state === "pending" ? null : iso(started + 3 * MINUTE + (check.name.length % 5) * 17_000),
    };
  });
  const state = spec.state ?? "open";
  const closedAt = state === "open" ? null : iso(ctx.now - 2 * DAY + 3 * HOUR);
  const pull: DemoPull = {
    number: ctx.number,
    template,
    title: spec.title,
    body: spec.body,
    author: spec.author,
    head: spec.head,
    base: DEMO_DEFAULT_BRANCH,
    state,
    draft: spec.draft ?? false,
    createdAt: iso(opened),
    updatedAt: closedAt ?? iso(Math.max(opened, ctx.now - 15 * MINUTE)),
    mergedAt: state === "merged" ? closedAt : null,
    closedAt,
    baseSha,
    headSha,
    mergeCommitSha: state === "merged" ? demoSha(`${seed}:merge`) : null,
    conflict: spec.conflict ?? false,
    behind: spec.behind ?? false,
    autoMerge: false,
    files: spec.files,
    commits,
    checks,
    reviews: [],
    requestedReviewers: spec.requestedReviewers ?? [],
    comments: [],
    reviewComments: [],
    threads: [],
    reactions: [],
    timeline: [],
    deploymentUrl: spec.deployment
      ? `https://${ctx.repoFullName.split("/").pop()}-git-${spec.head.replace(/[^a-z0-9]+/gi, "-")}.preview.invalid`
      : null,
  };
  for (const reviewer of pull.requestedReviewers) {
    pull.timeline.push({
      id: `event:${ctx.nextId()}`,
      kind: "review_requested",
      actor: spec.author,
      createdAt: iso(opened + MINUTE),
      subject: reviewer,
    });
  }
  if (state === "merged") {
    pull.timeline.push({
      id: `event:${ctx.nextId()}`, kind: "merged", actor: LEO, createdAt: closedAt!,
      sha: pull.mergeCommitSha!,
    });
  } else if (state === "closed") {
    pull.timeline.push({ id: `event:${ctx.nextId()}`, kind: "closed", actor: spec.author, createdAt: closedAt! });
  }
  spec.decorate?.(pull, ctx);
  return pull;
}

// ── Small helpers for the decorations ───────────────────────────────────────

function review(pull: DemoPull, ctx: BuildContext, author: string, state: "approved" | "changes_requested" | "commented", body: string, agoMinutes: number) {
  const id = ctx.nextId();
  pull.reviews.push({ id, author, state, body, submittedAt: iso(ctx.now - agoMinutes * MINUTE) });
  return id;
}

function comment(pull: DemoPull, ctx: BuildContext, author: string, body: string, agoMinutes: number) {
  const id = ctx.nextId();
  const at = iso(ctx.now - agoMinutes * MINUTE);
  pull.comments.push({ id, author, body, createdAt: at, updatedAt: at });
  return id;
}

function lineComment(
  pull: DemoPull,
  ctx: BuildContext,
  opts: { author: string; body: string; path: string; line: number; agoMinutes: number;
    reviewId?: number | null; inReplyTo?: number | null; startLine?: number | null; side?: "LEFT" | "RIGHT" },
) {
  const id = ctx.nextId();
  pull.reviewComments.push({
    id,
    author: opts.author,
    body: opts.body,
    path: opts.path,
    line: opts.line,
    side: opts.side ?? "RIGHT",
    // GitLab anchors a note to one line.
    startLine: ctx.provider === "github" ? opts.startLine ?? null : null,
    inReplyTo: opts.inReplyTo ?? null,
    reviewId: ctx.provider === "github" ? opts.reviewId ?? null : null,
    createdAt: iso(ctx.now - opts.agoMinutes * MINUTE),
  });
  if (!opts.inReplyTo) pull.threads.push({ rootId: id, resolved: false, resolvedBy: null });
  return id;
}

function react(pull: DemoPull, surface: "review" | "conversation", commentId: number,
  content: DemoPull["reactions"][number]["content"], logins: string[]) {
  pull.reactions.push({ surface, commentId, content, logins });
}

const PASSING_CI = [
  { name: "build", appName: "GitHub Actions", state: "success" as const, description: "Build succeeded", required: true },
  { name: "test", appName: "GitHub Actions", state: "success" as const, description: "128 tests passed", required: true },
  { name: "lint", appName: "GitHub Actions", state: "success" as const, description: null, required: false },
];

// ── File contents ───────────────────────────────────────────────────────────

const ORDERS_LIB_BEFORE = `import { db } from "./db";

export interface Order {
  id: string;
  total: number;
  placedAt: Date;
}

export async function getOrder(id: string): Promise<Order | null> {
  return db.orders.findUnique({ where: { id } });
}
`;

const ORDERS_LIB_AFTER = `import { db } from "./db";

export interface Order {
  id: string;
  total: number;
  placedAt: Date;
  status: "pending" | "shipped" | "delivered" | "cancelled";
}

export async function getOrder(id: string): Promise<Order | null> {
  return db.orders.findUnique({ where: { id } });
}

/** The customer's orders, newest first, a page at a time. */
export async function listOrders(customerId: string, page = 0, pageSize = 20): Promise<Order[]> {
  return db.orders.findMany({
    where: { customerId },
    orderBy: { placedAt: "desc" },
    skip: page * pageSize,
    take: pageSize,
  });
}
`;

const ORDERS_PAGE = `import { listOrders } from "../../lib/orders";
import { formatPrice } from "../../lib/money";
import { OrderStatusBadge } from "../../components/order-status-badge";

export default async function OrdersPage({ customerId }: { customerId: string }) {
  const orders = await listOrders(customerId);
  if (orders.length === 0) {
    return <p className="empty">You have not placed an order yet.</p>;
  }
  return (
    <table>
      <thead>
        <tr><th>Order</th><th>Date</th><th>Status</th><th>Total</th></tr>
      </thead>
      <tbody>
        {orders.map((order) => (
          <tr key={order.id}>
            <td>{order.id}</td>
            <td>{order.placedAt.toLocaleDateString()}</td>
            <td><OrderStatusBadge status={order.status} /></td>
            <td>{formatPrice(order.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
`;

const ACCOUNT_PAGE_BEFORE = `import { ProfileForm } from "../../components/profile-form";

export default function AccountPage() {
  return (
    <main>
      <h1>Your account</h1>
      <ProfileForm />
    </main>
  );
}
`;

const ACCOUNT_PAGE_AFTER = `import Link from "next/link";
import { ProfileForm } from "../../components/profile-form";

export default function AccountPage() {
  return (
    <main>
      <h1>Your account</h1>
      <nav>
        <Link href="/account/orders">Order history</Link>
      </nav>
      <ProfileForm />
    </main>
  );
}
`;

const DISCOUNTS_BEFORE = `export interface Cart {
  subtotal: number;
}

export function totalFor(cart: Cart): number {
  return cart.subtotal;
}
`;

const DISCOUNTS_AFTER = `export interface Cart {
  subtotal: number;
  discountCode?: string;
}

const CODES: Record<string, number> = {
  WELCOME10: 0.1,
  SPRING25: 0.25,
};

export function discountFor(code: string | undefined): number {
  if (!code) return 0;
  return CODES[code.trim().toUpperCase()] ?? 0;
}

export function totalFor(cart: Cart): number {
  const rate = discountFor(cart.discountCode);
  return Math.round(cart.subtotal * (1 - rate));
}
`;

const DISCOUNTS_TEST = `import { describe, expect, it } from "vitest";
import { discountFor, totalFor } from "./discounts";

describe("discountFor", () => {
  it("ignores case and spaces", () => {
    expect(discountFor(" welcome10 ")).toBe(0.1);
  });

  it("returns nothing for an unknown code", () => {
    expect(discountFor("NOPE")).toBe(0);
  });
});

describe("totalFor", () => {
  it("rounds to the cent", () => {
    expect(totalFor({ subtotal: 1999, discountCode: "SPRING25" })).toBe(1499);
  });
});
`;

const PRODUCTS_BEFORE = `export interface Product {
  id: string;
  handle: string;
  title: string;
  price: number;
}

export function productUrl(product: Product): string {
  return \`/products/\${product.handle}\`;
}
`;

const PRODUCTS_AFTER = `export interface Product {
  id: string;
  slug: string;
  title: string;
  price: number;
}

export function productUrl(product: Product): string {
  return \`/products/\${product.slug}\`;
}
`;

const RATE_LIMIT = `const WINDOW_MS = 60_000;
const LIMIT = 30;

const hits = new Map<string, number[]>();

/** Whether this client may call the cart API again within the window. */
export function allow(clientId: string, now = Date.now()): boolean {
  const recent = (hits.get(clientId) ?? []).filter((at) => now - at < WINDOW_MS);
  if (recent.length >= LIMIT) {
    hits.set(clientId, recent);
    return false;
  }
  recent.push(now);
  hits.set(clientId, recent);
  return true;
}
`;

const CART_ROUTE_BEFORE = `import { addToCart } from "../../lib/cart";

export async function POST(request: Request) {
  const { productId, quantity } = await request.json();
  const cart = await addToCart(productId, quantity);
  return Response.json(cart);
}
`;

const CART_ROUTE_AFTER = `import { addToCart } from "../../lib/cart";
import { allow } from "../../lib/rate-limit";

export async function POST(request: Request) {
  const clientId = request.headers.get("x-forwarded-for") ?? "anonymous";
  if (!allow(clientId)) {
    return Response.json({ error: "Too many requests" }, { status: 429 });
  }
  const { productId, quantity } = await request.json();
  const cart = await addToCart(productId, quantity);
  return Response.json(cart);
}
`;

const IMAGE_LOADER_BEFORE = `export function imageUrl(path: string, width: number): string {
  return \`/images/\${path}?w=\${width}\`;
}
`;

const IMAGE_LOADER_AFTER = `const CDN = process.env.NEXT_PUBLIC_IMAGE_CDN ?? "";

/** Product images go through the CDN, which caches each width once. */
export function imageUrl(path: string, width: number, quality = 75): string {
  const params = new URLSearchParams({ w: String(width), q: String(quality) });
  return \`\${CDN}/images/\${path}?\${params}\`;
}

export const IMAGE_WIDTHS = [320, 640, 960, 1280, 1920];

export function srcSet(path: string): string {
  return IMAGE_WIDTHS.map((width) => \`\${imageUrl(path, width)} \${width}w\`).join(", ");
}
`;

const NEXT_CONFIG_BEFORE = `module.exports = {
  reactStrictMode: true,
};
`;

const NEXT_CONFIG_AFTER = `module.exports = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};
`;

const MONEY_BEFORE = `export function cartTotal(lines: { price: number; quantity: number }[]): number {
  return lines.reduce((sum, line) => sum + line.price * line.quantity, 0) / 100;
}
`;

const MONEY_AFTER = `/** Totals stay in cents until they are displayed, so they never drift. */
export function cartTotal(lines: { price: number; quantity: number }[]): number {
  return lines.reduce((sum, line) => sum + Math.round(line.price * line.quantity), 0);
}

export function formatPrice(cents: number, currency = "EUR"): string {
  return new Intl.NumberFormat("en", { style: "currency", currency }).format(cents / 100);
}
`;

const SAVED_CARTS = `import { db } from "./db";

export async function saveCart(customerId: string, name: string, lines: unknown[]) {
  // TODO: limit how many carts a customer can keep
  return db.savedCarts.create({ data: { customerId, name, lines } });
}
`;

function iconFiles(): DemoFile[] {
  const icons = ["arrow-left", "arrow-right", "bag", "bell", "calendar", "check", "chevron-down",
    "chevron-up", "close", "copy", "credit-card", "download", "edit", "eye", "filter", "gift",
    "globe", "heart", "home", "info", "link", "lock", "mail", "menu", "minus", "package",
    "phone", "plus", "receipt", "refresh", "search", "settings", "share", "star", "store",
    "tag", "trash", "truck", "upload", "user"];
  const files: DemoFile[] = icons.map((name) => {
    const component = name.replace(/(^|-)([a-z])/g, (_, __, letter: string) => letter.toUpperCase());
    return {
      path: `src/icons/${name}.tsx`,
      before: `import { LegacyIcon } from "./legacy";\n\nexport function ${component}Icon(props: { size?: number }) {\n  return <LegacyIcon name="${name}" size={props.size ?? 16} />;\n}\n`,
      after: `import { Icon } from "@acme/icons";\n\nexport function ${component}Icon(props: { size?: number }) {\n  return <Icon name="${name}" size={props.size ?? 16} strokeWidth={1.5} />;\n}\n`,
    };
  });
  const manifestBefore = icons.map((name) => `  { "name": "${name}", "set": "legacy" }`).join(",\n");
  const manifestAfter: string[] = [];
  for (const name of icons) {
    for (const size of [12, 16, 20, 24, 32]) {
      manifestAfter.push(`  { "name": "${name}", "set": "acme", "size": ${size}, "stroke": 1.5 }`);
    }
  }
  files.push({
    path: "src/icons/manifest.json",
    before: `[\n${manifestBefore}\n]\n`,
    after: `[\n${manifestAfter.join(",\n")}\n]\n`,
  });
  files.push({ path: "src/icons/legacy.tsx", before: "export function LegacyIcon() {\n  return null;\n}\n", after: null });
  return files;
}

// ── Templates ───────────────────────────────────────────────────────────────

const TEMPLATES: Record<DemoTemplateId, (ctx: BuildContext) => TemplateSpec> = {
  ready: () => ({
    title: "Show order history on the account page",
    body: "Customers can now see their past orders from their account.\n\n- `listOrders` pages through orders, newest first\n- The account page links to the new history page\n\nCloses the oldest request on the feedback board.",
    author: MAYA,
    head: "feature/order-history",
    age: 2 * DAY,
    files: [
      { path: "src/lib/orders.ts", before: ORDERS_LIB_BEFORE, after: ORDERS_LIB_AFTER },
      { path: "src/pages/account/orders.tsx", before: null, after: ORDERS_PAGE },
      { path: "src/pages/account/index.tsx", before: ACCOUNT_PAGE_BEFORE, after: ACCOUNT_PAGE_AFTER },
    ],
    commits: [
      { message: "Add listOrders with pagination", paths: ["src/lib/orders.ts"] },
      { message: "Add the order history page\n\nLinked from the account page.", paths: ["src/pages/account/orders.tsx", "src/pages/account/index.tsx"] },
    ],
    checks: [...PASSING_CI, { name: "Vercel – storefront", appName: "Vercel", state: "success", description: "Deployment has completed", required: false }],
    deployment: true,
    decorate: (pull, ctx) => {
      review(pull, ctx, LEO, "approved", "Looks good. The empty state reads well.", 90);
      const preview = comment(pull, ctx, "vercel[bot]", "The latest updates on your project are ready to preview.", 600);
      react(pull, "conversation", preview, "rocket", [MAYA]);
      react(pull, "conversation", 0, "+1", [LEO, SOFIA]);
    },
  }),

  draft: () => ({
    title: "Saved carts",
    body: "Work in progress: customers can name a cart and come back to it later.\n\nStill to do: a limit on how many carts one customer keeps.",
    author: LEO,
    head: "feature/saved-carts",
    age: 5 * HOUR,
    draft: true,
    files: [{ path: "src/lib/saved-carts.ts", before: null, after: SAVED_CARTS }],
    commits: [{ message: "Save a named cart", paths: ["src/lib/saved-carts.ts"] }],
    checks: [
      { name: "build", appName: "GitHub Actions", state: "pending", description: "Build in progress", required: true, agoMinutes: 2 },
      { name: "test", appName: "GitHub Actions", state: "pending", description: null, required: true, agoMinutes: 1 },
    ],
  }),

  failing_checks: () => ({
    title: "Apply discount codes at checkout",
    body: "Adds `discountFor` and applies the code entered at checkout to the total.",
    author: SOFIA,
    head: "feature/discount-codes",
    age: 26 * HOUR,
    files: [
      { path: "src/lib/discounts.ts", before: DISCOUNTS_BEFORE, after: DISCOUNTS_AFTER },
      { path: "src/lib/discounts.test.ts", before: null, after: DISCOUNTS_TEST },
    ],
    commits: [
      { message: "Apply discount codes to the cart total", paths: ["src/lib/discounts.ts"] },
      { message: "Test discount codes", paths: ["src/lib/discounts.test.ts"] },
    ],
    checks: [
      { name: "build", appName: "GitHub Actions", state: "success", description: "Build succeeded", required: true },
      { name: "test", appName: "GitHub Actions", state: "failure", description: "2 tests failed", required: true, rerunOutcome: "success" },
      { name: "lint", appName: "GitHub Actions", state: "success", description: null, required: false },
    ],
    decorate: (pull, ctx) => {
      comment(pull, ctx, SOFIA, "The rounding test fails on CI but passes locally. Looking into it.", 120);
    },
  }),

  conflict: () => ({
    title: "Rename the product handle to slug",
    body: "`handle` reads like a file handle to new people on the team. `slug` is what the CMS calls it.",
    author: NOAH,
    head: "refactor/product-slug",
    age: 4 * DAY,
    conflict: true,
    files: [{ path: "src/lib/products.ts", before: PRODUCTS_BEFORE, after: PRODUCTS_AFTER }],
    commits: [{ message: "Rename Product.handle to slug", paths: ["src/lib/products.ts"] }],
    checks: PASSING_CI,
    decorate: (pull, ctx) => {
      review(pull, ctx, MAYA, "approved", "", 3 * 24 * 60);
      comment(pull, ctx, MAYA, "This conflicts with the search change that landed this morning. Can you rebase?", 180);
    },
  }),

  review_requested: (ctx) => ({
    title: "Rate limit the cart API",
    body: "Each client gets 30 cart writes a minute. Past that, the API answers 429.",
    author: MAYA,
    head: "fix/cart-rate-limit",
    age: 7 * HOUR,
    behind: true,
    requestedReviewers: ctx.provider === "github" ? [LEO, NOAH] : [LEO],
    files: [
      { path: "src/lib/rate-limit.ts", before: null, after: RATE_LIMIT },
      { path: "src/app/cart/route.ts", before: CART_ROUTE_BEFORE, after: CART_ROUTE_AFTER },
    ],
    commits: [
      { message: "Add an in-memory rate limiter", paths: ["src/lib/rate-limit.ts"] },
      { message: "Rate limit cart writes", paths: ["src/app/cart/route.ts"] },
    ],
    checks: PASSING_CI,
  }),

  threads: () => ({
    title: "Cache product images at the CDN",
    body: "Product images now go through the CDN with a year-long cache, and the gallery asks for the width it shows.",
    author: LEO,
    head: "perf/image-cdn",
    age: 3 * DAY,
    files: [
      { path: "src/lib/image-loader.ts", before: IMAGE_LOADER_BEFORE, after: IMAGE_LOADER_AFTER },
      { path: "next.config.js", before: NEXT_CONFIG_BEFORE, after: NEXT_CONFIG_AFTER },
    ],
    commits: [
      { message: "Serve product images from the CDN", paths: ["src/lib/image-loader.ts"] },
      { message: "Cache images for a year", paths: ["next.config.js"] },
      { message: "Address review: name the widths", paths: ["src/lib/image-loader.ts"] },
    ],
    checks: PASSING_CI,
    decorate: (pull, ctx) => {
      const changes = review(pull, ctx, SOFIA, "changes_requested",
        "The cache header is right, but a year is long if we ever replace an image under the same path.", 2 * 24 * 60);
      const resolvedRoot = lineComment(pull, ctx, {
        author: SOFIA, body: "Can these widths live in a named constant? They show up in three places.",
        path: "src/lib/image-loader.ts", line: 10, agoMinutes: 2 * 24 * 60, reviewId: changes,
      });
      lineComment(pull, ctx, {
        author: LEO, body: "Done, they are `IMAGE_WIDTHS` now.", path: "src/lib/image-loader.ts", line: 10,
        agoMinutes: 30 * 60, inReplyTo: resolvedRoot,
      });
      pull.threads.find((thread) => thread.rootId === resolvedRoot)!.resolved = true;
      pull.threads.find((thread) => thread.rootId === resolvedRoot)!.resolvedBy = SOFIA;

      const openRoot = lineComment(pull, ctx, {
        author: SOFIA, body: "An image replaced under the same path would stay cached for a year. Should the path carry a content hash?",
        path: "next.config.js", line: 7, startLine: 5, agoMinutes: 2 * 24 * 60, reviewId: changes,
      });
      const reply = lineComment(pull, ctx, {
        author: LEO, body: "The CMS already gives each upload a new path, so I think we are safe. I can add a note.",
        path: "next.config.js", line: 7, agoMinutes: 20 * 60, inReplyTo: openRoot,
      });
      react(pull, "review", reply, "+1", [MAYA]);

      const commented = review(pull, ctx, MAYA, "commented", "", 6 * 60);
      const question = lineComment(pull, ctx, {
        author: MAYA, body: "Is 75 the quality the design team asked for?", path: "src/lib/image-loader.ts",
        line: 4, agoMinutes: 6 * 60, reviewId: commented,
      });
      react(pull, "review", question, "eyes", [LEO]);

      const thanks = comment(pull, ctx, NOAH, "Page weight on the product page went from 2.1 MB to 640 kB in my test.", 4 * 60);
      react(pull, "conversation", thanks, "hooray", [MAYA, LEO, SOFIA]);
    },
  }),

  merged: () => ({
    title: "Fix currency rounding in the cart total",
    body: "Totals were divided by 100 before summing, so a cart of three items could be off by a cent.",
    author: NOAH,
    head: "fix/cart-rounding",
    age: 3 * DAY,
    state: "merged",
    files: [{ path: "src/lib/money.ts", before: MONEY_BEFORE, after: MONEY_AFTER }],
    commits: [{ message: "Keep cart totals in cents", paths: ["src/lib/money.ts"] }],
    checks: PASSING_CI,
    decorate: (pull, ctx) => {
      review(pull, ctx, LEO, "approved", "Nice catch.", 2 * 24 * 60 + 4 * 60);
    },
  }),

  large_diff: () => {
    const files = iconFiles();
    return {
    title: "Move every icon to the new icon set",
    body: "Replaces the legacy icon component with `@acme/icons`. The manifest lists every size the new set ships.",
    author: SOFIA,
    head: "chore/new-icon-set",
    age: 30 * HOUR,
    files,
    commits: [
      { message: "Use @acme/icons for every icon",
        paths: files.filter((file) => file.path.endsWith(".tsx") && file.after !== null).map((file) => file.path) },
      { message: "Regenerate the icon manifest", paths: ["src/icons/manifest.json"] },
      { message: "Remove the legacy icon component", author: NOAH, paths: ["src/icons/legacy.tsx"] },
    ],
    checks: PASSING_CI,
    };
  },
};

/**
 * The template's spec. A switch, not a lookup by name: the name comes from a
 * request, and a property or Map lookup would let it pick the function called.
 */
function templateSpec(template: DemoTemplateId, ctx: BuildContext): TemplateSpec {
  switch (template) {
    case "ready": return TEMPLATES.ready(ctx);
    case "draft": return TEMPLATES.draft(ctx);
    case "failing_checks": return TEMPLATES.failing_checks(ctx);
    case "conflict": return TEMPLATES.conflict(ctx);
    case "review_requested": return TEMPLATES.review_requested(ctx);
    case "threads": return TEMPLATES.threads(ctx);
    case "merged": return TEMPLATES.merged(ctx);
    case "large_diff": return TEMPLATES.large_diff(ctx);
    default: throw new Error("Unknown demo pull request template");
  }
}

/** One pull request made from a template, numbered `number`. */
export function buildDemoPull(template: DemoTemplateId, ctx: BuildContext): DemoPull {
  return buildPull(template, templateSpec(template, ctx), ctx);
}

/** A demo repository as it starts: one pull request per template. */
export function seedDemoRepository(opts: {
  provider: RepoProviderId;
  repoFullName: string;
  now: number;
}): DemoRepoState {
  const state: DemoRepoState = {
    version: DEMO_STATE_VERSION,
    provider: opts.provider,
    repoFullName: opts.repoFullName,
    defaultBranch: DEMO_DEFAULT_BRANCH,
    nextNumber: 1,
    nextId: 1001,
    members: [...DEMO_PEOPLE],
    pulls: [],
  };
  for (const template of DEMO_TEMPLATE_IDS) addDemoPull(state, template, opts.now);
  return state;
}

/** Adds a pull request made from `template` and returns it. */
export function addDemoPull(state: DemoRepoState, template: DemoTemplateId, now: number): DemoPull {
  const pull = buildDemoPull(template, {
    provider: state.provider,
    repoFullName: state.repoFullName,
    number: state.nextNumber,
    now,
    nextId: () => state.nextId++,
  });
  state.nextNumber += 1;
  state.pulls.push(pull);
  return pull;
}
