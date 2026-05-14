/**
 * Format an ISO period string into a short human-readable label.
 * Handles various granularity patterns:
 *   hourly:  "2026-04-14T14:00:00" -> "Apr 14 2pm"
 *   daily:   "2026-04-14"          -> "Apr 14"
 *   weekly:  "2026-W14"            -> "W14"
 *   monthly: "2026-04"             -> "Apr"
 */
export function formatPeriodLabel(period: string): string {
  // Weekly: "2026-W14" pattern
  const weekMatch = period.match(/^\d{4}-W(\d+)$/);
  if (weekMatch) return `W${weekMatch[1]}`;

  // Monthly: "2026-04" pattern (no day)
  const monthMatch = period.match(/^(\d{4})-(\d{2})$/);
  if (monthMatch) {
    const d = new Date(Number(monthMatch[1]), Number(monthMatch[2]) - 1, 1);
    return d.toLocaleDateString("en-US", { month: "short" });
  }

  // Hourly: contains "T"
  if (period.includes("T")) {
    const d = new Date(period);
    if (isNaN(d.getTime())) return period;
    const month = d.toLocaleDateString("en-US", { month: "short" });
    const day = d.getDate();
    const hour = d.getHours();
    const ampm = hour >= 12 ? "pm" : "am";
    const h12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${month} ${day} ${h12}${ampm}`;
  }

  // Daily: "2026-04-14"
  const d = new Date(period + "T00:00:00");
  if (isNaN(d.getTime())) return period;
  const month = d.toLocaleDateString("en-US", { month: "short" });
  const day = d.getDate();
  return `${month} ${day}`;
}
