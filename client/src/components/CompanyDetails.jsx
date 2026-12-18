import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Modal, RiskBadge } from './ui.jsx';
import { fmtDate } from '../api.js';

const OWNERSHIP = [['direct', 'Direct'], ['two', 'Two Layer'], ['three', 'Three or more']];

/** raw: company data (names, activities…), never translated */
const Item = ({ label, raw, children }) => (
  <div className="co-item">
    <dt>{label}</dt>
    <dd {...(raw ? { 'data-no-i18n': true, dir: 'auto' } : {})}>{children ?? '—'}</dd>
  </div>
);

/** Read-only company profile pop-up, opened from the header quick search. */
export default function CompanyDetails({ company: c, onClose }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);

  // rendered on <body>: the header's backdrop-filter would otherwise trap the fixed overlay
  return createPortal(
    <Modal wide title="Company Details" onClose={onClose}
      footer={<button type="button" className="btn" onClick={onClose} autoFocus>Close</button>}>
      <div className="co-details">
        <dl className="co-main">
          <Item label="Company Name" raw>{c.name}</Item>
          <Item label="License No" raw>{c.license_no}</Item>
          <Item label="Activity" raw>{c.activity}</Item>
          <Item label="Incorporation Date" raw>{fmtDate(c.incorporated)}</Item>
          <Item label="Ownership Structure">
            <span className="co-layers">
              {OWNERSHIP.map(([key, label]) => (
                <span key={key} role="checkbox" aria-checked={c.ownership === key} aria-disabled="true"
                  className={`co-layer ${c.ownership === key ? 'on' : ''}`}>
                  <span className="co-box" aria-hidden="true">{c.ownership === key ? '✓' : ''}</span>
                  <span>{label}</span>
                </span>
              ))}
            </span>
          </Item>
          <Item label="Parent Company Name" raw>{c.parent_name}</Item>
          <Item label="Parent Company Jurisdiction" raw>{c.parent_jurisdiction}</Item>
          <Item label="Is Parent Company Stock Listed">{c.parent_listed == null ? null : c.parent_listed ? 'Yes' : 'No'}</Item>
          <Item label="No of Shareholders" raw>{c.shareholders}</Item>
          <Item label="No of UBOs" raw>{c.ubos}</Item>
        </dl>
        <dl className="co-side">
          <Item label="Last License Renewed Date" raw>{fmtDate(c.license_renewed)}</Item>
          <Item label="Last EDD Conducted" raw>{fmtDate(c.last_edd)}</Item>
          <Item label="Recent Risk Rating"><RiskBadge risk={c.risk} /></Item>
          <Item label="Recent Root Cause">
            <span className="co-tags">{c.root_causes.map((r) => <span key={r} className="tag">{r}</span>)}</span>
          </Item>
        </dl>
      </div>
    </Modal>,
    document.body,
  );
}
