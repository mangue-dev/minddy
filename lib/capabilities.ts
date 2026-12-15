/**
 * Pure catalog of infrastructures on which minddy can depend.
 *
 * It does not read `process.env` itself: the server passes it its environment,
 * and the tests can thus prove that an empty installation does not activate anything.
 */
export type CapabilityRequirement = "required" | "replaceable" | "optional";
export type CapabilityState = "ready" | "disabled" | "incomplete" | "external";

export type CapabilityId =
  | "supabase"
  | "storage"
  | "managedBilling"
  | "managedAi"
  | "instanceAi"
  | "scheduler"
  | "analytics"
  | "transactionalEmail"
  | "authEmail"
  | "webPush"
  | "apns"
  | "wns"
  | "github"
  | "gitlab";

export interface CapabilityStatus {
  id: CapabilityId;
  requirement: CapabilityRequirement;
  state: CapabilityState;
  configured: boolean;
  missing: string[];
  diagnostic: string;
  /** The model roles the instance AI runs (MIN-1182); only on `instanceAi`. */
  roles?: AiModelRole[];
}

export type CapabilityEnvironment = Record<string, string | undefined>;

import { resolveDeploymentEdition } from "@/lib/env";
import {
  isForgeRelayOptedOut,
  resolveForgeRelayConfig,
} from "@/lib/forge-relay";
import { isLoopbackOrigin } from "@/lib/local-owner-admin";
import type { AiModelRole } from "@/lib/ai-surfaces";
import { instanceAiProvidersIn, instanceAiRoles } from "@/lib/instance-ai-providers";
import { resolveVapidSubject, resolveWebPushKeySource } from "@/lib/web-push-config";

/**
 * Who can open the instance's public address (MIN-867): only this computer
 * (`local`), the devices of a private network or VPN (`network`), or anyone
 * (`public`). Inbound integrations and every link the instance hands out (the
 * collaboration board, a shared page or view, an invitation) only reach as far
 * as this address does.
 */
export type PublicReachability = "local" | "network" | "public";

const PRIVATE_HOST_SUFFIXES = [
  ".local",
  ".lan",
  ".home",
  ".internal",
  ".intranet",
  ".localdomain",
  ".home.arpa",
];

function isPrivateIpv4(hostname: string): boolean {
  const match = /^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(hostname);
  if (!match) return false;
  const [a, b] = [Number(match[1]), Number(match[2])];
  return (
    a === 10 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254) ||
    // Carrier-grade NAT space, which Tailscale and other VPNs hand out.
    (a === 100 && b >= 64 && b <= 127)
  );
}

/**
 * The reach of an origin, read from its host name alone: no DNS lookup and no
 * network call. A name that resolves to a private address but looks public
 * counts as public, so the interface never hides what might work.
 */
export function originReachability(value: string | undefined): PublicReachability {
  if (isLoopbackOrigin(value)) return "local";
  let hostname: string;
  try {
    // A fully qualified name may end with a dot (`localhost.`, `nas.local.`).
    hostname = new URL(value?.trim() ?? "").hostname.toLowerCase().replace(/\.$/, "");
  } catch {
    return "public";
  }
  // `*.localhost` always resolves to this computer (RFC 6761).
  if (hostname === "localhost" || hostname.endsWith(".localhost")) return "local";
  if (hostname === "0.0.0.0" || hostname === "[::]") return "local";
  // An IPv4 address written as IPv6 (`[::ffff:192.168.1.50]`, which the URL
  // parser turns into `[::ffff:c0a8:132]`) reaches as far as the IPv4 one.
  const mapped = /^\[::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})\]$/.exec(hostname);
  if (mapped) {
    const [high, low] = [parseInt(mapped[1], 16), parseInt(mapped[2], 16)];
    const ipv4 = `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`;
    if (ipv4.startsWith("127.") || ipv4 === "0.0.0.0") return "local";
    return isPrivateIpv4(ipv4) ? "network" : "public";
  }
  if (isPrivateIpv4(hostname)) return "network";
  if (hostname.startsWith("[")) {
    // Unique local (fc00::/7) and link-local (fe80::/10) IPv6 addresses: the
    // first group has its four digits, or it would be a smaller number.
    return /^\[(f[cd][0-9a-f]{2}|fe[89ab][0-9a-f]):/.test(hostname) ? "network" : "public";
  }
  if (!hostname.includes(".")) return "network";
  return PRIVATE_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix)) ? "network" : "public";
}

