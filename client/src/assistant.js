// The AI Agent's answers (UI only, dummy data): keyword look-up, no AI model behind it yet.
// Replace answer() with a server call when the feature is built; components/AiAgent.jsx only needs the same result shape:
//   { text, note?, company?, choices?: string[], items?: [{ label, meta, ask }] }
import { DUMMY_COMPANIES } from './dummyCompanies.js';
import { getBlocked } from './dummyBlocked.js';

const BUS = ['dso', 'ifza', 'dtec', 'dafz', 'dcc'];
// words that say nothing about which company is meant
const GENERIC = new Set(['fzco', 'fze', 'llc', 'fz', 'and', 'the', 'ltd', 'plc', 'inc', 'trading', 'general', 'services', 'company', 'companies',
  'consultancy', 'consulting', 'technologies', 'logistics', 'shipping', 'aviation', 'parts', 'foodstuff', 'group', 'holdings']);
const words = (s) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const has = (q, re) => re.test(q);

/** one record per company name: profile + applications + block */
function companies(applications) {
  const all = new Map();
  const get = (name) => {
    const k = name.toLowerCase();
    if (!all.has(k)) all.set(k, { name, license_no: null, profile: null, applications: [], block: null });
    return all.get(k);
  };
  for (const p of DUMMY_COMPANIES) Object.assign(get(p.name), { profile: p, license_no: p.license_no });
  for (const b of getBlocked()) { const c = get(b.company); c.block = b; c.license_no ||= b.license_no; }
  for (const a of applications) get(a.company).applications.push(a);
  return [...all.values()];
}

/** numbers in the question: "DSO-100234", "dso 100 234" and "100234" all count; a given prefix must match too */
function numbersIn(q) {
  const s = q.toLowerCase().replace(/(\d)[\s-]+(?=\d)/g, '$1');
  return [...s.matchAll(/(?:([a-z]+)[\s-]*)?(\d{4,})/g)].map((m) => ({ bu: BUS.includes(m[1]) ? m[1] : null, digits: m[2], text: m[0] }));
}
const isNumber = (id, n) => {
  const m = /([a-z]+)-(\d+)$/i.exec(id || '');
  return !!m && m[2] === n.digits && (!n.bu || m[1].toLowerCase() === n.bu);
};

function byName(q, list) {
  const asked = words(q);
  const phrase = ` ${asked.join(' ')} `;
  const exact = list.filter((c) => phrase.includes(` ${words(c.name).join(' ')} `));
  if (exact.length) return exact;
  let best = 0; let found = [];
  for (const c of list) {
    const score = words(c.name).filter((w) => w.length > 2 && !GENERIC.has(w) && asked.includes(w)).length;
    if (score > best) { best = score; found = [c]; } else if (score && score === best) found.push(c);
  }
  return found;
}

const companyItem = (c, meta) => ({ label: c.name, meta: meta ?? c.license_no ?? '', ask: c.name });
const appItem = (a) => ({ label: a.company, meta: `${a.request_no} · ${a.status}`, ask: a.request_no });

/** question: text · last: company name of the previous answer · applications: current Screenings rows */
export function answer(question, { last, applications = [], glossary = [] } = {}) {
  const q = question.trim().toLowerCase();
  const list = companies(applications);
  const about = (c, request_no) => ({
    text: 'Here is everything I found.',
    company: { ...c, applications: [...c.applications].sort((a, b) => (b.request_no === request_no) - (a.request_no === request_no)) },
  });
  const several = (text, items) => (items.length ? { text, items } : { text: 'There are none right now.' });

  if (/^(hi|hello|hey|help)\b|^(مرحبا|السلام عليكم)/.test(q) && words(q).length < 3) return { text: 'Hello! Ask me about a company, a license number or an application.' };
  // 1. a license or application number
  const numbers = numbersIn(q);
  for (const n of numbers) {
    const app = applications.find((a) => isNumber(a.request_no, n));
    const hit = list.find((c) => isNumber(c.license_no, n)) || (app && list.find((c) => c.applications.includes(app)));
    if (hit) return about(hit, app?.request_no);
  }
  // 2. a company name
  const named = byName(q, list);
  if (named.length === 1) return about(named[0]);
  if (named.length > 1) return { text: 'I found more than one match. Which one do you mean?', items: named.map((c) => companyItem(c)) };
  if (numbers.length) return { text: 'I could not find that number. Check it and try again.', note: numbers[0].text.toUpperCase() };

  // 3. "what is SAR?"
  const term = /^(?:what(?:'s| is| does)|define|meaning of)\s+(?:an? |the )?(.+?)(?: mean| stand for)?\s*\??$/.exec(q)?.[1];
  const def = term && glossary.find(([k]) => k.toLowerCase() === term);
  if (def) return { text: 'From the glossary:', note: `${def[0]}: ${def[1]}` };

  // 4. a follow-up about the same company: "why was it blocked?"
  const previous = last && list.find((c) => c.name === last);
  if (previous && has(q, /\b(it|its|they|their|them|this|that|he|she)\b/)) return about(previous);

  // 5. lists
  const apps = (f) => applications.filter(f).map(appItem);
  if (has(q, /block|حظر|محظور/)) return several('These companies are blocked:', list.filter((c) => c.block).map((c) => companyItem(c)));
  if (has(q, /medium/)) return several('These companies are rated Medium High:', list.filter((c) => c.profile?.risk === 'Medium High').map((c) => companyItem(c)));
  if (has(q, /high.?risk|risk.*high|عالية المخاطر|مخاطر/)) return several('These companies are rated High:', list.filter((c) => c.profile?.risk === 'High').map((c) => companyItem(c)));
  if (has(q, /\bsar\b|suspicious/)) return several('These applications have SAR as the action plan:', apps((a) => a.module === 'sar'));
  if (has(q, /monitoring|\bhm\b/)) return several('These applications are under Heightened Monitoring:', apps((a) => a.module === 'heightened-monitoring'));
  if (has(q, /true match/)) return several('These applications are a True Match:', apps((a) => a.status === 'True Match'));
  const status = [...new Set(applications.map((a) => a.status))].find((s) => q.includes(s.toLowerCase()))
    || (has(q, /approved/) ? 'Approved by Haider' : has(q, /reject/) ? 'Rejected by Haider' : has(q, /document/) ? 'Requested Further Documents' : null);
  if (status) return several('These applications have this status:', apps((a) => a.status === status));
  if (has(q, /escalat|haider|تصعيد|مصعد/)) return several('These applications are escalated:', apps((a) => a.status.startsWith('Escalate')));
  if (has(q, /unassigned|not assigned/)) return several('These applications are not assigned yet:', apps((a) => a.assigned_to == null));
  if (has(q, /application|screening|request|طلب/)) return several('These are all the applications:', apps(() => true));
  if (has(q, /compan|license|licence|شرك|رخص/)) return several('These are all the companies:', list.map((c) => companyItem(c)));
  return { text: 'I could not find anything for that. Try a company name, a license number or an application number.' };
}
