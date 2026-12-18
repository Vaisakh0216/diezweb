import React, { useState } from 'react';
import { Modal } from '../components/ui.jsx';
import { useToast } from '../context.jsx';
import { getBlocked, unblock as remove } from '../dummyBlocked.js';

/** Risk Escalations > Block: blocked companies (dummy data for now). */
export default function Block() {
  const toast = useToast();
  const [rows, setRows] = useState(getBlocked);
  const [target, setTarget] = useState(null);
  const unblock = () => {
    setRows(remove(target.license_no));
    toast(`${target.company} unblocked`);
    setTarget(null);
  };
  return (
    <>
      <div className="page-head"><div><div className="crumb">Risk Escalations · Block</div><h1>Block</h1><p>Companies that are currently blocked.</p></div></div>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Company Name</th><th>License No</th><th>Cluster</th><th>Block Reason</th><th className="col-action">Actions</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.license_no}>
                  <td className="col-company" data-no-i18n>{r.company}</td>
                  <td data-no-i18n>{r.license_no}</td>
                  <td data-no-i18n>{r.cluster}</td>
                  <td className="col-reason" data-no-i18n>{r.reason}</td>
                  <td className="col-action"><button id={`btn-unblock-${r.license_no}`} className="btn btn-sm" onClick={() => setTarget(r)}>Unblock</button></td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={5} className="empty">No blocked companies</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="muted" style={{ marginTop: 10, fontSize: 12 }}>{rows.length} record(s)</div>
      </div>
      {target && (
        <Modal title={`Unblock ${target.company}?`} onClose={() => setTarget(null)}
          footer={<><button className="btn" onClick={() => setTarget(null)}>Cancel</button>
            <button id="btn-confirm-unblock" className="btn btn-primary" onClick={unblock}>Unblock</button></>}>
          <p className="muted">The company is removed from the Block list.</p>
        </Modal>
      )}
    </>
  );
}
