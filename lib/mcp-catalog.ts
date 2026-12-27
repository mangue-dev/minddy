/** Provider-owned remote endpoints, checked against the linked docs on 2026-09-04 (Notion
 * through Stripe) and 2026-09-20 (everything after; each endpoint probed with an MCP
 * initialize handshake, each docs link resolved). */
export interface McpPreset {
  id: string;
  name: string;
  url: string;
  auth: "oauth" | "bearer" | "none";
  setup:
    | "standard"
    | "apiKey"
    | "oauthApp"
    | "googlePreview"
    | "approvedClient"
    | "slackApp";
  docs: string;
  /** Scopes to request when the provider documents a narrower set than the
   * `scopes_supported` it advertises; otherwise discovery decides. */
  scopes?: string[];
  /** `false` keeps the preset out of what minddy offers (settings catalog and
   * Numo's `list_mcp_presets`) while `mcpPresetForUrl` still recognizes it, so
   * existing and hand-added connections keep their logo, setup note and
   * scopes. */
  listed?: false;
}
const googleDocs =
  "https://developers.google.com/workspace/guides/configure-mcp-servers";
/** The scopes Google's MCP guide asks users to add to their consent screen,
 * checked on 2026-11-06. Gmail advertises twenty, including the restricted
 * `https://mail.google.com/`; requesting them all asks for more than the
 * guide's consent screen grants (MIN-911). */
const google = (...names: string[]) =>
  names.map((name) => `https://www.googleapis.com/auth/${name}`);
const googleDrive = google("drive.readonly", "drive.file");

/** Provider identity survives connection-specific query parameters. */
export function mcpPresetForUrl(raw: string): McpPreset | undefined {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return undefined;
  }
  return MCP_PRESETS.find((preset) => {
    const candidate = new URL(preset.url);
    return (
      candidate.origin === url.origin &&
      candidate.pathname.replace(/\/+$/, "") === url.pathname.replace(/\/+$/, "")
    );
  });
}

/** Prefix of the service of a connection outside the catalog: its site's
 * hostname follows, and its favicon stands for the connection (MIN-1036). */
export const MCP_SITE_SERVICE_PREFIX = "site:";

/** Leading labels that name an endpoint rather than the site: the favicon of
 * `mcp.example.com` is the one `example.com` serves. */
const ENDPOINT_LABELS = new Set(["mcp", "api", "server", "sse", "www"]);

/**
 * The figure of a connection: the catalog preset's id when the URL is a known
 * service, otherwise `site:<hostname>` so its site's favicon can be shown.
 * `undefined` for a URL that is not http(s).
 */
export function mcpServiceForUrl(raw: string): string | undefined {
  const preset = mcpPresetForUrl(raw);
  if (preset) return preset.id;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return undefined;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
  const labels = url.hostname.toLowerCase().split(".");
  while (labels.length > 2 && ENDPOINT_LABELS.has(labels[0]!)) labels.shift();
  return `${MCP_SITE_SERVICE_PREFIX}${labels.join(".")}`;
}

/**
 * The catalog service an MCP server's name points to, for a server known by
 * its name alone, such as those of a coding CLI: `claude_ai_Google_Drive`,
 * `plugin_stripe_stripe`, `linear-server`. `undefined` when it names none.
 */
export function mcpServiceForServerName(name: string): string | undefined {
  const words = (text: string) => ` ${text.replace(/[^a-z0-9]+/g, " ").trim()} `;
  const server = words(name.toLowerCase());
  return MCP_PRESETS.find((preset) => server.includes(words(preset.id))
    || server.includes(words(preset.id.replace(/^google-(?=gmail)/, ""))))?.id
    ?? (server.includes(" cloudflare ") ? "cloudflare-bindings" : undefined);
}

/**
 * The same-origin favicon of a `site:` service, or `null` for a catalog id.
 * The proxy answers 404 instead of its globe (`fallback=none`), so the figure
 * falls back to the plug glyph like any connection without a logo.
 */
export function mcpSiteIconUrl(service: string | null | undefined): string | null {
  if (!service?.startsWith(MCP_SITE_SERVICE_PREFIX)) return null;
  const hostname = service.slice(MCP_SITE_SERVICE_PREFIX.length);
  // A hostname only: anything else is not a service this module produced.
  if (!/^[a-z0-9.-]+$/i.test(hostname) || !hostname.includes(".")) return null;
  const site = `https://${hostname}`;
  return `/api/markdown-link-icon?url=${encodeURIComponent(site)}&fallback=none`;
}

