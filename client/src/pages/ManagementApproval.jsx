import React, { useEffect, useState } from 'react';
import { api, fmtDate } from '../api.js';
import { useToast } from '../context.jsx';
import { StatusBadge, RiskBadge } from '../components/ui.jsx';
import { CaseDetail } from '../components/WorkTable.jsx';
import { getSent, sendForApproval } from '../dummyApprovals.js';

/** EDD > Management Approval: pick applications and send them for approval. Approved applications are not listed. */
export default function ManagementApproval() {
  const toast = useToast();
  const [all, setAll] = useState([]);
  const [loading, setLoading] = useState(true);
  const [f, setF] = useState({ search: '', from: '', to: '' }); // from / to: created date, both days included
  const [selected, setSelected] = useState([]);
  const [sent, setSent] = useState(getSent);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    api('/edd/master').then((rows) => setAll(rows.filter((c) => c.edd_status !== 'Approved')))
      .catch((e) => toast(e.message, 'error')).finally(() => setLoading(false));
  }, []);

  // a selection never carries over to rows that are no longer shown
  const filter = (patch) => { setF({ ...f, ...patch }); setSelected([]); };
  const term = f.search.trim().toLowerCase();
  const cases = all.filter((c) => {
    const created = (c.created_date || '').slice(0, 10);
    return (!term || `${c.request_no} ${c.company}`.toLowerCase().includes(term))
      && (!f.from || created >= f.from) && (!f.to || (created && created <= f.to));
  });
  const sendable = cases.filter((c) => !sent[c.id]).map((c) => c.id);
  const allChecked = sendable.length > 0 && selected.length === sendable.length;
  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const send = () => {
    setSent(sendForApproval(selected));
    toast(`${selected.length} application(s) sent for approval`);
    setSelected([]);
  };

  return (
    <>
      <div className="page-head">
        <div><div className="crumb">Enhanced Due Diligence</div><h1>Management Approval</h1>
          <p>Select applications and send them for approval.</p></div>
      </div>
      <div className="card">
        <div className="toolbar">
          <input id="ma-search" className="input grow" placeholder="Search request # or company…" value={f.search} onChange={(e) => filter({ search: e.target.value })} />
          <label className="row muted" style={{ gap: 8 }}><span>Created from</span>
            <input id="ma-from" type="date" className="input" value={f.from} max={f.to || undefined} onChange={(e) => filter({ from: e.target.value })} /></label>
          <label className="row muted" style={{ gap: 8 }}><span>Created to</span>
            <input id="ma-to" type="date" className="input" value={f.to} min={f.from || undefined} onChange={(e) => filter({ to: e.target.value })} /></label>
          {(f.from || f.to) && <button id="ma-clear-dates" className="btn" onClick={() => filter({ from: '', to: '' })}>Clear dates</button>}
        </div>
        {selected.length > 0 && (
          <div className="row card select-bar">
            <b>{selected.length} selected</b>
            <button id="btn-send-approval" className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }} onClick={send}>Send for Approval</button>
            <button className="btn btn-sm" onClick={() => setSelected([])}>Clear</button>
          </div>
        )}
        <div className="table-wrap">
          <table>
            <thead><tr><th className="col-check"><input type="checkbox" id="ma-select-all" aria-label="Select all" checked={allChecked} disabled={!sendable.length}
              ref={(el) => el && (el.indeterminate = selected.length > 0 && !allChecked)}
              onChange={() => setSelected(allChecked ? [] : sendable)} /></th><th>Service Request#</th><th>Company Name</th><th>Management Approval</th><th>BU</th><th>Created Date</th><th>Application Type</th><th>Risk</th><th>Investigation Officer</th><th>Status</th></tr></thead>
            <tbody>
              {cases.map((c) => (
                <tr key={c.id} className={selected.includes(c.id) ? 'selected' : ''}>
                  <td className="col-check"><input type="checkbox" aria-label={`Select ${c.request_no}`} disabled={!!sent[c.id]}
                    checked={selected.includes(c.id)} onChange={() => toggle(c.id)} /></td>
                  <td><a href="#" onClick={(e) => { e.preventDefault(); setDetail(c); }} className="cell-link">{c.request_no}</a></td>
                  <td className="col-company">{c.company}</td>
                  <td>{sent[c.id] ? <><span className="badge resub">Sent for Approval</span> <span className="muted">{fmtDate(sent[c.id])}</span></> : <span className="muted">Not sent</span>}</td>
                  <td><span className="tag">{c.bu}</span></td>
                  <td>{fmtDate(c.created_date)}</td>
                  <td title={c.record_type}>{c.app_type}</td>
                  <td><RiskBadge risk={c.risk_rating} /></td>
                  <td>{c.assigned_name || <span className="badge leave">Unassigned</span>}</td>
                  <td><StatusBadge status={c.edd_status} /></td>
                </tr>
              ))}
              {!cases.length && <tr><td colSpan={10} className="empty">{loading ? 'Loading…' : 'No records'}</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="muted" style={{ marginTop: 10, fontSize: 12 }}>{cases.length} record(s)</div>
      </div>
      {detail && <CaseDetail c={detail} onClose={() => setDetail(null)} />}
    </>
  );
}
