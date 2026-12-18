// Dashboard figures, computed from application rows (see dummyAnalytics.js for the row shape).
export const RANGES = { '30d': { label: 'Last 30 days', prev: 'vs previous 30 days' }, '12w': { label: 'Last 12 weeks', prev: 'vs previous 12 weeks' }, '12m': { label: 'Last 12 months', prev: 'vs previous 12 months' } };
export const TARGET_DAYS = 14; // placeholder target for approving an application

const midnight = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const monthsBack = (d, n) => { // 31 Mar - 1 month = last day of Feb
  const last = new Date(d.getFullYear(), d.getMonth() - n + 1, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() - n, Math.min(d.getDate(), last));
};
const daysBetween = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);

/** Equal, complete steps ending today, oldest first: 30 days, 12 weeks or 12 months. periods=2 adds the previous period in front. */
function steps(range, periods, today) {
  const n = (range === '30d' ? 30 : 12) * periods;
  const end = (i) => (range === '12m' ? monthsBack(today, i) : addDays(today, -i * (range === '12w' ? 7 : 1)));
  return Array.from({ length: n }, (_, k) => {
    const i = n - 1 - k; const from = addDays(end(i + 1), 1); const to = end(i);
    return { from, to, oldest: daysBetween(from, today), newest: daysBetween(to, today) };
  });
}
const avg = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
const tally = (list, keys, get) => keys.map((label) => ({ label, value: list.filter((x) => get(x, label)).length }));
const ranked = (list) => list.filter((x) => x.value).sort((a, b) => b.value - a.value);
const change = (now, before) => (before ? ((now - before) / before) * 100 : null);

export function analyse(all, { range, bu, buList }, now = new Date()) {
  const today = midnight(now);
  const both = steps(range, 2, today); const half = both.length / 2;
  const cur = both.slice(half); const prev = both.slice(0, half);
  const rows = bu ? all.filter((r) => r.bu === bu) : all;
  const within = (ago, s) => ago <= s[0].oldest && ago >= s[s.length - 1].newest;
  const doneAgo = (r) => r.ago - r.took; // negative while open
  const receivedIn = (list, s) => list.filter((r) => within(r.ago, s));
  const approvedIn = (list, s) => list.filter((r) => doneAgo(r) >= 0 && within(doneAgo(r), s));
  const received = receivedIn(rows, cur); const approved = approvedIn(rows, cur);
  const pReceived = receivedIn(rows, prev); const pApproved = approvedIn(rows, prev);
  const open = rows.filter((r) => doneAgo(r) < 0);
  const start = cur[0].oldest + 1; // the day before this period
  const openBefore = rows.filter((r) => r.ago >= start && r.took > r.ago - start).length;
  const days = avg(approved.map((r) => r.took)); const pDays = avg(pApproved.map((r) => r.took));
  const matches = received.filter((r) => r.match); const pMatches = pReceived.filter((r) => r.match);
  const alerts = received.filter((r) => r.alert); const pAlerts = pReceived.filter((r) => r.alert);

  const trend = cur.map((s) => {
    const a = approvedIn(rows, [s]); const got = receivedIn(rows, [s]);
    return { from: s.from, to: s.to, received: got.length, approved: a.length, days: avg(a.map((r) => r.took)),
      alerts: got.filter((r) => r.alert).length, matches: got.filter((r) => r.match).length,
      open: rows.filter((r) => r.ago >= s.newest && r.took > r.ago - s.newest).length }; // still open at the end of this step
  });
  const labels = (get) => [...new Set(received.flatMap(get))];
  const scopeAll = receivedIn(all, cur); // the unit chart keeps every unit, so the chosen one can be compared
  return {
    total: received.length,
    kpi: {
      received: { value: received.length, change: change(received.length, pReceived.length) },
      approved: { value: approved.length, change: change(approved.length, pApproved.length) },
      days: { value: days, change: days != null && pDays != null ? days - pDays : null },
      open: { value: open.length, change: change(open.length, openBefore) },
      alerts: { value: alerts.length, change: change(alerts.length, pAlerts.length) },
      matches: { value: matches.length, change: change(matches.length, pMatches.length) },
    },
    trend,
    ageing: [['0–7 days', 0, 7], ['8–14 days', 8, 14], ['15–30 days', 15, 30], ['Over 30 days', 31, Infinity]]
      .map(([label, a, b]) => ({ label, value: open.filter((r) => r.ago >= a && r.ago <= b).length })),
    overdue: open.filter((r) => r.ago > TARGET_DAYS).length,
    statuses: tally(open, ['Open', 'Requested', 'Returned for reupload'], (r, k) => r.status === k),
    // where the applications received in this period stand today (fixed order: colour follows the status)
    outcome: tally(received, ['Approved', 'Open', 'Requested', 'Returned for reupload'], (r, k) => r.status === k),
    units: buList.map((label) => {
      const list = scopeAll.filter((r) => r.bu === label); const high = list.filter((r) => r.risk === 'High').length;
      return { label, value: list.length, high, medium: list.length - high };
    }).sort((a, b) => b.value - a.value),
    causes: ranked(tally(received, labels((r) => r.causes), (r, k) => r.causes.includes(k))),
    types: ranked(tally(received, labels((r) => [r.type]), (r, k) => r.type === k)),
    funnel: [
      { label: 'Applications screened', value: received.length }, { label: 'Alerts found', value: alerts.length },
      { label: 'Escalated', value: received.filter((r) => r.escalated).length }, { label: 'True Match', value: matches.length },
    ],
    alerts: tally(received, ['PEP', 'Adverse Media', 'Sanctions'], (r, k) => r.alert === k),
    plans: tally(matches, ['Heightened Monitoring', 'No further action', 'SAR'], (r, k) => r.plan === k), // fixed order: colour follows the plan
    officers: [...new Set(all.map((r) => r.officer))].sort().map((name) => {
      const done = approved.filter((r) => r.officer === name); const mine = open.filter((r) => r.officer === name);
      return { name, open: mine.length, overdue: mine.filter((r) => r.ago > TARGET_DAYS).length, approved: done.length, days: avg(done.map((r) => r.took)),
        onTime: done.length ? (done.filter((r) => r.took <= TARGET_DAYS).length / done.length) * 100 : null };
    }),
  };
}
