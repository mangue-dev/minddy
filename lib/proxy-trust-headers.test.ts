import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type { CookieOptions } from "@supabase/ssr";

/**
 * MIN-351 — WHAT THE PROXY SAYS IN RENDERING, AND WHAT IT REPORTS TO THE BROWSER.
 *
 * Two faults which only have their address in common, `proxy.ts` :
 *
 * - **Trust headers were not sanitized.** `x-minddy-public`,
 * `x-minddy-locale`, `x-minddy-route` are proxy assertions that the
 * root layout and next-intl take at their word. Nothing prevented the client from
 * sending them himself: a `curl -H 'x-minddy-public: 1'` and the rendering of a
 * app page switched to the setting of the public site.
 * - **MIN-293 was still alive here.** `readSession` reads the session with a
 * adapter to empty `setAll`: expired token, GoTrue returns a new pair and
 * spins up the refresh token — the proxy SPENT it then threw it away. The navigator kept the old one, dead. This is the silent disconnection
 *, corrected on the route side and not on the proxy side.
 *
 * What we are mocking: `@supabase/ssr`, the only network boundary. Everything else —
 * the real proxy, its branches, its headers — executes.
 *
 * How we observe what hits the renderer: `NextResponse.next({ request })`
 * publishes the rewritten request headers as `x-middleware-request-*`, and their
 * list under `x-middleware-override-headers`. This is literally what Next
 * will return to the layout.
 */

type SetAll = (c: { name: string; value: string; options: CookieOptions }[]) => void;

/** What the lib would “render” to write on the next call to getSession. */
let refreshed: { name: string; value: string; options: CookieOptions }[] = [];
let session:
  | {
      user: { id: string; user_metadata?: Record<string, unknown> };
      access_token?: string;
    }
  | null = null;
let sessionError: { name: string; status: number; code?: string } | null = null;

vi.mock("@supabase/ssr", () => ({
  createServerClient: (_url: string, _key: string, options: { cookies: { setAll: SetAll } }) => ({
    auth: {
      getSession: async () => {
        options.cookies.setAll(refreshed);
        return { data: { session }, error: sessionError };
      },
    },
  }),
}));

const { proxy } = await import("@/proxy");

const HOST = "www.minddy.app";

function request(pathname: string, headers: Record<string, string> = {}): NextRequest {
  return new NextRequest(`https://${HOST}${pathname}`, {
    headers: { host: HOST, ...headers },
  });
}

function accessToken(userMetadata: Record<string, unknown> = {}): string {
  const payload = Buffer.from(
    JSON.stringify({ user_metadata: userMetadata }),
  ).toString("base64url");
  return `header.${payload}.signature`;
}

/** The request headers that the proxy lets pass until rendering. */
function forwardedHeaders(response: { headers: Headers }): Record<string, string> {
  const names = response.headers.get("x-middleware-override-headers");
  if (!names) return {};
  return Object.fromEntries(
    names
      .split(",")
      .map((n) => n.trim())
      .filter(Boolean)
      .map((n) => [n, response.headers.get(`x-middleware-request-${n}`) ?? ""]),
  );
}

