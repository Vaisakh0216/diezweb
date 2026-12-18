import React, { useCallback, useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import CompanyDetails from './CompanyDetails.jsx';
import { DUMMY_COMPANIES } from '../dummyCompanies.js';

const findCompanies = (q) => {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return DUMMY_COMPANIES.filter((c) => c.name.toLowerCase().includes(s) || c.license_no.toLowerCase().includes(s));
};

/**
 * Search by company name or license number. Enter or a click on a match opens the company pop-up.
 * Used in the header and on the Quick Search page; each instance needs its own id.
 */
export default function QuickSearch({ id = 'quick-search', autoFocus = false }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [company, setCompany] = useState(null);
  const ref = useRef();
  const inputRef = useRef();
  const results = findCompanies(q);
  const showList = open && !!q.trim();

  useEffect(() => {
    const h = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const show = (c) => { setOpen(false); setCompany(c); };
  const closeDetails = useCallback(() => { setCompany(null); inputRef.current?.focus(); }, []);

  const onKeyDown = (e) => {
    if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'Tab') setOpen(false);
    else if (e.key === 'Enter') {
      e.preventDefault(); // the pop-up focuses its Close button: this key press must not reach it
      if (!showList) setOpen(true);
      else if (results[cursor]) show(results[cursor]);
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && results.length) {
      e.preventDefault();
      if (!showList) { setOpen(true); return; }
      setCursor((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
    }
  };

  return (
    <div className="qs" ref={ref} role="search">
      <Icon name="search" className="qs-icon" />
      <input
        ref={inputRef} id={id} autoFocus={autoFocus} className="input" type="text" autoComplete="off" spellCheck={false}
        placeholder="Company Name / License No" aria-label="Company Name / License No"
        role="combobox" aria-autocomplete="list" aria-expanded={showList} aria-controls={`${id}-list`}
        aria-activedescendant={showList && results.length ? `${id}-${cursor}` : undefined}
        value={q}
        onChange={(e) => { setQ(e.target.value); setCursor(0); setOpen(true); }}
        onClick={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      {q && (
        <button type="button" className="qs-clear" aria-label="Clear" title="Clear"
          onClick={() => { setQ(''); setOpen(false); inputRef.current?.focus(); }}>
          <Icon name="close" />
        </button>
      )}
      {showList && (
        <div className="qs-pop">
          <div id={`${id}-list`} role="listbox" aria-label="Results">
            {results.map((c, i) => (
              <div key={c.license_no} id={`${id}-${i}`} role="option" aria-selected={i === cursor} data-no-i18n
                className={`qs-opt ${i === cursor ? 'on' : ''}`} onMouseEnter={() => setCursor(i)} onClick={() => show(c)}>
                <span className="qs-name" dir="auto">{c.name}</span>
                <span className="qs-lic" dir="ltr">{c.license_no}</span>
              </div>
            ))}
          </div>
          {!results.length && <div className="qs-empty" role="status">No matching company found</div>}
        </div>
      )}
      {company && <CompanyDetails company={company} onClose={closeDetails} />}
    </div>
  );
}
