import "server-only";

import { EMAIL_COLORS as C, EMAIL_FONT as FONT, escapeEmailHtml as escapeHtml } from "@/lib/server/email-theme";
import type { Locale } from "@/i18n/config";

/**
 * The layout every product email shares (MIN-1217): minddy's mark, one white
 * card with a title, a few paragraphs, optional linked items and one button,
 * then a footer that says why the email came and how to stop it. Tables and
 * inline styles, like the invitation email (`lib/server/invitation-email.ts`
 * explains why). Every value is escaped: an announcement's text comes from an
 * administrator, and nothing here is trusted as HTML.
 */

export interface ProductEmailItem {
  title: string;
  body: string;
  link: { label: string; href: string };
}

export interface ProductEmailContent {
  locale: Locale;
  /** The origin the logo and links use. */
  origin: string;
  subject: string;
  /** The text shown after the subject in a message list. */
  preheader: string;
  title: string;
  paragraphs: readonly string[];
  items?: readonly ProductEmailItem[];
  cta?: { label: string; href: string };
  footer: {
    /** Why the person receives this email. */
    reason: string;
    unsubscribeLabel: string;
    unsubscribeUrl: string;
    settingsLabel: string;
    settingsUrl: string;
    siteName: string;
  };
}

export interface RenderedProductEmail {
  subject: string;
  text: string;
  html: string;
}

/** Only absolute http(s) URLs reach an `href`. */
function safeHref(href: string): string {
  try {
    const url = new URL(href);
    if (url.protocol === "https:" || url.protocol === "http:") return escapeHtml(url.toString());
  } catch {
    // Fall through.
  }
  return "#";
}

function paragraphHtml(text: string, top: number): string {
  return `<p style="margin:${top}px 0 0;font-family:${FONT};font-size:15px;line-height:1.6;color:${C.muted};">${escapeHtml(text)}</p>`;
}

function itemHtml(item: ProductEmailItem): string {
  return `<tr><td style="padding:16px 0 0;">
                    <p style="margin:0;font-family:${FONT};font-size:15px;line-height:1.4;font-weight:600;color:${C.title};">${escapeHtml(item.title)}</p>
                    <p style="margin:4px 0 0;font-family:${FONT};font-size:14px;line-height:1.6;color:${C.muted};">${escapeHtml(item.body)}</p>
                    <p style="margin:6px 0 0;font-family:${FONT};font-size:14px;line-height:1.6;"><a href="${safeHref(item.link.href)}" style="color:${C.accent};text-decoration:none;font-weight:500;">${escapeHtml(item.link.label)}</a></p>
                  </td></tr>`;
}

export function renderProductEmail(content: ProductEmailContent): RenderedProductEmail {
  const { footer } = content;
  const origin = content.origin.replace(/\/$/, "");
  const colon = content.locale === "fr" ? "\u00a0:" : ":";

  const textParts = [content.title, ...content.paragraphs];
  for (const item of content.items ?? []) {
    textParts.push(`${item.title}\n${item.body}\n${item.link.label}${colon} ${item.link.href}`);
  }
  if (content.cta) textParts.push(`${content.cta.label}${colon} ${content.cta.href}`);
  textParts.push(
    `${footer.reason}\n${footer.unsubscribeLabel}${colon} ${footer.unsubscribeUrl}\n${footer.settingsLabel}${colon} ${footer.settingsUrl}`,
    `${footer.siteName} — ${origin}`,
  );
  const text = textParts.join("\n\n");

  const paragraphs = content.paragraphs.map((p, index) => paragraphHtml(p, index === 0 ? 12 : 10)).join("\n                  ");
  const items = content.items?.length
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;margin:8px 0 0;">
                  ${content.items.map(itemHtml).join("\n                  ")}
                  </table>`
    : "";
  const cta = content.cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 0;border-collapse:separate;">
                    <tr>
                      <td bgcolor="${C.accent}" style="background-color:${C.accent};border-radius:999px;">
                        <a href="${safeHref(content.cta.href)}" style="display:inline-block;padding:12px 24px;font-family:${FONT};font-size:15px;font-weight:500;line-height:20px;color:${C.onAccent};text-decoration:none;border-radius:999px;">${escapeHtml(content.cta.label)}</a>
                      </td>
                    </tr>
                  </table>`
    : "";

  const html = `<!doctype html>
<html lang="${escapeHtml(content.locale)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<meta name="color-scheme" content="light" />
<meta name="supported-color-schemes" content="light" />
<title>${escapeHtml(content.subject)}</title>
</head>
<body style="margin:0;padding:0;width:100%;background-color:${C.page};-webkit-font-smoothing:antialiased;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;font-size:1px;line-height:1px;">${escapeHtml(content.preheader)}</div>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;background-color:${C.page};">
  <tr>
    <td align="center" style="padding:40px 16px;font-family:${FONT};">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="520" style="width:100%;max-width:520px;">

        <tr>
          <td style="padding:0 8px 20px;">
            <img src="${safeHref(`${origin}/web-app-manifest-192x192.png`)}" width="28" height="28" alt="" style="display:inline-block;width:28px;height:28px;vertical-align:middle;border:0;border-radius:7px;" />
            <span style="display:inline-block;vertical-align:middle;padding-left:6px;font-family:${FONT};font-size:15px;font-weight:600;letter-spacing:-0.01em;color:${C.ink};">${escapeHtml(footer.siteName)}</span>
          </td>
        </tr>

        <tr>
          <td bgcolor="${C.card}" style="background-color:${C.card};border:1px solid ${C.border};border-radius:24px;padding:36px 36px 32px;">
                  <h1 style="margin:0;font-family:${FONT};font-size:24px;line-height:1.25;font-weight:500;letter-spacing:-0.03em;color:${C.title};">${escapeHtml(content.title)}</h1>
                  ${paragraphs}
                  ${items}
                  ${cta}
          </td>
        </tr>

        <tr>
          <td style="padding:20px 8px 0;">
            <p style="margin:0;font-family:${FONT};font-size:12px;line-height:1.6;color:${C.faint};">${escapeHtml(footer.reason)}</p>
            <p style="margin:8px 0 0;font-family:${FONT};font-size:12px;line-height:1.6;color:${C.faint};"><a href="${safeHref(footer.unsubscribeUrl)}" style="color:${C.faint};text-decoration:underline;">${escapeHtml(footer.unsubscribeLabel)}</a> &nbsp;&nbsp;&nbsp; <a href="${safeHref(footer.settingsUrl)}" style="color:${C.faint};text-decoration:underline;">${escapeHtml(footer.settingsLabel)}</a> &nbsp;&nbsp;&nbsp; <a href="${safeHref(origin)}" style="color:${C.faint};text-decoration:none;">${escapeHtml(footer.siteName)}</a></p>
          </td>
        </tr>

      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

  return { subject: content.subject, text, html };
}