/**
 * Whether people can be invited into a project (MIN-1166). An instance only
 * this computer can open has nobody else to invite: an invitation, an invite
 * link and joining a project all need someone who can reach it.
 */
export function invitationsReachPeople(reachability: PublicReachability): boolean {
  return reachability !== "local";
}

/**
 * The reach of this instance. The Cloud edition is always public: its
 * development servers run on localhost but stand for the hosted service. An
 * invalid edition reads as public too, since startup refuses it anyway.
 */
export function resolvePublicReachability(env: CapabilityEnvironment): PublicReachability {
  let edition: ReturnType<typeof resolveDeploymentEdition>;
  try {
    edition = resolveDeploymentEdition(env);
  } catch {
    return "public";
  }
  return edition === "self-hosted" ? originReachability(env.MINDDY_PUBLIC_APP_URL) : "public";
}

const present = (env: CapabilityEnvironment, key: string): boolean =>
  Boolean(env[key]?.trim());

function missing(env: CapabilityEnvironment, keys: string[]): string[] {
  return keys.filter((key) => !present(env, key));
}

function status(params: {
  id: CapabilityId;
  requirement: CapabilityRequirement;
  state: CapabilityState;
  missing?: string[];
  diagnostic: string;
}): CapabilityStatus {
  return {
    id: params.id,
    requirement: params.requirement,
    state: params.state,
    configured: params.state === "ready" || params.state === "external",
    missing: params.missing ?? [],
    diagnostic: params.diagnostic,
  };
}

function optIn(
  env: CapabilityEnvironment,
  params: {
    id: CapabilityId;
    requirement: CapabilityRequirement;
    flag: string;
    keys: string[];
    ready: string;
  },
): CapabilityStatus {
  const explicit = env[params.flag]?.trim();
  if (explicit !== "1") {
    return status({
      ...params,
      state: "disabled",
      diagnostic: `${params.flag}=1 is required to enable this capability.`,
    });
  }
  const absent = missing(env, params.keys);
  return absent.length === 0
    ? status({ ...params, state: "ready", diagnostic: params.ready })
    : status({
        ...params,
        state: "incomplete",
        missing: absent,
        diagnostic: `Configuration incomplete; missing: ${absent.join(", ")}.`,
      });
}

function cloudOptIn(
  env: CapabilityEnvironment,
  edition: ReturnType<typeof resolveDeploymentEdition>,
  params: Parameters<typeof optIn>[1],
): CapabilityStatus {
  if (edition !== "cloud") {
    return status({
      ...params,
      state: "disabled",
      diagnostic: `${params.id} is only available when MINDDY_EDITION=cloud.`,
    });
  }
  return optIn(env, params);
}

/**
 * Whether Supabase Auth delivers its own mail: the sign-up confirmation and
 * the password recovery link (MIN-855). minddy cannot see the SMTP settings of
 * a Supabase project, so the operator states it with `MINDDY_AUTH_EMAIL`.
 * Unset, Cloud delivers, and the full self-hosted profile delivers when its
 * environment names a real SMTP host rather than the upstream placeholder.
 *
 * Without it, sign-up creates the account at once and "Forgot password" sends
 * the person to an administrator, who can generate a reset link.
 */
export function resolveAuthEmail(
  env: CapabilityEnvironment,
  edition: ReturnType<typeof resolveDeploymentEdition>,
): CapabilityStatus {
  const explicit = env.MINDDY_AUTH_EMAIL?.trim();
  const smtpHost = env.SMTP_HOST?.trim();
  const inferred =
    edition === "cloud" || (Boolean(smtpHost) && smtpHost !== "supabase-mail");
  const enabled = explicit === "1" ? true : explicit === "0" ? false : inferred;
  return status({
    id: "authEmail",
    requirement: "optional",
    state: enabled ? "external" : "disabled",
    diagnostic: enabled
      ? "Supabase Auth sends the sign-up confirmation and password recovery mail."
      : "Auth mail is off: accounts are created without email confirmation and password resets go through an administrator. Set MINDDY_AUTH_EMAIL=1 once Supabase Auth has SMTP.",
  });
}