beforeEach(() => {
  // minddy Cloud's site: a self-hosted instance sends its public pages to it (MIN-1158).
  vi.stubEnv("MINDDY_EDITION", "cloud");
  vi.stubEnv("MINDDY_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  vi.stubEnv("MINDDY_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
  refreshed = [];
  session = null;
  sessionError = null;
});

describe("backend outage fallback", () => {
  it("keeps authenticated documentation readable during a backend outage", async () => {
    session = { user: { id: "u1" } };
    sessionError = { name: "AuthRetryableFetchError", status: 522 };
    const response = await proxy(request("/fr/documentation/numo"));
    expect(response.headers.get("location")).toBeNull();
    expect(forwardedHeaders(response)["x-minddy-locale"]).toBe("fr");
  });

  it("detects the documentation welcome language and preserves the query", async () => {
    const response = await proxy(request("/docs?q=numo", { "accept-language": "de-DE,de;q=0.9" }));
    expect(new URL(response.headers.get("location")!).pathname).toBe("/de/dokumentation");
    expect(new URL(response.headers.get("location")!).search).toBe("?q=numo");
  });

  it.each(["/fr/documentation/numo?q=help#permissions", "/fr/auto-hebergement/installer?route=team", "/self-hosting"])("returns a connected reader to their public guide from login: %s", async target => {
    session = { user: { id: "u1" } };
    const response = await proxy(request("/login?redirect=" + encodeURIComponent(target)));
    const destination = new URL(response.headers.get("location")!);
    expect(destination.pathname + destination.search + destination.hash).toBe(target);
  });
  it.each(["/", "/login", "/home"])(
    "redirects %s to the retryable recovery page on a Supabase 522",
    async (pathname) => {
      sessionError = { name: "AuthRetryableFetchError", status: 522 };

      const response = await proxy(request(pathname));
      const location = new URL(response.headers.get("location")!);

      expect(response.status).toBe(307);
      expect(location.pathname).toBe("/server-unavailable");
      expect(location.searchParams.get("retry")).toBe(pathname);
      expect(response.headers.get("cache-control")).toBe("private, no-store");
      expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    },
  );

  it("serves the recovery page without querying Supabase again", async () => {
    sessionError = { name: "AuthRetryableFetchError", status: 522 };

    const response = await proxy(
      request("/server-unavailable?retry=%2Fhome&locale=fr"),
    );

    expect(response.status).toBe(200);
    expect(forwardedHeaders(response)["x-minddy-locale"]).toBe("fr");
    expect(forwardedHeaders(response)["x-minddy-public"]).toBe("1");
  });

  it("keeps normal authentication failures on the sign-in path", async () => {
    sessionError = { name: "AuthApiError", status: 401 };

    const response = await proxy(request("/home"));
    const location = new URL(response.headers.get("location")!);

    expect(location.pathname).toBe("/login");
  });
});

describe("trusted headers sent by the client", () => {
  it.each([
    ["/login", "une route publique"],
    ["/home", "une route de l'app"],
    ["/f/tok", "un board public"],
  ])("n'atteint pas le rendu sur %s (%s)", async (pathname) => {
    // /home is protected: a session, otherwise we redirect to /login.
    session = { user: { id: "u1" } };

    const response = await proxy(
      request(pathname, {
        "x-minddy-public": "1",
        "x-minddy-locale": "fr",
        "x-minddy-route": "pricing",
        "x-minddy-theme": "dark",
      }),
    );

    const forwarded = forwardedHeaders(response);
    expect(forwarded["x-minddy-locale"]).toBeUndefined();
    expect(forwarded["x-minddy-route"]).toBeUndefined();
    expect(forwarded["x-minddy-theme"]).toBeUndefined();
    // `/f/` is a public site: the proxy sets the flag ITSELF. What
    // counts is that it comes from him — hence the systematic cleaning, including
    // where the final value is the same.
    if (!pathname.startsWith("/f/")) {
      expect(forwarded["x-minddy-public"]).toBeUndefined();
    }
  });

  it("lets the proxy set its own on a localized public page", async () => {
    const response = await proxy(request("/fr/tarifs", { "x-minddy-public": "0" }));
    const forwarded = forwardedHeaders(response);

    expect(forwarded["x-minddy-public"]).toBe("1");
    expect(forwarded["x-minddy-locale"]).toBe("fr");
    expect(forwarded["x-minddy-route"]).toBe("pricing");
  });
});

describe("cookies refreshed while reading the session (MIN-293)", () => {
  const OPTIONS = { path: "/", sameSite: "lax" as const };

  beforeEach(() => {
    refreshed = [
      { name: "sb-access-token", value: "neuf", options: OPTIONS },
      { name: "sb-refresh-token", value: "aussi-neuf", options: OPTIONS },
    ];
  });

  it("clears an invalid refresh token on the protected-page sign-in redirect", async () => {
    sessionError = { name: "AuthApiError", status: 400, code: "refresh_token_not_found" };
    refreshed = [{ name: "sb-project-auth-token", value: "", options: { ...OPTIONS, maxAge: 0 } }];
    const response = await proxy(request("/home"));
    expect(new URL(response.headers.get("location")!).pathname).toBe("/login");
    expect(response.cookies.get("sb-project-auth-token")).toMatchObject({ value: "", maxAge: 0 });
  });

  it("preserves rotated cookies when redirecting to the MFA challenge", async () => {
    session = { user: { id: "u1" }, access_token: `header.${Buffer.from(JSON.stringify({ aal: "aal1", amr: [{ method: "password" }], app_metadata: { mfa_enabled: true } })).toString("base64url")}.signature` };
    const response = await proxy(request("/home"));
    expect(new URL(response.headers.get("location")!).pathname).toBe("/login");
    expect(response.cookies.get("sb-access-token")?.value).toBe("neuf");
  });

  it("returns the /login response for a signed-out visitor", async () => {
    const response = await proxy(request("/login"));

    expect(response.cookies.get("sb-access-token")?.value).toBe("neuf");
    expect(response.cookies.get("sb-refresh-token")?.value).toBe("aussi-neuf");
  });

  it("returns the REDIRECT to /home for an already signed-in visitor", async () => {
    session = { user: { id: "u1" } };

    const response = await proxy(request("/login"));

    expect(response.status).toBe(307);
    expect(response.cookies.get("sb-access-token")?.value).toBe("neuf");
  });

  it.each(["/login", "/signup"])(
    "sends a signed-in visitor holding an invitation link from %s to the invitation page",
    async (pathname) => {
      session = { user: { id: "u1" } };

      const response = await proxy(request(`${pathname}?invite=tok_123`));

      expect(response.status).toBe(307);
      expect(new URL(response.headers.get("location")!).pathname).toBe("/invitations/tok_123");
    },
  );

  it("remembers an invite link through the email confirmation, then spends it once (MIN-1105)", async () => {
    const signedOut = await proxy(request("/signup?join=link_456"));
    expect(signedOut.cookies.get("minddy_auth_return")?.value).toBe("/join/link_456");

    session = { user: { id: "u1" } };
    const back = await proxy(request("/login", { cookie: "minddy_auth_return=%2Fjoin%2Flink_456" }));
    expect(new URL(back.headers.get("location")!).pathname).toBe("/join/link_456");
    expect(back.cookies.get("minddy_auth_return")?.value).toBe("");
  });

  it("spends it on the first arrival on Home after a password sign-in (MIN-1105)", async () => {
    // Confirmed on another device, then signed in here: the form itself
    // goes to /home and never comes back through /login.
    session = { user: { id: "u1" } };
    const home = await proxy(request("/home", { cookie: "minddy_auth_return=%2Finvitations%2Ftok_789" }));
    expect(new URL(home.headers.get("location")!).pathname).toBe("/invitations/tok_789");
    expect(home.cookies.get("minddy_auth_return")?.value).toBe("");

    const other = await proxy(request("/inbox", { cookie: "minddy_auth_return=%2Finvitations%2Ftok_789" }));
    expect(other.headers.get("location")).toBeNull();
  });

  it("ignores a stored destination that is not an invitation page", async () => {
    session = { user: { id: "u1" } };
    const response = await proxy(request("/login", { cookie: "minddy_auth_return=https%3A%2F%2Fevil.test" }));
    expect(new URL(response.headers.get("location")!).pathname).toBe("/home");
  });

  it("returns the landing page served to a signed-out visitor", async () => {
    const response = await proxy(request("/"));

    expect(response.cookies.get("sb-access-token")?.value).toBe("neuf");
  });

  it("porte `Secure` en production, pas en développement", async () => {
    const response = await proxy(request("/login"));
    // The test runs in NODE_ENV=test: the flag follows `production`, like the
    // three more cookies handwritten by the repository.
    expect(response.cookies.get("sb-access-token")?.secure).toBe(
      process.env.NODE_ENV === "production",
    );
  });
});

describe("account theme header (x-minddy-theme)", () => {
  it.each(["light", "dark", "system"] as const)(
    "asserts the saved theme on app routes: %s",
    async (theme) => {
      session = {
        user: { id: "u1", user_metadata: { theme } },
        access_token: accessToken({ theme }),
      };

      const response = await proxy(request("/home"));

      expect(forwardedHeaders(response)["x-minddy-theme"]).toBe(theme);
    },
  );

  it("asserts nothing when the account never chose a theme", async () => {
    session = { user: { id: "u1" } };

    const response = await proxy(request("/home"));

    expect(forwardedHeaders(response)["x-minddy-theme"]).toBeUndefined();
  });

  it("treats an invalid metadata value as no theme at all", async () => {
    session = {
      user: { id: "u1", user_metadata: { theme: "neon" } },
    };

    const response = await proxy(request("/home"));

    expect(forwardedHeaders(response)["x-minddy-theme"]).toBeUndefined();
  });

  it("never asserts it on public pages", async () => {
    session = { user: { id: "u1", user_metadata: { theme: "dark" } } };

    const response = await proxy(request("/fr/tarifs"));

    expect(forwardedHeaders(response)["x-minddy-theme"]).toBeUndefined();
    expect(forwardedHeaders(response)["x-minddy-public"]).toBe("1");
  });

  it("keeps the refreshed session cookies across the response rebuild (MIN-293)", async () => {
    // Asserting the theme rebuilds the NextResponse; a naive rebuild drops
    // the cookies the session read has just rotated, and the next refresh
    // dies in refresh_token_not_found.
    const OPTIONS = { path: "/", sameSite: "lax" as const };
    refreshed = [
      { name: "sb-access-token", value: "neuf", options: OPTIONS },
      { name: "sb-refresh-token", value: "aussi-neuf", options: OPTIONS },
    ];
    session = {
      user: { id: "u1", user_metadata: { theme: "light" } },
      access_token: accessToken({ theme: "light" }),
    };

    const response = await proxy(request("/home"));

    expect(forwardedHeaders(response)["x-minddy-theme"]).toBe("light");
    expect(response.cookies.get("sb-access-token")?.value).toBe("neuf");
    expect(response.cookies.get("sb-refresh-token")?.value).toBe("aussi-neuf");
    // The other proxy assertions survive the rebuild too.
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
  });

  it("never reads the unverified user object returned by getSession", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    session = {
      user: new Proxy(
        { id: "u1", user_metadata: { theme: "dark" } },
        {
          get(target, property) {
            console.warn("unverified session.user was read");
            return target[property as keyof typeof target];
          },
        },
      ),
      access_token: accessToken({ theme: "dark" }),
    };

    const response = await proxy(request("/home"));

    expect(forwardedHeaders(response)["x-minddy-theme"]).toBe("dark");
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("account palette headers (MIN-696)", () => {
  it("asserts both palettes and the glass toggle from the session metadata", async () => {
    const meta = { theme_light: "nord-light", theme_dark: "catppuccin-mocha", theme_transparency: false };
    session = { user: { id: "u1", user_metadata: meta }, access_token: accessToken(meta) };

    const forwarded = forwardedHeaders(await proxy(request("/home")));

    expect(forwarded["x-minddy-theme-light"]).toBe("nord-light");
    expect(forwarded["x-minddy-theme-dark"]).toBe("catppuccin-mocha");
    expect(forwarded["x-minddy-transparency"]).toBe("off");
    // No mode was ever chosen: the mode header stays absent on its own.
    expect(forwarded["x-minddy-theme"]).toBeUndefined();
  });

  it("asserts the Minddy defaults when the account has no palette, and rejects opposite-mode ids", async () => {
    const meta = { theme_light: "solarized-dark" };
    session = { user: { id: "u1", user_metadata: meta }, access_token: accessToken(meta) };

    const forwarded = forwardedHeaders(await proxy(request("/home")));

    expect(forwarded["x-minddy-theme-light"]).toBe("minddy-light");
    expect(forwarded["x-minddy-theme-dark"]).toBe("minddy-dark");
    expect(forwarded["x-minddy-transparency"]).toBe("on");
  });

  it("strips client-sent palette headers on public pages", async () => {
    session = null;
    const response = await proxy(
      request("/fr/tarifs", { "x-minddy-theme-dark": "nord-dark", "x-minddy-transparency": "off" }),
    );

    expect(forwardedHeaders(response)["x-minddy-theme-dark"]).toBeUndefined();
    expect(forwardedHeaders(response)["x-minddy-transparency"]).toBeUndefined();
  });
});

describe("report-only script policy (MIN-999)", () => {
  it.each(["/login", "/home", "/f/tok"])(
    "gives %s one nonce, in the response policy and in what reaches rendering",
    async (pathname) => {
      // Signed in, /login would redirect to /home before rendering anything.
      session = pathname === "/login" ? null : { user: { id: "u1" } };
      const response = await proxy(request(pathname, {
        // A client-sent policy would choose the nonce Next stamps.
        "content-security-policy": "script-src 'nonce-attacker'",
        "content-security-policy-report-only": "script-src 'nonce-attacker'",
        "x-minddy-nonce": "attacker",
      }));
      const policy = response.headers.get("content-security-policy-report-only") ?? "";
      const nonce = /'nonce-([^']+)'/.exec(policy)?.[1];
      expect(nonce).toBeTruthy();
      expect(nonce).not.toBe("attacker");
      expect(response.headers.get("reporting-endpoints")).toContain("/api/csp-report");

      const forwarded = forwardedHeaders(response);
      expect(forwarded["x-minddy-nonce"]).toBe(nonce);
      expect(forwarded["content-security-policy-report-only"]).toContain(`'nonce-${nonce}'`);
      expect(forwarded["content-security-policy"]).toBeUndefined();
    },
  );

  it.each(["/", "/fr/tarifs", "/docs", "/fr/documentation/numo"])(
    "gives the CDN-cached page %s a policy without a nonce",
    async (pathname) => {
      session = null;
      const response = await proxy(request(pathname, { "x-minddy-nonce": "attacker" }));
      const policy = response.headers.get("content-security-policy-report-only") ?? "";
      expect(policy).toContain("require-trusted-types-for 'script'");
      expect(policy).not.toContain("nonce-");
      expect(policy).not.toContain("script-src");
      const forwarded = forwardedHeaders(response);
      expect(forwarded["x-minddy-nonce"]).toBeUndefined();
      expect(forwarded["content-security-policy-report-only"]).toBeUndefined();
    },
  );

  it("draws a new nonce for each request", async () => {
    const nonceOf = async () =>
      /'nonce-([^']+)'/.exec((await proxy(request("/login"))).headers.get("content-security-policy-report-only") ?? "")?.[1];
    expect(await nonceOf()).not.toBe(await nonceOf());
  });
});

// MIN-1106: a sign-in that went straight to the invitation page left the
// remembered destination behind, and the next /home bounced back to it.
describe("the remembered invitation destination", () => {
  it("is spent when the signed-in person reaches the page it names", async () => {
    session = { user: { id: "u1" }, access_token: accessToken() };
    const response = await proxy(request("/invitations/token-1", {
      cookie: "minddy_auth_return=%2Finvitations%2Ftoken-1",
    }));
    expect(response.headers.get("location")).toBeNull();
    expect(response.cookies.get("minddy_auth_return")?.value).toBe("");
  });

  it("stays for another page", async () => {
    session = { user: { id: "u1" }, access_token: accessToken() };
    const response = await proxy(request("/projects", {
      cookie: "minddy_auth_return=%2Finvitations%2Ftoken-1",
    }));
    expect(response.cookies.get("minddy_auth_return")).toBeUndefined();
  });
});
