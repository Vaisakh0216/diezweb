// In-memory stand-in for the /api/cases endpoints (server/cases.js), so Screenings can run the whole Cases page on dummy data.
// Nothing is sent to the database: changes last until the page is reloaded. When Screenings gets its own endpoints,
// delete this file and dummyScreenings.js and give <ApiProvider> in pages/Screenings.jsx an api for them.
import { api } from './api.js';
import { TO_VP, VP_DECISIONS, isVpStatus, moduleName } from './pages/Cases.jsx';
import { DUMMY_SCREENINGS } from './dummyScreenings.js';
import { buildVpLetter } from './vpLetter.js';
import { isVp, isAdmin as isAdminUser } from './roles.js';

const now = (daysAgo = 0) => new Date(Date.now() - daysAgo * 864e5).toISOString().replace('T', ' ').slice(0, 19); // same format as the server
let nextId = 1;
let db = null; // promise of { users, cases, events, remarks }

async function seed(me, systems) {
  const users = await api('/users');
  // officers and managers (the VP decides, so gets no screenings of their own), the signed-in user first
  const others = users.filter((u) => u.status === 'active' && u.id !== me.id && !isVp(u));
  const team = isVp(me) && others.length ? others : [me, ...others];
  const manager = team.find((u) => u.escalation_manager) || team.find(isAdminUser) || me;
  const vp = findVp(users);
  const d = { users, systems, cases: [], events: [], remarks: [] };
  for (const { officer, days = 0, ...s } of DUMMY_SCREENINGS) {
    const at = now(days); const later = now(days / 2); // received, then escalated or decided
    const assignee = officer == null ? null : team[officer % team.length];
    const c = { ...newCase(s.company, s.request_no, assignee?.id ?? null, manager.id), created_at: at, updated_at: later, ...s };
    if (s.hm_details) Object.assign(c, { hm_date: later, hm_bu: c.bu, hm_alert_category: c.alert_category, hm_investigator: assignee?.name });
    if (s.esc_findings) {
      Object.assign(c, { escalated_to: manager.id, escalated_at: later, esc_id: c.id, esc_bu: c.bu, esc_alert_category: c.alert_category,
        esc_investigator: assignee?.name, ...(s.esc_manager_rec && { esc_manager_by: manager.id, esc_manager_at: later }) });
    }
    if (isVpStatus(s.status)) Object.assign(c, { vp_id: vp?.id ?? null, vp_by: manager.id, vp_at: later,
      vp_letter: buildVpLetter({ company: s.company, ubo: s.is_ubo ? s.matched_party : 'Sample UBO' }) });
    d.cases.push(c);
    log(d, c.id, 'created', 'Dummy data', manager.id, null, c.assigned_to, at);
    if (VP_DECISIONS.includes(s.status)) log(d, c.id, 'decision', `After escalation to ${vp?.name || 'Haider'}: ${s.status}`, vp?.id, null, null, later);
  }
  return d;
}
/** who "Escalate to Haider" goes to: Haider's VP account, else any VP */
const findVp = (users) => users.find((u) => isVp(u) && /^haider\b/i.test(u.name)) || users.find(isVp);
const newCase = (company, request_no, assigned_to, created_by) => ({
  id: nextId++, company, request_no, assigned_to, created_by, created_at: now(), updated_at: now(), status: 'Under Review', case_type: 'Initial',
  module: null, app_type: null, bu: null, wc_reference: null, matched_party: null, is_ubo: false, alert_category: null,
  false_reason: null, nfa_reason: null, escalated_to: null, escalated_at: null, esc_id: null, hm_date: null,
});
const log = (d, case_id, type, detail, by_user, from_user = null, to_user = null, at = now()) =>
  d.events.push({ id: nextId++, case_id, type, detail, by_user, from_user, to_user, at });