/** Resolves all capabilities, without SDK import or network calls. */
export function resolveCapabilities(env: CapabilityEnvironment): Record<CapabilityId, CapabilityStatus> {
  const edition = resolveDeploymentEdition(env);
  const supabaseMissing = missing(env, [
    "MINDDY_PUBLIC_SUPABASE_URL",
    "MINDDY_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
  ]);
  const supabase = status({
    id: "supabase",
    requirement: "required",
    state: supabaseMissing.length === 0 ? "ready" : "incomplete",
    missing: supabaseMissing,
    diagnostic:
      supabaseMissing.length === 0
        ? "Supabase database, Auth and Realtime are configured."
        : `Core unavailable; missing: ${supabaseMissing.join(", ")}.`,
  });

  const billing = cloudOptIn(env, edition, {
    id: "managedBilling",
    requirement: "optional",
    flag: "MINDDY_MANAGED_BILLING",
    keys: [
      "STRIPE_SECRET_KEY",
      "STRIPE_WEBHOOK_SECRET",
      "STRIPE_PRICE_ID_CLOUD",
      "STRIPE_PRICE_ID_CLOUD_YEARLY",
    ],
    ready: "Managed billing through Stripe Managed Payments is enabled.",
  });
  const sharedAi = cloudOptIn(env, edition, {
    id: "managedAi",
    requirement: "replaceable",
    flag: "MINDDY_MANAGED_AI",
    keys: ["OPENROUTER_API_KEY"],
    ready: "Managed OpenRouter quota is enabled; BYOK remains an alternative.",
  });
  // Billed plans pay with per-account OpenRouter keys (MIN-761), which the
  // management key issues; without it, billed AI calls are refused.
  const managedAi = sharedAi.state === "ready" && billing.state === "ready" &&
    !present(env, "OPENROUTER_MANAGEMENT_KEY") && !present(env, "OPENROUTER_PROVISIONING_KEY")
    ? status({
        id: "managedAi",
        requirement: "replaceable",
        state: "incomplete",
        missing: ["OPENROUTER_MANAGEMENT_KEY"],
        diagnostic: "Configuration incomplete; missing: OPENROUTER_MANAGEMENT_KEY (per-account keys for billed plans).",
      })
    : sharedAi;
  // The instance AI (MIN-860): on a self-hosted instance, the providers the
  // administrator shares with every account (MIN-852: any provider an
  // account can connect, added in Administration → AI). Optional: without
  // one each account adds its own provider key. Minddy Cloud has its plan AI
  // instead.
  const instanceAiProviders = instanceAiProvidersIn(env);
  const instanceAi = edition === "cloud"
    ? status({
        id: "instanceAi",
        requirement: "optional",
        state: "disabled",
        diagnostic: "Minddy Cloud serves its plan AI (managedAi) instead of an instance AI.",
      })
    : {
        ...status({
          id: "instanceAi",
          requirement: "optional",
          state: instanceAiProviders.length > 0 ? "ready" : "disabled",
          diagnostic: instanceAiProviders.length > 0
            ? `The instance AI is on (${instanceAiProviders.join(", ")}): every account can use it; personal provider keys remain an alternative.`
            : "No instance AI: each account adds its own AI provider key. Add a provider in Administration → AI (or set OPENROUTER_API_KEY) to share one with every account.",
        }),
        roles: instanceAiRoles(instanceAiProviders),
      };

  const clientAnalytics = present(env, "MINDDY_PUBLIC_POSTHOG_KEY") &&
    present(env, "MINDDY_PUBLIC_POSTHOG_HOST");
  const serverAnalytics = present(env, "POSTHOG_API_KEY") && present(env, "POSTHOG_HOST");
  const analyticsMissing = clientAnalytics || serverAnalytics
    ? []
    : ["MINDDY_PUBLIC_POSTHOG_KEY + MINDDY_PUBLIC_POSTHOG_HOST or POSTHOG_API_KEY + POSTHOG_HOST"];
  const analytics = status({
    id: "analytics",
    requirement: "optional",
    state: analyticsMissing.length === 0 ? "ready" : "disabled",
    missing: analyticsMissing,
    diagnostic:
      analyticsMissing.length === 0
        ? "PostHog analytics is configured."
        : "Analytics is disabled; no PostHog SDK is initialized and no event is sent.",
  });

  const emailProvider = env.EMAIL_PROVIDER?.trim();
  const emailMissing = missing(env, ["RESEND_API_KEY"]);
  if (!present(env, "FEEDBACK_EMAIL_FROM")) emailMissing.push("FEEDBACK_EMAIL_FROM");
  if (!present(env, "INVITATION_EMAIL_FROM")) emailMissing.push("INVITATION_EMAIL_FROM");
  const transactionalEmail =
    emailProvider !== "resend"
      ? status({
          id: "transactionalEmail",
          requirement: "replaceable",
          state: "disabled",
          diagnostic:
            "Application email is disabled. Set EMAIL_PROVIDER=resend with explicit senders, or configure SMTP in Supabase for Auth mail.",
        })
      : emailMissing.length === 0
        ? status({
            id: "transactionalEmail",
            requirement: "replaceable",
            state: "ready",
            diagnostic: "Resend application email is explicitly enabled.",
          })
        : status({
            id: "transactionalEmail",
            requirement: "replaceable",
            state: "incomplete",
            missing: emailMissing,
            diagnostic: `Resend selected but configuration is missing: ${emailMissing.join(", ")}.`,
          });

  const authEmail = resolveAuthEmail(env, edition);

  // Web Push (MIN-856): the file's VAPID pair, else the one a self-hosted
  // instance generates for itself; the subject defaults to its HTTPS address.
  const webPushKeys = resolveWebPushKeySource(env);
  const webPushSubject = resolveVapidSubject(env);
  const webPushMissing = webPushKeys.source === "partial"
    ? [...webPushKeys.missing]
    : webPushKeys.source === "none"
      ? ["MINDDY_PUBLIC_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY"]
      : [];
  if (webPushSubject.subject === null) {
    webPushMissing.push(webPushSubject.reason === "invalid"
      ? "VAPID_SUBJECT (mailto: or https:)"
      : "VAPID_SUBJECT (mailto: or https:) or an HTTPS MINDDY_PUBLIC_APP_URL");
  }
  const apnsMissing = missing(env, [
    "APNS_TEAM_ID",
    "APNS_KEY_ID",
    "APNS_PRIVATE_KEY",
  ]);
  if (!present(env, "APNS_BUNDLE_ID")) {
    apnsMissing.push("APNS_BUNDLE_ID");
  }
  const wnsMissing = missing(env, [
    "WNS_TENANT_ID",
    "WNS_APP_ID",
    "WNS_CLIENT_SECRET",
  ]);
  const gitStateMissing = missing(env, ["GIT_STATE_SECRET"]);
  const githubMissing = missing(env, [
    "GITHUB_APP_ID",
    "GITHUB_APP_SLUG",
    "GITHUB_APP_PRIVATE_KEY",
    "GIT_STATE_SECRET",
  ]);
  const forgeTokenSecret = (
    env.GIT_TOKEN_ENCRYPTION_SECRET ?? env.GITLAB_TOKEN_ENCRYPTION_SECRET
  )?.trim();
  const gitlabSecret = Boolean(forgeTokenSecret && forgeTokenSecret.length >= 32);
  const relayMissing = [
    ...gitStateMissing,
    ...(gitlabSecret ? [] : ["GIT_TOKEN_ENCRYPTION_SECRET (at least 32 characters)"]),
  ];
  const gitlabMissing = [
    ...missing(env, ["GITLAB_OAUTH_CLIENT_ID", "GITLAB_OAUTH_CLIENT_SECRET", "GIT_STATE_SECRET"]),
    ...(gitlabSecret ? [] : ["GIT_TOKEN_ENCRYPTION_SECRET"]),
  ];

  const optional = (
    id: CapabilityId,
    absent: string[],
    ready: string,
    off: string,
  ): CapabilityStatus =>
    status({
      id,
      requirement: "optional",
      state: absent.length === 0 ? "ready" : "disabled",
      missing: absent,
      diagnostic:
        absent.length === 0 ? ready : `${off} Missing: ${absent.join(", ")}.`,
    });

  /**
   * A git provider served either by the operator-owned app (local
   * credentials, precedence for new connections when both are configured) or
   * by the managed forge relay (docs/managed-forge-relay-plan.md). The relay
   * is a REPLACEABLE provider with three activation shapes, in order:
   * explicit relay variables (pinned control plane), then automatic
   * provisioning — the DEFAULT on a self-hosted edition without local app,
   * where credentials are issued on first connect and stored in the instance
   * database — and finally `MINDDY_FORGE_RELAY=0`, which disables it exactly
   * like a missing local app. Note this is the CONFIGURATION-level view:
   * each connection also carries a `source` marker, and token routing
   * follows the channel the connection was actually established through
   * until it is reconnected.
   */
  const gitProvider = (
    id: CapabilityId,
    localMissing: string[],
    relayMissing: string[],
    localReady: string,
    localOff: string,
    relayReady: string,
    autoReady: string,
  ): CapabilityStatus => {
    if (localMissing.length === 0) {
      return status({
        id,
        requirement: "optional",
        state: "ready",
        diagnostic: localReady,
      });
    }
    if (resolveForgeRelayConfig(env)) {
      return relayMissing.length === 0
        ? status({
            id,
            requirement: "replaceable",
            state: "ready",
            diagnostic: relayReady,
          })
        : status({
            id,
            requirement: "replaceable",
            state: "incomplete",
            missing: relayMissing,
            diagnostic: `Managed forge relay selected but configuration is missing: ${relayMissing.join(", ")}.`,
          });
    }
    if (
      resolveDeploymentEdition(env) === "self-hosted" &&
      !isForgeRelayOptedOut(env)
    ) {
      // Automatic provisioning removes only the CLOUD-side app credentials:
      // the instance-side secrets (git state signing, token encryption) stay
      // required — relayed tokens and claim states use them exactly like the
      // pinned-relay path.
      return relayMissing.length === 0
        ? status({
            id,
            requirement: "replaceable",
            state: "ready",
            diagnostic: autoReady,
          })
        : status({
            id,
            requirement: "replaceable",
            state: "incomplete",
            missing: relayMissing,
            diagnostic: `Managed forge relay is selected by default but configuration is missing: ${relayMissing.join(", ")}.`,
          });
    }
    return status({
      id,
      requirement: "optional",
      state: "disabled",
      missing: localMissing,
      diagnostic: `${localOff} Missing: ${localMissing.join(", ")}.`,
    });
  };

  return {
    supabase,
    storage: status({
      id: "storage",
      requirement: "required",
      state: supabase.state,
      missing: supabase.missing,
      diagnostic:
        supabase.state === "ready"
          ? "Supabase Storage is the core storage backend."
          : "Storage unavailable until the required Supabase stack is configured.",
    }),
    managedBilling: billing,
    managedAi,
    instanceAi,
    scheduler:
      !present(env, "CRON_SECRET")
          ? status({
              id: "scheduler",
              requirement: "replaceable",
              state: "disabled",
              missing: ["CRON_SECRET"],
              diagnostic:
                "Background jobs are disabled; configure CRON_SECRET and an HTTP scheduler to enable them.",
            })
          : status({
              id: "scheduler",
              requirement: "replaceable",
              state: "external",
              diagnostic:
                "Cron routes are enabled and authenticated for the configured external scheduler.",
            }),
    analytics,
    transactionalEmail,
    authEmail,
    webPush: optional(
      "webPush",
      webPushMissing,
      webPushKeys.source === "instance"
        ? "Web Push is configured with the instance's own VAPID pair."
        : "Web Push is configured.",
      "Web Push is disabled; inbox notifications continue without network delivery.",
    ),
    apns: optional(
      "apns",
      apnsMissing,
      "APNs is configured.",
      "APNs is disabled; no connection to Apple is opened.",
    ),
    wns: optional(
      "wns",
      wnsMissing,
      "WNS is configured.",
      "WNS is disabled; no connection to Microsoft is opened.",
    ),
    github: gitProvider(
      "github",
      githubMissing,
      relayMissing,
      "GitHub App integration is configured (operator-owned app).",
      "GitHub integration is hidden because its configuration is absent or incomplete.",
      "GitHub integration is served by the managed forge relay.",
      "GitHub integration connects through the managed forge relay; credentials are provisioned automatically on first connect.",
    ),
    gitlab: gitProvider(
      "gitlab",
      gitlabMissing,
      // Relayed tokens are stored instance-side (encrypted at rest), so the
      // relay path requires the same encryption secret as the local one —
      // without it the connect flow would fail at encrypt time after Cloud
      // had already consumed the brokered delivery.
      relayMissing,
      "GitLab OAuth integration is configured (operator-owned app).",
      "GitLab integration is hidden because its configuration is absent or incomplete.",
      "GitLab integration is served by the managed forge relay.",
      "GitLab integration connects through the managed forge relay; credentials are provisioned automatically on first connect.",
    ),
  };
}
