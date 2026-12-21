import { adminAnalyticsRepository } from "./analytics.repository";

const DAY_MS = 24 * 60 * 60 * 1000;

function pctOr(n: number, d: number) {
  return d === 0 ? 0 : Math.round((n / d) * 100);
}

export async function analyticsSummary() {
  const now = new Date();
  const [totalUsers, signups7d, signups30d, dauRows, wauRows, streakAgg, cohortSize, retained] =
    await adminAnalyticsRepository.summary(now);
  return {
    totalUsers,
    signups7d,
    signups30d,
    dau: dauRows.length,
    wau: wauRows.length,
    avgStreak: Math.round(((streakAgg as any)._avg.streak ?? 0) * 10) / 10,
    retention30dPct: pctOr(retained as number, cohortSize as number),
  };
}

export async function signupsTimeseries(days: number) {
  const since = new Date(Date.now() - (days - 1) * DAY_MS);
  const rows = await adminAnalyticsRepository.signupsSince(since);
  const byDay = new Map(rows.map((r) => [r.day.toISOString().slice(0, 10), Number(r.count)]));
  const series: { date: string; count: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(Date.now() - i * DAY_MS).toISOString().slice(0, 10);
    series.push({ date, count: byDay.get(date) ?? 0 });
  }
  return { series };
}

export async function requestsTimeseries(days: number) {
  const since = new Date(Date.now() - (days - 1) * DAY_MS);
  const rows = await adminAnalyticsRepository.requestsSince(since);
  const byDay = new Map(rows.map((r) => [r.day.toISOString().slice(0, 10), r.count]));
  const series: { date: string; count: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(Date.now() - i * DAY_MS).toISOString().slice(0, 10);
    series.push({ date, count: byDay.get(date) ?? 0 });
  }
  return { series };
}

export async function requestsMonthly(months: number) {
  const now = new Date();
  const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1));
  const rows = await adminAnalyticsRepository.requestsMonthly(since);
  const byMonth = new Map(rows.map((r) => [r.month.toISOString().slice(0, 7), Number(r.count)]));
  const series: { month: string; count: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const month = d.toISOString().slice(0, 7);
    series.push({ month, count: byMonth.get(month) ?? 0 });
  }
  return { series };
}

export async function topStreaks(limit: number) {
  const rows = await adminAnalyticsRepository.topStreaks(limit);
  return {
    users: rows.map((u) => ({
      id: u.id,
      displayName: u.displayName,
      avatarInitials: u.avatarInitials,
      streak: u.streak,
      league: u.leagueMemberships[0]?.leagueWeek.league.nom ?? null,
      leagueTier: u.leagueMemberships[0]?.leagueWeek.league.niveau ?? null,
    })),
  };
}