export const MCP_PRESETS: McpPreset[] = [
  {
    id: "notion",
    name: "Notion",
    url: "https://mcp.notion.com/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://developers.notion.com/guides/mcp/get-started-with-mcp",
  },
  {
    id: "linear",
    name: "Linear",
    url: "https://mcp.linear.app/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://linear.app/docs/mcp",
  },
  ...([
    ["gmail", "Gmail", "gmailmcp", google("gmail.readonly", "gmail.compose")],
    ["drive", "Google Drive", "drivemcp", googleDrive],
    [
      "calendar",
      "Google Calendar",
      "calendarmcp",
      google(
        "calendar.calendarlist.readonly",
        "calendar.events.freebusy",
        "calendar.events.readonly",
      ),
    ],
    [
      "docs",
      "Google Docs",
      "docsmcp",
      [...googleDrive, ...google("documents.readonly", "documents")],
    ],
    [
      "sheets",
      "Google Sheets",
      "sheetsmcp",
      [...googleDrive, ...google("spreadsheets.readonly", "spreadsheets")],
    ],
    [
      "slides",
      "Google Slides",
      "slidesmcp",
      [...googleDrive, ...google("presentations.readonly", "presentations")],
    ],
    [
      "chat",
      "Google Chat",
      "chatmcp",
      google(
        "chat.spaces.readonly",
        "chat.memberships.readonly",
        "chat.messages.readonly",
        "chat.messages.create",
        "chat.users.readstate",
        "chat.users.spacesettings",
      ),
    ],
    [
      "people",
      "Google Contacts",
      "people",
      google("directory.readonly", "userinfo.profile", "contacts.readonly"),
    ],
  ] satisfies Array<[string, string, string, string[]]>).map(
    ([id, name, host, scopes]): McpPreset => ({
      id: `google-${id}`,
      name,
      url: `https://${host}.googleapis.com/mcp/v1`,
      auth: "oauth",
      setup: "googlePreview",
      docs: googleDocs,
      scopes,
      // Hidden since 2026-11-08 (MIN-911, MIN-913): the developer preview
      // needs preview access and a verified OAuth app, and verifying minddy
      // with Google means a paid yearly CASA audit.
      listed: false,
    }),
  ),
  {
    id: "github",
    name: "GitHub",
    url: "https://api.githubcopilot.com/mcp/",
    auth: "bearer",
    setup: "apiKey",
    docs: "https://docs.github.com/en/copilot/how-tos/provide-context/use-mcp/use-the-github-mcp-server",
  },
  {
    id: "atlassian",
    name: "Atlassian (Jira, Confluence)",
    url: "https://mcp.atlassian.com/v2/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://support.atlassian.com/atlassian-ai-gateway/docs/get-started-with-the-atlassian-remote-mcp-server/",
  },
  {
    id: "slack",
    name: "Slack",
    url: "https://mcp.slack.com/mcp",
    auth: "oauth",
    setup: "slackApp",
    docs: "https://docs.slack.dev/ai/slack-mcp-server/",
  },
  {
    id: "figma",
    name: "Figma",
    url: "https://mcp.figma.com/mcp",
    auth: "oauth",
    setup: "approvedClient",
    docs: "https://developers.figma.com/docs/figma-mcp-server/",
    // Hidden since 2026-11-08 (MIN-913): Figma only accepts MCP clients it
    // has approved, and minddy is not one of them.
    listed: false,
  },
  {
    id: "asana",
    name: "Asana",
    url: "https://mcp.asana.com/v2/mcp",
    auth: "oauth",
    setup: "oauthApp",
    docs: "https://developers.asana.com/docs/integrating-with-asanas-mcp-server",
  },
  {
    id: "posthog",
    name: "PostHog",
    url: "https://mcp.posthog.com/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://posthog.com/docs/model-context-protocol",
  },
  {
    id: "canva",
    name: "Canva",
    url: "https://mcp.canva.com/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://www.canva.dev/docs/mcp/",
  },
  {
    id: "sentry",
    name: "Sentry",
    url: "https://mcp.sentry.dev/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://mcp.sentry.dev/",
  },
  {
    id: "supabase",
    name: "Supabase",
    url: "https://mcp.supabase.com/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://supabase.com/docs/guides/ai-tools/mcp",
  },
  {
    id: "vercel",
    name: "Vercel",
    url: "https://mcp.vercel.com",
    auth: "oauth",
    // Vercel refuses dynamic registration from clients it has not reviewed
    // (MIN-828); minddy identifies itself with its Client ID Metadata
    // Document instead (`lib/server/mcp-oauth.ts`, MIN-835).
    setup: "standard",
    docs: "https://vercel.com/docs/agent-resources/vercel-mcp",
  },
  {
    id: "stripe",
    name: "Stripe",
    url: "https://mcp.stripe.com",
    auth: "oauth",
    setup: "standard",
    docs: "https://docs.stripe.com/mcp",
  },
  {
    id: "hubspot",
    name: "HubSpot",
    url: "https://mcp.hubspot.com/",
    auth: "oauth",
    setup: "standard",
    docs: "https://developers.hubspot.com/mcp",
  },
  {
    id: "zapier",
    name: "Zapier",
    url: "https://mcp.zapier.com/api/v1/connect",
    auth: "bearer",
    setup: "apiKey",
    docs: "https://help.zapier.com/hc/en-us/articles/48308034391821-What-is-Zapier-MCP",
  },
  {
    id: "monday",
    name: "monday.com",
    url: "https://mcp.monday.com/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://developer.monday.com/docs/mcp",
  },
  {
    id: "paypal",
    name: "PayPal",
    url: "https://mcp.paypal.com/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://developer.paypal.com/ai-tools/mcp-server",
  },
  {
    id: "airtable",
    name: "Airtable",
    url: "https://mcp.airtable.com/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://support.airtable.com/articles/9897799762-using-the-airtable-mcp-server",
  },
  {
    id: "webflow",
    name: "Webflow",
    url: "https://mcp.webflow.com/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://developers.webflow.com/mcp",
  },
  {
    id: "wix",
    name: "Wix",
    url: "https://mcp.wix.com/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://dev.wix.com/docs/build-apps/develop-your-app/build-with-ai/wix-mcp",
  },
  {
    id: "gitlab",
    name: "GitLab",
    url: "https://gitlab.com/api/v4/mcp",
    auth: "bearer",
    setup: "apiKey",
    docs: "https://docs.gitlab.com/user/gitlab_mcp_server/",
  },
  {
    id: "grafana",
    name: "Grafana",
    url: "https://mcp.grafana.com/mcp",
    auth: "bearer",
    setup: "apiKey",
    docs: "https://github.com/grafana/mcp-grafana",
  },
  {
    id: "huggingface",
    name: "Hugging Face",
    url: "https://huggingface.co/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://huggingface.co/docs/hub/en/mcp",
  },
  {
    id: "cloudflare-docs",
    name: "Cloudflare Docs",
    url: "https://docs.mcp.cloudflare.com/mcp",
    auth: "none",
    setup: "standard",
    docs: "https://developers.cloudflare.com/agents/model-context-protocol/",
  },
  {
    id: "cloudflare-bindings",
    name: "Cloudflare Bindings",
    url: "https://bindings.mcp.cloudflare.com/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://developers.cloudflare.com/agents/model-context-protocol/",
  },
  {
    id: "exa",
    name: "Exa",
    url: "https://mcp.exa.ai/mcp",
    auth: "none",
    setup: "standard",
    docs: "https://docs.exa.ai/reference/mcp",
  },
  {
    id: "dropbox",
    name: "Dropbox",
    url: "https://mcp.dropbox.com/mcp",
    auth: "bearer",
    setup: "apiKey",
    docs: "https://developer.dropbox.com/docs/mcp",
  },
  {
    id: "intercom",
    name: "Intercom",
    url: "https://mcp.intercom.com/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://developers.intercom.com/docs/guides/mcp",
  },
  {
    id: "box",
    name: "Box",
    url: "https://mcp.box.com/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://developer.box.com/guides/box-mcp/",
  },
  {
    id: "clickup",
    name: "ClickUp",
    url: "https://mcp.clickup.com/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://developer.clickup.com/docs/connect-an-ai-assistant-to-clickups-mcp-server",
  },
  {
    id: "square",
    name: "Square",
    url: "https://mcp.squareup.com/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://developer.squareup.com/docs/mcp",
  },
  {
    id: "ramp",
    name: "Ramp",
    url: "https://mcp.ramp.com/mcp",
    auth: "oauth",
    setup: "standard",
    docs: "https://docs.ramp.com/agent/mcp",
  },
];

/** The presets minddy offers: the catalog minus the services a user cannot
 * connect until the provider validates minddy as a client (MIN-913). */
export const LISTED_MCP_PRESETS: McpPreset[] = MCP_PRESETS.filter(
  (preset) => preset.listed !== false,
);
