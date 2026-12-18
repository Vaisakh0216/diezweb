import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// Small chart kit for the Dashboard. Colours are the --viz-* tokens in index.css (checked for colour-blind readers in both themes).
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const day = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const span = (a, b) => (day(a) === day(b) ? day(a) : `${day(a)} – ${day(b)}`);
export const num = (n) => n.toLocaleString('en-US');
export const pct = (n, total) => { const p = total ? (n / total) * 100 : 0; return p > 0 && p < 0.5 ? '<1%' : `${Math.round(p)}%`; };

/** Pointer tooltip: spread tip.on(content) on a mark, render tip.node once. */
export function useTip() {
  const [t, setT] = useState(null);
  const on = (content) => ({
    onPointerMove: (e) => setT({ x: e.clientX, y: e.clientY, content }),
    onPointerLeave: () => setT(null),
  });
  const node = t && <Tip x={t.x} y={t.y}>{t.content}</Tip>;
  return { on, node };
}
function Tip({ x, y, children }) {
  const left = x > window.innerWidth - 220;
  // on <body>: a card's entry animation and blur would otherwise trap a fixed element inside the card
  return createPortal(<div className="viz-tip" role="presentation" style={{ top: Math.max(y - 12, 60), ...(left ? { right: window.innerWidth - x + 14 } : { left: x + 14 }) }}>{children}</div>, document.body);
}
export const TipRow = ({ color, value, label }) => (
  <div className="viz-tip-row">{color && <i style={{ background: color }} />}<b>{value}</b><span>{label}</span></div>
);
export const Legend = ({ items, line }) => (
  <div className="viz-legend">{items.map(([label, color]) => <span key={label}><i className={line ? 'line' : ''} style={{ background: color }} /><span>{label}</span></span>)}</div>
);

/** data as a table: the accessible twin of every chart. columns: [label, row => value] */
export const DataTable = ({ columns, rows }) => (
  <div className="table-wrap viz-table">
    <table>
      <thead><tr>{columns.map(([l]) => <th key={l}>{l}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{columns.map(([l, get]) => <td key={l}>{get(r)}</td>)}</tr>)}</tbody>
    </table>
  </div>
);

const niceMax = (v) => { const p = 10 ** Math.floor(Math.log10(Math.max(v, 1))); return [1, 2, 4, 5, 10].map((m) => m * p).find((m) => m >= v && m % 1 === 0 && m >= 4) || 4; };

/** Trend lines on one axis. series: [{ key, label, color }]. Pointer or arrow keys move the crosshair. */
export function LineChart({ data, series, label }) {
  const ref = useRef(); const [w, setW] = useState(0); const [at, setAt] = useState(null);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    o.observe(ref.current); return () => o.disconnect();
  }, []);
  useEffect(() => setAt(null), [data]);
  const H = 260; const L = 34; const R = 14; const T = 12; const B = 28;
  const max = niceMax(Math.max(...data.flatMap((d) => series.map((s) => d[s.key]))));
  const x = (i) => L + (i * (w - L - R)) / (data.length - 1);
  const y = (v) => T + (1 - v / max) * (H - T - B);
  const every = Math.ceil(data.length / Math.max(2, Math.floor((w - L) / 70)));
  const move = (e) => {
    const r = ref.current.getBoundingClientRect();
    setAt(Math.max(0, Math.min(data.length - 1, Math.round(((e.clientX - r.left - L) / (w - L - R)) * (data.length - 1)))));
  };
  const key = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (step) { e.preventDefault(); setAt((i) => Math.max(0, Math.min(data.length - 1, (i ?? (step > 0 ? -1 : data.length)) + step))); } else if (e.key === 'Escape') setAt(null);
  };
  const d = at != null && data[at];
  return (
    <div className="viz-line" ref={ref} dir="ltr" tabIndex={0} role="group" aria-label={label} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)}
      onKeyDown={key} onBlur={() => setAt(null)}>
      {w > 0 && (
        <svg width={w} height={H} aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}><line x1={L} x2={w - R} y1={y((max / 4) * i)} y2={y((max / 4) * i)} className={i ? 'grid-l' : 'axis-l'} />
              <text x={L - 8} y={y((max / 4) * i) + 4} textAnchor="end">{(max / 4) * i}</text></g>
          ))}
          {data.map((p, i) => ((data.length - 1 - i) % every === 0 ? <text key={i} x={x(i)} y={H - 8} textAnchor={i === data.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'}>{day(p.to)}</text> : null))}
          {d && <line x1={x(at)} x2={x(at)} y1={T} y2={H - B} className="cross-l" />}
          {series.map((s) => <polyline key={s.key} points={data.map((p, i) => `${x(i)},${y(p[s.key])}`).join(' ')} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />)}
          {series.map((s) => { const i = at ?? data.length - 1; return <circle key={s.key} cx={x(i)} cy={y(data[i][s.key])} r="5" fill={s.color} className="dot" />; })}
        </svg>
      )}
      {d && (
        <div className="viz-tip in" role="status" style={{ top: 8, ...(x(at) > w / 2 ? { right: w - x(at) + 12 } : { left: x(at) + 12 }) }}>
          <div className="viz-tip-h">{span(d.from, d.to)}</div>
          {series.map((s) => <TipRow key={s.key} color={s.color} value={num(d[s.key])} label={s.label} />)}
        </div>
      )}
    </div>
  );
}

