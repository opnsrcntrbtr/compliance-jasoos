// Weeks run Monday 00:00 to Sunday 23:59 India time. Shared by the game and the leaderboard server.
export function isoWeekIST(now: Date = new Date()): string {
  const ist = new Date(now.getTime() + 5.5 * 3600 * 1000);
  const d = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** The featured case for a week: rotates through the cases in order. */
export function caseOfWeekIndex(week: string, count: number): number {
  const [y, w] = week.split('-W').map(Number);
  return ((y * 53 + w) % count + count) % count;
}