/** systems: [{ id, bus }]. Same signature as api(); covers /cases… and /users. */
export default function makeScreeningsApi(me, meta, systems) {
  const isAdmin = isAdminUser(me);
  const recText = (rec, other) => (rec === meta.others && other ? `Others: ${other}` : rec);
  const decided = (c) => meta.decisionStatuses.includes(c.status) || VP_DECISIONS.includes(c.status);
  const back = (c) => c.status === meta.escalate && !!c.esc_manager_rec && !c.esc_decided_at;
  // with a manager or with the VP: nothing for the officer to do
  const waiting = (c) => (c.status === meta.escalate && !back(c)) || c.status === TO_VP;
  const escalatedToMe = (c) => (c.status === TO_VP ? isVp(me) && (c.vp_id ?? me.id) === me.id : c.status === meta.escalate && c.escalated_to === me.id);
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
  // tab of a request: from its BU once reviewed, else from the Service Request prefix, else the tab it was created in
  const systemFor = (request_no, fallback) =>
    systems.find((s) => s.bus.some((b) => String(request_no).toUpperCase().startsWith(`${b}-`)))?.id || fallback;

  return async function screeningsApi(path, { method = 'GET', body, form } = {}) {
    db ??= seed(me, systems).catch((e) => { db = null; throw e; });
    const d = await db;
    const [route, query] = path.split('?');
    const q = Object.fromEntries(new URLSearchParams(query));
    const U = (id) => d.users.find((u) => u.id === id);
    const name = (id) => U(id)?.name ?? null;
    const view = (c) => ({
      ...c, assigned_name: name(c.assigned_to), created_by_name: name(c.created_by), escalated_name: name(c.escalated_to),
      esc_manager_by_name: name(c.esc_manager_by), esc_decided_by_name: name(c.esc_decided_by), vp_name: name(c.vp_id) ?? (c.vp_at ? 'Haider' : null), // the sample rows also show before there is a VP account
      vp_by_name: name(c.vp_by),
      remark_count: d.remarks.filter((r) => r.case_id === c.id).length,
    });
    const remark = (id, text) => d.remarks.push({ id: nextId++, case_id: id, user_id: me.id, body: text, created_at: now() });
    const create = (company, request_no, assigned_to, detail, system) => {
      const c = { ...newCase(company, request_no, assigned_to, me.id), system: systemFor(request_no, system) };
      d.cases.push(c);
      log(d, c.id, 'created', detail, me.id, null, assigned_to);
      return view(c);
    };

    if (route === '/users') { d.users = await api('/users'); return d.users; }
    if (route === '/cases/seen') return { ok: true };

    if (route === '/cases/counts') {
      const n = (f) => d.cases.filter((c) => c.system === q.system && f(c)).length;
      const mine = (c) => c.assigned_to === me.id;
      return {
        all: {
          open: n((c) => !decided(c) && !(isAdmin && back(c))), mine_open: n((c) => mine(c) && !decided(c)),
          mine_working: n((c) => mine(c) && !decided(c) && !waiting(c)),
          mine_pending: n((c) => mine(c) && waiting(c)),
          unassigned: n((c) => c.assigned_to == null && c.status !== 'False'),
          escalated_to_me: n(escalatedToMe), escalated_open: n((c) => escalatedToMe(c) && !back(c)),
        },
        systems: Object.fromEntries(systems.map((s) => {
          const list = d.cases.filter((c) => c.system === s.id);
          return [s.id, { all: list.length, mine: list.filter(mine).length, escalated: list.filter(escalatedToMe).length }];
        })),
      };
    }

    if (route === '/cases' && method === 'GET') {
      const s = (q.search || '').trim().toLowerCase();
      const tab = {
        open: (c) => !decided(c) && !(isAdmin && back(c)),
        completed: (c) => decided(c) || (isAdmin && back(c)),
        working: (c) => !decided(c) && !waiting(c),
        pending: waiting,
      }[q.tab] || (() => true);
      return d.cases.filter((c) => c.system === q.system && tab(c)
        && (q.view === 'all' || (q.view === 'uncategorised' ? !c.module : c.module === q.view))
        && (q.scope !== 'mine' || c.assigned_to === me.id)
        && (q.scope !== 'unassigned' || c.assigned_to == null)
        && (q.scope !== 'escalated' || escalatedToMe(c))
        && (!q.assignee || c.assigned_to === +q.assignee)
        && (!s || [c.request_no, c.company, c.wc_reference, c.matched_party, c.bu].some((v) => v?.toLowerCase().includes(s))))
        .sort((a, b) => (a.status === 'False') - (b.status === 'False') || b.id - a.id).map(view);
    }

    if (route === '/cases') {
      const request_no = body.request_no.trim();
      if (d.cases.some((c) => same(c.request_no, request_no))) throw new Error(`A case for ${request_no} already exists`);
      return create(body.company.trim(), request_no, +body.assigned_to || null, 'Created manually', body.system);
    }

    if (route === '/cases/bulk') {
      // the server reads the file and matches officer names (preview only: commit is always 0, so nothing is stored)
      const f = new FormData();
      f.append('file', form.get('file'));
      f.append('commit', '0');
      const p = await api('/cases/bulk', { method: 'POST', form: f });
      const rows = p.rows.map((r) => {
        // duplicates are checked against the screenings here, not against Cases
        let error = r.error === 'Case already exists' ? (r.assign && !r.assignee ? `No user matches "${r.assign}"` : null) : r.error;
        if (!error && d.cases.some((c) => same(c.request_no, r.request_no))) error = 'Case already exists';
        return { ...r, error };
      });
      const valid = rows.filter((r) => !r.error);
      const invalid = rows.length - valid.length;
      if (form.get('commit') !== '1') return { rows, valid: valid.length, invalid };
      for (const r of valid) create(r.company, r.request_no, r.assignee?.id ?? null, `Bulk upload: ${form.get('file').name}`, form.get('system'));
      return { created: valid.length, skipped: invalid, rows };
    }

    if (route === '/cases/assign') {
      const to = +body.toUserId;
      let assigned = 0;
      for (const c of d.cases.filter((x) => body.caseIds.includes(x.id) && x.assigned_to !== to)) {
        log(d, c.id, 'assigned', (body.reason || '').trim(), me.id, c.assigned_to, to);
        Object.assign(c, { assigned_to: to, updated_at: now() });
        assigned++;
      }
      return { assigned };
    }

    if (route === '/cases/delete') {
      const gone = (id) => body.caseIds.includes(id);
      const before = d.cases.length;
      d.cases = d.cases.filter((c) => !gone(c.id));
      d.events = d.events.filter((e) => !gone(e.case_id));
      d.remarks = d.remarks.filter((r) => !gone(r.case_id));
      return { deleted: before - d.cases.length };
    }

    const [, id, action] = route.match(/^\/cases\/(\d+)\/([\w-]+)$/) || [];
    const c = d.cases.find((x) => x.id === +id);
    if (!c) throw new Error('Case not found');

    if (action === 'history')
      return d.events.filter((e) => e.case_id === c.id).reverse()
        .map((e) => ({ ...e, by_name: name(e.by_user), from_name: name(e.from_user), to_name: name(e.to_user) }));

    if (action === 'remarks') {
      if (method === 'POST') { remark(c.id, body.body.trim()); c.updated_at = now(); }
      return d.remarks.filter((r) => r.case_id === c.id)
        .map((r) => ({ ...r, user_name: name(r.user_id), user_role: U(r.user_id)?.role, user_title: U(r.user_id)?.title }));
    }

    if (action === 'manager-recommendation') {
      log(d, c.id, 'manager', `${c.esc_manager_rec ? 'Updated' : 'Recorded'} manager recommendation: ${recText(body.manager_rec, body.manager_rec_other)}`, me.id, null, c.assigned_to);
      Object.assign(c, { esc_manager_rec: body.manager_rec, esc_manager_rec_other: body.manager_rec === meta.others ? body.manager_rec_other : null,
        esc_manager_by: me.id, esc_manager_at: now(), updated_at: now() });
      return view(c);
    }

    if (action === 'review') {
      // the form itself enforces the required fields and the allowed status changes
      const { escalation: esc, ...v } = body;
      if (v.status !== c.status && !isVp(me) && (isVpStatus(c.status) || VP_DECISIONS.includes(v.status))) throw new Error('Only the VP can change the status.');
      const vp = findVp(d.users);
      if (v.status === TO_VP && !vp) throw new Error('There is no VP account yet. Add Haider with the VP role in Team & Users.');
      const old = { ...c };
      const escalate = v.status === meta.escalate;
      const investigator = name(c.assigned_to) || me.name;
      Object.assign(c, v, {
        module: v.module || null,
        false_reason: v.status === 'False' ? v.false_reason.trim() : null,
        nfa_reason: v.module === meta.nfaSlug ? v.nfa_reason.trim() : null,
        escalated_to: escalate ? +v.escalated_to : old.escalated_to,
        system: systems.find((s) => s.bus.includes(v.bu))?.id || c.system,
        updated_at: now(),
      });
      if (escalate) {
        const open = old.status === meta.escalate;
        Object.assign(c, {
          escalated_at: open && c.escalated_to === old.escalated_to ? old.escalated_at : now(), esc_id: open ? old.esc_id : nextId++,
          esc_bu: v.bu, esc_alert_category: v.alert_category, esc_investigator: investigator, esc_findings: esc.findings, esc_template: esc.notify_template,
          esc_investigator_rec: esc.investigator_rec, esc_investigator_rec_other: esc.investigator_rec === meta.others ? esc.investigator_rec_other : null,
          // a new escalation waits for a new recommendation
          ...(!open && { esc_manager_rec: null, esc_manager_rec_other: null, esc_manager_by: null, esc_manager_at: null,
            esc_decision: null, esc_decided_by: null, esc_decided_at: null }),
        });
      } else if (old.status === meta.escalate) {
        Object.assign(c, { esc_decision: v.status, esc_decided_by: me.id, esc_decided_at: now() });
        if (v.status !== TO_VP) log(d, c.id, 'decision', `After manager recommendation (${recText(c.esc_manager_rec, c.esc_manager_rec_other)}): ${v.status}`, me.id);
      }
      if (v.status === TO_VP && old.status !== TO_VP) {
        Object.assign(c, { vp_id: vp.id, vp_by: me.id, vp_at: now(), vp_signature: null });
        log(d, c.id, 'escalated', 'Waiting for the VP’s decision', me.id, null, vp.id);
      }
      if (isVpStatus(old.status) && v.status !== old.status) log(d, c.id, 'decision', `After escalation to ${name(c.vp_id) ?? 'Haider'}: ${v.status}`, me.id);
      if (c.module === meta.hmSlug && !c.hm_date)
        Object.assign(c, { hm_date: now(), hm_bu: v.bu, hm_alert_category: v.alert_category, hm_details: c.esc_findings || '—',
          hm_template: c.esc_template || '', hm_investigator: investigator });
      const fields = { app_type: 'Application Type', bu: 'BU', wc_reference: 'World-Check Reference', matched_party: 'Matched Individual/Company', alert_category: 'Alert Category' };
      const changed = Object.keys(fields).filter((k) => c[k] !== old[k]);
      if (changed.length) log(d, c.id, 'updated', changed.map((k) => `${fields[k]}: ${c[k]}`).join(' · '), me.id);
      if (c.is_ubo !== old.is_ubo) log(d, c.id, 'updated', c.is_ubo ? 'Marked: Is individual a UBO' : 'Unmarked: Is individual a UBO', me.id);
      if (c.status !== old.status) log(d, c.id, 'status', `${old.status} → ${c.status}`, me.id);
      if (escalate && (old.status !== meta.escalate || c.escalated_to !== old.escalated_to))
        log(d, c.id, 'escalated', `Officer recommendation: ${recText(c.esc_investigator_rec, c.esc_investigator_rec_other)} · waiting for the manager’s decision`, me.id, null, c.escalated_to);
      if (c.false_reason && c.false_reason !== old.false_reason) remark(c.id, `Reason for False: ${c.false_reason}`);
      if (c.nfa_reason && c.nfa_reason !== old.nfa_reason) remark(c.id, `Reason for no further action: ${c.nfa_reason}`);
      if (c.module !== old.module) log(d, c.id, 'categorised', `Action plan: ${moduleName(old.module) || 'None'} → ${moduleName(c.module) || 'None'}`, me.id);
      return view(c);
    }
    throw new Error('Not found');
  };
}
