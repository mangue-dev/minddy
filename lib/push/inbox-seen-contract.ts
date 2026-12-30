/** The event on the user's private realtime topic: the inbox was opened on one of their devices (MIN-1424). */
export const INBOX_SEEN_BROADCAST = "inbox_seen";

/** What the broadcast and `GET /api/account/inbox-seen` carry. */
export interface InboxSeen {
  /** Server time, in epoch milliseconds: the notifications sent until then were seen. */
  before: number | null;
}
