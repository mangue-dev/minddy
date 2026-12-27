import { z } from "zod";

/**
 * What a device tells the server about its use (MIN-1341), so that a
 * notification reaches the one device the person has in front of them
 * (`lib/server/push/routing.ts`).
 */

/** An open device reports this often while it is used, a desktop app all the time. */
export const DEVICE_REPORT_MS = 60_000;
/** Silent for longer, a desktop app is closed or its computer sleeps. */
export const DEVICE_OPEN_MS = 150_000;
/** Unused for longer, a device no longer has its owner in front of it. */
export const DEVICE_AWAY_MS = 5 * 60_000;

export const deviceReportSchema = z.object({
  /** How long ago the person last used the device; null when they left it (locked, closed). */
  idleMs: z.number().min(0).nullable(),
  /** The desktop app shows the inbox's banners itself: the server has no push for it. */
  showsInbox: z.boolean(),
  /** The desktop app shows the banners of code agents itself. */
  showsAgents: z.boolean(),
  /** Asks whether a code agent's notice belongs on this device now. */
  ask: z.literal("agents").optional(),
});

export type DeviceReport = z.infer<typeof deviceReportSchema>;

export interface DeviceReportAnswer {
  /** Names this device in `banner_device_id`. */
  deviceId: string;
  /** The answer to `ask`: this device is the one to notify. */
  chosen?: boolean;
}
