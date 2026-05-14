/**
 * Formats an ISO 8601 timestamp in the device's local timezone for display
 * next to a chat message. Returns "" for null/undefined (pre-feature messages
 * that were saved before per-message timestamps were introduced).
 *
 * Same calendar day (device-local):  "2:34 PM"
 * Different day:                     "Apr 8, 2:34 PM"
 *
 * Uses native Intl.DateTimeFormat via Date.prototype.toLocaleString so the
 * user's OS locale controls 12h vs 24h format automatically.
 */
export function formatMessageTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";

  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  if (sameDay) {
    return d.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