/**
 * Horizontal bars, value at the tip. rows: [{ label, value, parts?: [{ label, value, color }] }]
 * total: adds each row's share to its tooltip · onPick/picked: rows become filter buttons
 */
export function Bars({ rows, total, onPick, picked }) {
  const tip = useTip(); const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="viz-bars">
      {rows.map((r) => {
        const parts = (r.parts || [{ label: r.label, value: r.value, color: 'var(--viz-1)' }]).filter((p) => p.value);
        const Row = onPick ? 'button' : 'div';
        return (
          <Row key={r.label} className={`viz-bar ${picked && picked !== r.label ? 'dim' : ''}`}
            {...(onPick && { type: 'button', 'aria-pressed': picked === r.label, onClick: () => onPick(r.label) })}
            {...tip.on(<><div className="viz-tip-h">{r.label}</div>{r.parts ? parts.map((p) => <TipRow key={p.label} color={p.color} value={num(p.value)} label={p.label} />) : <TipRow value={num(r.value)} label={total ? pct(r.value, total) : ''} />}</>)}>
            <span className="viz-bar-l">{r.label}</span>
            <span className="viz-bar-t">
              <span className="viz-bar-f" style={{ width: `${(r.value / max) * 100}%` }}>{parts.map((p) => <i key={p.label} style={{ flexGrow: p.value, background: p.color }} />)}</span>
              <b>{num(r.value)}</b>
            </span>
          </Row>
        );
      })}
      {tip.node}
    </div>
  );
}

/** One whole split into parts, share printed where it fits. parts: [{ label, value, color }] */
export function SplitBar({ parts, label }) {
  const tip = useTip(); const total = parts.reduce((a, p) => a + p.value, 0);
  const text = parts.map((p) => `${p.label} ${p.value} (${pct(p.value, total)})`).join(', ');
  return (
    <>
      <div className="viz-split" role="img" aria-label={`${label}: ${text}`}>
        {parts.filter((p) => p.value).map((p) => (
          <span key={p.label} style={{ flexGrow: p.value, background: p.color }} {...tip.on(<TipRow color={p.color} value={`${num(p.value)} · ${pct(p.value, total)}`} label={p.label} />)}>
            {p.value / total >= 0.14 ? pct(p.value, total) : ''}
          </span>
        ))}
      </div>
      <Legend items={parts.map((p) => [p.label, p.color])} />
      {tip.node}
    </>
  );
}

/** Parts of a whole as a ring: total in the middle, counts and shares in the legend. parts: [{ label, value, color }] */
export function Donut({ parts, label, unit }) {
  const tip = useTip(); const total = parts.reduce((a, p) => a + p.value, 0);
  const R = 62; const len = 2 * Math.PI * R; const shown = parts.filter((p) => p.value); const gap = shown.length > 1 ? 2 : 0;
  let start = 0;
  return (
    <div className="viz-donut">
      <div className="viz-ring" role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${p.value} (${pct(p.value, total)})`).join(', ')}`}>
        <svg viewBox="0 0 160 160" aria-hidden="true">
          {shown.map((p) => {
            const l = (p.value / total) * len; const at = start; start += l;
            return <circle key={p.label} cx="80" cy="80" r={R} fill="none" stroke={p.color} strokeWidth="24" transform="rotate(-90 80 80)"
              strokeDasharray={`${Math.max(l - gap, 1)} ${len}`} strokeDashoffset={-at} {...tip.on(<TipRow color={p.color} value={`${num(p.value)} · ${pct(p.value, total)}`} label={p.label} />)} />;
          })}
        </svg>
        <div className="viz-ring-c"><b>{num(total)}</b><span>{unit}</span></div>
      </div>
      <ul>{parts.map((p) => <li key={p.label}><i style={{ background: p.color }} /><span>{p.label}</span><b>{num(p.value)}</b><small dir="ltr">{pct(p.value, total)}</small></li>)}</ul>
      {tip.node}
    </div>
  );
}

export function Sparkline({ values }) {
  const v = values.filter((n) => n != null); if (v.length < 2) return null;
  const lo = Math.min(...v); const hi = Math.max(...v); const pt = (n, i) => [3 + (i * 78) / (v.length - 1), 23 - ((n - lo) / (hi - lo || 1)) * 20];
  const [ex, ey] = pt(v[v.length - 1], v.length - 1);
  return <svg className="viz-spark" viewBox="0 0 86 26" aria-hidden="true"><polyline points={v.map((n, i) => pt(n, i).join()).join(' ')} /><circle cx={ex} cy={ey} r="3" /></svg>;
}
