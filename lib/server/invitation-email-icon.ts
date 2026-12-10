import "server-only";

import sharp from "sharp";
import { IMAGE_INPUT_LIMITS } from "@/lib/server/image-input";
import { downloadProjectIcon } from "@/lib/server/project-icon";
import {
  ORB_IMAGE_CSS_RADIUS,
  ORB_IMAGE_CSS_SIZE,
  ORB_IMAGE_PX,
} from "@/lib/server/project-orb-image";
import type { InlineEmailImage } from "@/lib/server/invitation-email";

/** The `cid:` the invitation email's HTML refers to. */
export const PROJECT_ICON_CONTENT_ID = "project-icon";

/** Painted at 2x, like the orb, so the icon stays sharp on retina screens. */
const RADIUS_PX = ORB_IMAGE_CSS_RADIUS * (ORB_IMAGE_PX / ORB_IMAGE_CSS_SIZE);

/**
 * A protected project icon, ready to travel inside the invitation email
 * (MIN-1066).
 *
 * Icons are stored encrypted and served only to members
 * (`/api/projects/<id>/icon/content`), so the recipient, who has no account
 * yet, cannot load them by URL. The email carries the image itself instead,
 * as an inline attachment its HTML shows through `cid:`: no public address
 * is created, and nothing reaches image proxies or mail logs.
 *
 * The image is a PNG (Outlook does not read WebP) with its rounded corners in
 * the alpha channel, since Outlook ignores `border-radius`. `null` when the
 * project has no protected icon or its bytes cannot be read (a stored `.ico`
 * favicon, which libvips does not decode): the email then shows the orb.
 */
export async function loadInvitationProjectIcon(
  projectId: string,
  iconUrl: string | null | undefined,
): Promise<InlineEmailImage | null> {
  if (!iconUrl || iconUrl.startsWith("https://")) return null;
  try {
    const icon = await downloadProjectIcon(projectId);
    if (!icon) return null;
    const mask = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${ORB_IMAGE_PX}" height="${ORB_IMAGE_PX}"><rect width="${ORB_IMAGE_PX}" height="${ORB_IMAGE_PX}" rx="${RADIUS_PX}" ry="${RADIUS_PX}" fill="#fff"/></svg>`,
    );
    const content = await sharp(icon.bytes, IMAGE_INPUT_LIMITS)
      .resize(ORB_IMAGE_PX, ORB_IMAGE_PX, { fit: "cover" })
      .composite([{ input: mask, blend: "dest-in" }])
      .png()
      .toBuffer();
    return {
      contentId: PROJECT_ICON_CONTENT_ID,
      filename: "project-icon.png",
      contentType: "image/png",
      content,
    };
  } catch (error) {
    console.error("[invitation-email] project icon unavailable:",
      (error as Error).message);
    return null;
  }
}
