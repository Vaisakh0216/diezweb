// PLACEHOLDER DATA for the Dashboard (UI only): generated sample applications, no real companies or staff.
// Every figure on the page is computed from these rows, so the numbers always agree. Replace sampleApplications() with an API call.
// ago: days since it was received · took: days to approve it (still open while took > ago)
const BUS = [['DSO', 30], ['IFZA', 26], ['DAFZ', 19], ['DCC', 15], ['DTEC', 10]];
const TYPES = [['License Renewal', 32], ['New License', 24], ['Shareholder Amendment', 17], ['UBO Amendment', 10], ['Activity Amendment', 9], ['Company Name Change', 8]];
const CAUSES = [['PEP', 22], ['Jurisdiction', 20], ['Industry', 16], ['Adverse News', 12], ['Nominee Shareholder', 10], ['DNFBP', 8], ['Entity', 6], ['Suspicious Activities', 4], ['Initiation', 2]];
const ALERTS = [['PEP', 46], ['Adverse Media', 34], ['Sanctions', 20]];
const PLANS = [['Heightened Monitoring', 48], ['No further action', 32], ['SAR', 20]];
const OFFICERS = [['Officer A', 26, 0.85], ['Officer B', 23, 1], ['Officer C', 20, 0.95], ['Officer D', 17, 1.25], ['Officer E', 14, 1.1]]; // name, share, pace

// the same sequence on every load
const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const DAYS = 800; // two years of 12-month periods, to compare with the one before
let rows = null;

export function sampleApplications() {
  if (rows) return rows;
  const r = random(20261217);
  const pick = (list) => { let n = r() * list.reduce((a, x) => a + x[1], 0); return list.find((x) => (n -= x[1]) < 0) || list[0]; };
  rows = [];
  for (let ago = DAYS; ago >= 0; ago--) {
    const growth = 1 + 0.35 * (1 - ago / DAYS);
    const season = 1 + 0.18 * Math.sin(ago / 29);
    const count = Math.round((3 + r() * 3.2) * growth * season);
    for (let i = 0; i < count; i++) {
      const [officer, , pace] = pick(OFFICERS);
      const high = r() < 0.38;
      const took = Math.max(1, Math.round((2 + (-Math.log(1 - r() * 0.985)) * (high ? 7.5 : 5)) * pace * (0.92 + 0.2 * (ago / DAYS))));
      const open = took > ago;
      const alert = r() < 0.27 ? pick(ALERTS)[0] : null;
      const escalated = !!alert && r() < 0.42;
      const match = escalated && !open && r() < 0.48;
      const [first] = pick(CAUSES); const [second] = pick(CAUSES);
      const s = r();
      rows.push({
        ago, took, officer, bu: pick(BUS)[0], type: pick(TYPES)[0], risk: high ? 'High' : 'Medium High',
        causes: r() < 0.3 && second !== first ? [first, second] : [first],
        status: !open ? 'Approved' : s < 0.5 ? 'Open' : s < 0.82 ? 'Requested' : 'Returned for reupload',
        alert, escalated, match, plan: match ? pick(PLANS)[0] : null,
      });
    }
  }
  return rows;
}

export const BU_LIST = BUS.map(([b]) => b);
