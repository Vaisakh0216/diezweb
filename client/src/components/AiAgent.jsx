import React, { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { RiskBadge } from './ui.jsx';
import { useAuth, useMeta } from '../context.jsx';
import { fmtDate } from '../api.js';
import { getLang } from '../i18n.js';
import { answer } from '../assistant.js';
import makeScreeningsApi from '../screeningsApi.js';
import { SYSTEMS } from '../pages/Screenings.jsx';
import { moduleName } from '../pages/Cases.jsx';

const EXAMPLES = ['Falcon Crest Trading FZCO', 'DAFZ-204518', 'SR-DCC-0002', 'Show blocked companies', 'High risk companies'];
const OWNERSHIP = { direct: 'Direct', two: 'Two Layer', three: 'Three or more' };
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
const VOICE_ERRORS = {
  'not-allowed': 'Microphone access is blocked. Allow it in your browser settings.',
  'service-not-allowed': 'Microphone access is blocked. Allow it in your browser settings.',
  'audio-capture': 'No microphone was found.',
  'no-speech': 'I did not hear anything. Try again.',
  network: 'The speech service could not be reached. Check your connection.',
};

/** rows: [label, value, translate?] · empty values are left out; values are data, so not translated unless asked */
const Facts = ({ rows }) => (
  <dl className="ai-facts">
    {rows.filter(([, v]) => v != null && v !== '').map(([l, v, tr]) => (
      <div key={l}><dt>{l}</dt><dd {...(tr ? {} : { 'data-no-i18n': true, dir: 'auto' })}>{v}</dd></div>
    ))}
  </dl>
);

function CompanyContext({ c }) {
  const p = c.profile;
  return (
    <div className="ai-context">
      <div className="ai-name" data-no-i18n dir="auto">{c.name}</div>
      <div className="ai-badges">
        {c.license_no && <span className="tag" data-no-i18n dir="ltr">{c.license_no}</span>}
        {p && <span className="ai-risk"><span>Risk</span> <RiskBadge risk={p.risk} /></span>}
        {c.block ? <span className="badge leave">Blocked</span> : <span className="badge done">Not blocked</span>}
      </div>
      {c.block && (
        <section><h4>Block</h4><Facts rows={[['Cluster', c.block.cluster], ['Block Reason', c.block.reason]]} /></section>
      )}
      <section>
        <h4>Company</h4>
        {p ? (
          <Facts rows={[
            ['Activity', p.activity], ['Incorporation Date', fmtDate(p.incorporated)], ['Ownership Structure', OWNERSHIP[p.ownership], true],
            ['Parent Company Name', p.parent_name], ['Parent Company Jurisdiction', p.parent_jurisdiction],
            ['Is Parent Company Stock Listed', p.parent_listed == null ? null : p.parent_listed ? 'Yes' : 'No', true],
            ['No of Shareholders', p.shareholders], ['No of UBOs', p.ubos],
            ['Last License Renewed Date', fmtDate(p.license_renewed)], ['Last EDD Conducted', fmtDate(p.last_edd)],
            ['Recent Root Cause', p.root_causes.join(', '), true],
          ]} />
        ) : <p className="muted">No company profile on record.</p>}
      </section>
      <section>
        <h4>Applications</h4>
        {!c.applications.length && <p className="muted">No applications on record.</p>}
        {c.applications.map((a) => (
          <div key={a.request_no} className="ai-app">
            <div className="ai-app-head"><b data-no-i18n dir="ltr">{a.request_no}</b><span className="badge">{a.status}</span></div>
            <Facts rows={[
              ['Cases', a.case_type, true], ['Application Type', a.app_type, true], ['BU', a.bu], ['Assigned to', a.assigned_name || 'Unassigned', !a.assigned_name],
              ['World-Check Reference', a.wc_reference], ['Matched Individual/Company', a.matched_party],
              ['Is individual a UBO', a.matched_party ? (a.is_ubo ? 'Yes' : 'No') : null, true], ['Alert Category', a.alert_category, true],
              ['Action plan', a.module && moduleName(a.module), true], ['Escalated to', a.vp_name || a.escalated_name],
              ['Manager recommendation', a.esc_manager_rec, true], ['Reason for False', a.false_reason],
              ['Reason for no further action', a.nfa_reason],
            ]} />
          </div>
        ))}
      </section>
    </div>
  );
}

/** Floating AI Agent: ask by typing or speaking. Answers come from assistant.js (dummy data). */
export default function AiAgent() {
  const { user } = useAuth();
  const meta = useMeta();
  const screenings = useMemo(() => makeScreeningsApi(user, meta, SYSTEMS), [user, meta]);
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([]); // { id, me: text } | { id, reply }
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState('');
  const last = useRef(null); // company of the latest answer, for follow-up questions
  const nextId = useRef(1);
  const rec = useRef(null);
  const inputRef = useRef();
  const fabRef = useRef();
  const logRef = useRef();

  const stopVoice = () => { const r = rec.current; rec.current = null; setListening(false); r?.abort(); };
  const close = () => { stopVoice(); setOpen(false); setTimeout(() => fabRef.current?.focus()); };

  useEffect(() => () => { const r = rec.current; rec.current = null; r?.abort(); }, []);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);
  // show the start of a new answer, not its end: the full context is often taller than the panel
  useEffect(() => { const el = logRef.current; if (open && msgs.length) el.scrollTop = el.querySelector('.ai-turn:last-child')?.offsetTop - 12 || 0; }, [msgs, open]);

  const ask = async (question) => {
    const q = question.trim();
    if (!q || busy) return;
    stopVoice(); setVoiceMsg(''); setText(''); setBusy(true);
    const id = nextId.current++;
    setMsgs((m) => [...m, { id, q, reply: null }]);
    let reply;
    try {
      // the same rows the Screenings page shows, including changes made there
      const rows = await Promise.all(SYSTEMS.map((s) => screenings(`/cases?system=${s.id}&view=all&tab=all&scope=all`)));
      reply = answer(q, { last: last.current, applications: rows.flat(), glossary: meta.glossary });
      if (reply.company) last.current = reply.company.name;
    } catch { reply = { text: 'Something went wrong. Please try again.' }; }
    setMsgs((m) => m.map((x) => (x.id === id ? { ...x, reply } : x)));
    setBusy(false);
    inputRef.current?.focus();
  };

  const toggleVoice = () => {
    if (listening) { rec.current?.stop(); return; }
    if (!Speech) { setVoiceMsg('Voice input is not supported in this browser. Use Chrome, Edge or Safari.'); return; }
    const r = new Speech();
    r.lang = getLang() === 'ar' ? 'ar-AE' : 'en-US';
    r.interimResults = true;
    r.onresult = (e) => { if (rec.current === r) setText([...e.results].map((x) => x[0].transcript).join('')); };
    r.onerror = (e) => { if (rec.current === r && e.error !== 'aborted') setVoiceMsg(VOICE_ERRORS[e.error] || 'Voice input stopped. Try again.'); };
    r.onend = () => { if (rec.current !== r) return; rec.current = null; setListening(false); inputRef.current?.focus(); };
    rec.current = r; setVoiceMsg(''); setText(''); setListening(true);
    try { r.start(); } catch { rec.current = null; setListening(false); setVoiceMsg('Voice input stopped. Try again.'); }
  };

  return (
    <>
      {open && (
        <section className="ai-panel" id="ai-panel" role="dialog" aria-label="AI Agent" onKeyDown={(e) => e.key === 'Escape' && close()}>
          <header className="ai-head">
            <span className="ai-logo"><Icon name="sparkles" /></span>
            <div className="ai-title"><b>AI Agent</b><small>Sample data</small></div>
            {msgs.length > 0 && (
              <button type="button" className="btn btn-sm btn-ghost" id="ai-clear" disabled={busy}
                onClick={() => { setMsgs([]); last.current = null; inputRef.current?.focus(); }}>Clear</button>
            )}
            <button type="button" className="btn btn-ghost icon-btn" id="ai-close" onClick={close} aria-label="Close"><Icon name="close" /></button>
          </header>
          <div className="ai-log" ref={logRef} role="log" aria-live="polite">
            {!msgs.length && (
              <div className="ai-welcome">
                <p>Ask about an application, a company or a license number. You can type or speak.</p>
                <div className="ai-chips">{EXAMPLES.map((x) => <button key={x} type="button" className="ai-chip" onClick={() => ask(x)}>{x}</button>)}</div>
              </div>
            )}
            {msgs.map(({ id, q, reply }) => (
              <div key={id} className="ai-turn">
                <div className="ai-me" data-no-i18n dir="auto">{q}</div>
                <div className="ai-reply">
                  {!reply ? <span className="muted">Looking it up…</span> : (
                    <>
                      <p>{reply.text}</p>
                      {reply.note && <p className="ai-note" data-no-i18n dir="auto">{reply.note}</p>}
                      {reply.company && <CompanyContext c={reply.company} />}
                      {reply.items && (
                        <div className="ai-items">
                          {reply.items.map((i) => (
                            <button key={i.ask} type="button" className="ai-item" onClick={() => ask(i.ask)}>
                              <span data-no-i18n dir="auto">{i.label}</span><small data-no-i18n dir="ltr">{i.meta}</small>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
          <form className="ai-form" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
            <input ref={inputRef} id="ai-input" className="input" type="text" autoComplete="off" maxLength={300} value={text} dir="auto"
              onChange={(e) => setText(e.target.value)} aria-label="Ask the AI Agent"
              placeholder={listening ? 'Listening…' : 'Ask about a company or application'} />
            <button type="button" id="ai-mic" className={`btn icon-btn ai-mic ${listening ? 'on' : ''}`} aria-pressed={listening} onClick={toggleVoice}
              title={listening ? 'Stop listening' : 'Speak'} aria-label={listening ? 'Stop listening' : 'Speak'}><Icon name="mic" /></button>
            <button type="submit" id="ai-send" className="btn btn-primary icon-btn" disabled={busy || !text.trim()} title="Send" aria-label="Send"><Icon name="send" /></button>
          </form>
          <div className="ai-foot" role="status">
            {voiceMsg ? <span className="ai-err">{voiceMsg}</span> : 'Speech is converted to text by your browser’s speech service.'}
          </div>
        </section>
      )}
      <button ref={fabRef} type="button" id="ai-fab" className={`ai-fab ${open ? 'is-open' : ''}`} aria-expanded={open} aria-controls="ai-panel"
        title="AI Agent" aria-label="AI Agent" onClick={() => (open ? close() : setOpen(true))}>
        <Icon name={open ? 'close' : 'sparkles'} />
      </button>
    </>
  );
}
