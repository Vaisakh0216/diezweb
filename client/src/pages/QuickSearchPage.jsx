import React from 'react';
import QuickSearch from '../components/QuickSearch.jsx';

/** Quick Search menu: the header's company search as a full page. */
export default function QuickSearchPage() {
  return (
    <>
      <div className="page-head"><div><div className="crumb">Modules</div><h1>Quick Search</h1><p>Find a company and view its details.</p></div></div>
      <div className="card qs-card"><QuickSearch id="page-search" autoFocus /></div>
    </>
  );
}
