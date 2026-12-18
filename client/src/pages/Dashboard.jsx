import React, { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { exportCSV } from '../api.js';
import { useAuth } from '../context.jsx';
import Icon from '../components/Icon.jsx';
import { isAdmin as isAdminUser } from '../roles.js';
import { analyse, RANGES, TARGET_DAYS } from '../analytics.js';
import { sampleApplications, BU_LIST } from '../dummyAnalytics.js';
import { getBlocked } from '../dummyBlocked.js';
import { DUMMY_SCREENINGS } from '../dummyScreenings.js';
import { Bars, DataTable, Donut, Legend, LineChart, SplitBar, Sparkline, day, num, pct, span } from '../components/charts.jsx';

const SERIES = [{ key: 'received', label: 'Received', color: 'var(--viz-1)' }, { key: 'approved', label: 'Approved', color: 'var(--viz-3)' }, { key: 'alerts', label: 'Alerts found', color: 'var(--viz-2)' }];
const STATUS_COLORS = ['var(--viz-3)', 'var(--viz-1)', 'var(--viz-4)', 'var(--viz-5)']; // Approved keeps its colour from the line chart
const PLAN_COLORS = ['var(--viz-1)', 'var(--viz-2)', 'var(--viz-3)'];
const oneDp = (n) => (n == null ? '—' : n.toFixed(1));

/** good: 'up' | 'down' | null (neither direction is good news) */
function Kpi({ id, icon, label, value, unit, change, days, good, prev, trend }) {
  const rounded = change == null ? null : days ? +change.toFixed(1) : Math.round(change);
  const tone = !rounded || !good ? '' : (rounded > 0) === (good === 'up') ? 'good' : 'bad';
  return (
    <div className="card dash-kpi" id={id}>
      <div className="dash-kpi-l"><span className="dash-kpi-i"><Icon name={icon} /></span><span>{label}</span></div>
      <div className="dash-kpi-v"><b>{value}</b>{unit && <small>{unit}</small>}</div>
      <div className="dash-kpi-d">
        {rounded == null ? <span>No earlier data</span> : (
          <><span className={`delta ${tone}`} dir="ltr">{rounded > 0 ? '▲' : rounded < 0 ? '▼' : '■'} {Math.abs(rounded)}{days ? '' : '%'}</span>{days && <span>days</span>}<span>{prev}</span></>
        )}
      </div>
      <Sparkline values={trend} />
    </div>
  );
}

function Panel({ title, sub, action, className = '', table, showTable, empty, children }) {
  return (
    <section className={`card dash-panel ${className}`}>
      <header><div><h3>{title}</h3>{sub && <p>{sub}</p>}</div>{action}</header>
      {empty ? <div className="empty">No data for this selection</div> : showTable ? <DataTable {...table} /> : children}
    </section>
  );
}

/** Dashboard: compliance analytics. Sample data for now (dummyAnalytics.js). */
export default function Dashboard() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const range = RANGES[params.get('range')] ? params.get('range') : '12w';
  const bu = BU_LIST.includes(params.get('bu')) ? params.get('bu') : '';
  const tables = params.get('view') === 'tables';
  const set = (k, v) => setParams((p) => { const n = new URLSearchParams(p); v ? n.set(k, v) : n.delete(k); return n; }, { replace: true });
  const a = useMemo(() => analyse(sampleApplications(), { range, bu, buList: BU_LIST }), [range, bu]);
  const { kpi } = a; const { prev } = RANGES[range];
  const openTotal = kpi.open.value; const matches = kpi.matches.value;
  const plans = a.plans.map((p, i) => ({ ...p, color: PLAN_COLORS[i] }));
  const share = (total) => [['Share', (r) => pct(r.value, total)]];
  const count = [['Count', (r) => num(r.value)]];
  const top = a.causes[0];
  const first = a.trend[0].from; const last = a.trend[a.trend.length - 1].to;
  const more = params.get('more') === '1';
  const outcome = a.outcome.map((s, i) => ({ ...s, color: STATUS_COLORS[i] }));
  const alerts = a.alerts.map((s, i) => ({ ...s, color: PLAN_COLORS[i] }));
  const recent = DUMMY_SCREENINGS.filter((s) => s.alert_category && (!bu || s.bu === bu)).map((s) => ({ ...s, days: s.days || 0 }))
    .sort((x, y) => x.days - y.days).slice(0, 5);
  const ago = (d) => (d === 0 ? 'Today' : d === 1 ? 'Yesterday' : `${d} days ago`);
  const exportRows = () => exportCSV(`compliance-overview-sample-data-${range}${bu ? `-${bu}` : ''}.csv`, [
    ['Summary', 'Applications received', kpi.received.value], ['Summary', 'Approved', kpi.approved.value], ['Summary', 'Alerts found', kpi.alerts.value],
    ['Summary', 'True Matches', kpi.matches.value], ['Summary', 'Open now', openTotal], ['Summary', 'Average days to approve', oneDp(kpi.days.value)],
    ...a.trend.flatMap((t) => SERIES.map((s) => [`Application volume: ${s.label}`, span(t.from, t.to), t[s.key]])),
    ...[['Overall status', a.outcome], ['Screening results', a.funnel], ['Alerts by category', a.alerts], ['Age of open applications', a.ageing], ['Business units', a.units],
      ['Root causes', a.causes], ['Application types', a.types], ['True Match action plans', a.plans]].flatMap(([s, rows]) => rows.map((r) => [s, r.label, r.value])),
  ], [{ label: 'Section', get: (r) => r[0] }, { label: 'Item', get: (r) => r[1] }, { label: 'Value', get: (r) => r[2] }]);
  const blocked = getBlocked().filter((b) => !bu || b.cluster === bu).length;

  return (
    <div className="dash">
      <div className="page-head">
        <div><div className="crumb">Dashboard</div>
          <h1 className="dash-title"><span>Compliance Overview</span> <span className="badge new" id="dash-sample">Sample data</span></h1>
          <p><span>Applications, risk and screening at a glance.</span> <span className="dash-dates"><span>{day(first)}</span> {first.getFullYear()} – <span>{day(last)}</span> {last.getFullYear()}</span></p></div>
        <div className="row dash-filters" role="group" aria-label="Filters">
          <select id="dash-range" className="input" aria-label="Period" value={range} onChange={(e) => set('range', e.target.value)}>
            {Object.entries(RANGES).map(([k, r]) => <option key={k} value={k}>{r.label}</option>)}
          </select>
          <select id="dash-bu" className="input" aria-label="Business unit" value={bu} onChange={(e) => set('bu', e.target.value)}>
            <option value="">All business units</option>
            {BU_LIST.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <button id="dash-export" type="button" className="btn" onClick={exportRows}>⤓ Export</button>
        </div>
      </div>

      <div className="dash-kpis">
        <Kpi id="kpi-received" icon="inbox" label="Applications received" value={num(kpi.received.value)} change={kpi.received.change} prev={prev} trend={a.trend.map((t) => t.received)} />
        <Kpi id="kpi-approved" icon="check" label="Approved" value={num(kpi.approved.value)} change={kpi.approved.change} good="up" prev={prev} trend={a.trend.map((t) => t.approved)} />
        <Kpi id="kpi-alerts" icon="bell" label="Alerts found" value={num(kpi.alerts.value)} change={kpi.alerts.change} prev={prev} trend={a.trend.map((t) => t.alerts)} />
        <Kpi id="kpi-matches" icon="target" label="True Matches" value={num(matches)} change={kpi.matches.change} prev={prev} trend={a.trend.map((t) => t.matches)} />
        <Kpi id="kpi-open" icon="folder" label="Open now" value={num(openTotal)} change={kpi.open.change} good="down" prev="since the period began" trend={a.trend.map((t) => t.open)} />
        <Kpi id="kpi-days" icon="clock" label="Average time to approve" value={oneDp(kpi.days.value)} unit="days" change={kpi.days.change} days good="down" prev={prev} trend={a.trend.map((t) => t.days)} />
      </div>

      <div className="dash-grid">
        <Panel className="w7" title="Application volume trend" sub="Number of applications" showTable={tables}
          table={{ rows: a.trend, columns: [['Dates', (r) => span(r.from, r.to)], ['Received', (r) => num(r.received)], ['Approved', (r) => num(r.approved)], ['Alerts found', (r) => num(r.alerts)]] }}>
          <Legend line items={SERIES.map((s) => [s.label, s.color])} />
          <LineChart data={a.trend} series={SERIES} label="Application volume trend. Use the left and right arrow keys to read the values." />
        </Panel>
        <Panel className="w5" title="Overall status" sub="Where applications received in this period stand today" showTable={tables} empty={!a.total}
          table={{ rows: a.outcome, columns: [['Status', (r) => r.label], ...count, ...share(a.total)] }}>
          <Donut parts={outcome} label="Overall status" unit="applications" />
        </Panel>

        <Panel className="w4" title="Screening results" sub="From first check to confirmed match" showTable={tables} empty={!a.total}
          table={{ rows: a.funnel, columns: [['Stage', (r) => r.label], ...count, ...share(a.total)] }}>
          <Bars rows={a.funnel} total={a.total} />
        </Panel>
        <Panel className="w4" title="Alerts by category" sub="Why alerts were raised" showTable={tables} empty={!kpi.alerts.value}
          table={{ rows: a.alerts, columns: [['Alert Category', (r) => r.label], ...count, ...share(kpi.alerts.value)] }}>
          <Donut parts={alerts} label="Alerts by category" unit="alerts" />
        </Panel>
        <Panel className="w4 last" title="Recent alerts" sub="Latest from Screenings" action={<Link to="/screenings">View all</Link>} empty={!recent.length}>
          <ul className="dash-alerts" id="dash-alerts">
            {recent.map((s) => (
              <li key={s.request_no}><span className="dash-kpi-i"><Icon name="bell" /></span>
                <div><b data-no-i18n dir="ltr">{s.company}</b><small><span data-no-i18n>{s.bu}</span> · <span>{ago(s.days)}</span></small></div>
                <span className="tag">{s.alert_category}</span></li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="dash-more">
        <button id="dash-more" type="button" className="btn" aria-expanded={more} onClick={() => set('more', more ? '' : '1')}>{more ? 'Hide detailed analytics' : 'Show detailed analytics'}</button>
        <button id="dash-tables" type="button" className="btn" aria-pressed={tables} onClick={() => set('view', tables ? '' : 'tables')}>{tables ? 'Show as charts' : 'Show as tables'}</button>
      </div>

      {more && <>
      <section className="card dash-notes" aria-label="Needs attention">
        <h3>Needs attention</h3>
        <ul>
          <li><b>{num(a.overdue)}</b><span>{`open applications are past the ${TARGET_DAYS}-day target`}</span></li>
          <li><b>{num(a.statuses[2].value)}</b><span>applications were returned for reupload</span></li>
          <li><b>{num(blocked)}</b><span>companies are blocked</span><Link to="/cases/block">View list</Link></li>
          {top && <li><b>{pct(top.value, a.total)}</b><span>of applications share the top root cause:</span><span>{top.label}</span></li>}
        </ul>
      </section>

      <div className="dash-grid">
        <Panel className="w4" title="Age of open applications" sub="Time since they were received, as of today" showTable={tables} empty={!openTotal}
          table={{ rows: a.ageing, columns: [['Age', (r) => r.label], ...count, ...share(openTotal)] }}>
          <Bars rows={a.ageing} total={openTotal} />
          <div className="dash-statuses">{a.statuses.map((s) => <div key={s.label}><b>{num(s.value)}</b><span>{s.label}</span></div>)}</div>
        </Panel>

        <Panel className="w4" title="Business units" sub="Applications by risk rating. Select one to filter." showTable={tables}
          table={{ rows: a.units, columns: [['BU', (r) => r.label], ['High', (r) => num(r.high)], ['Medium High', (r) => num(r.medium)], ['Total', (r) => num(r.value)]] }}>
          <Legend items={[['High', 'var(--viz-strong)'], ['Medium High', 'var(--viz-soft)']]} />
          <Bars picked={bu} onPick={(b) => set('bu', b === bu ? '' : b)}
            rows={a.units.map((u) => ({ ...u, parts: [{ label: 'High', value: u.high, color: 'var(--viz-strong)' }, { label: 'Medium High', value: u.medium, color: 'var(--viz-soft)' }] }))} />
        </Panel>
        <Panel className="w4 last" title="Root causes" sub="An application can have more than one" showTable={tables} empty={!a.causes.length}
          table={{ rows: a.causes, columns: [['Root Cause', (r) => r.label], ...count, ...share(a.total)] }}>
          <Bars rows={a.causes} total={a.total} />
        </Panel>
        <Panel className="w6" title="Application types" sub="What clients are applying for" showTable={tables} empty={!a.types.length}
          table={{ rows: a.types, columns: [['Application Type', (r) => r.label], ...count, ...share(a.total)] }}>
          <Bars rows={a.types} total={a.total} />
        </Panel>

        <Panel className="w6" title="True Match action plans" sub="What happened next" showTable={tables} empty={!matches}
          table={{ rows: plans, columns: [['Action plan', (r) => r.label], ...count, ...share(matches)] }}>
          <SplitBar parts={plans} label="True Match action plans" />
        </Panel>

        {isAdminUser(user) && (
          <Panel className="w12" title="Team performance" sub={`Approvals in this period and open work today. Target: ${TARGET_DAYS} days.`}>
            <div className="table-wrap" id="dash-team">
              <table>
                <thead><tr><th>Officer</th><th>Open now</th><th>Past target</th><th>Approved</th><th>Average days to approve</th><th>Approved within target</th></tr></thead>
                <tbody>
                  {a.officers.map((o) => (
                    <tr key={o.name}>
                      <td><b>{o.name}</b></td><td>{o.open}</td><td>{o.overdue}</td><td>{o.approved}</td><td>{oneDp(o.days)}</td>
                      <td>{o.onTime == null ? '—' : <div className="dash-meter"><span><i style={{ width: `${o.onTime}%` }} /></span><b>{Math.round(o.onTime)}%</b></div>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}
      </div>
      </>}

      <p className="dash-foot"><Icon name="shield" /><span>These figures are generated samples, not real applications.</span></p>
    </div>
  );
}
