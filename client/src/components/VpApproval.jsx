import React, { useEffect, useRef, useState } from 'react';
import { Modal } from './ui.jsx';
import { approvalPdf } from '../vpLetter.js';

/** Haider signs with a mouse, finger or pen. onChange(PNG data URL | null) */
export function SignaturePad({ onChange }) {
  const ref = useRef(); const drawing = useRef(false); const [signed, setSigned] = useState(false);
  const at = (e) => { const r = ref.current.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * ref.current.width, ((e.clientY - r.top) / r.height) * ref.current.height]; };
  const start = (e) => {
    e.preventDefault(); ref.current.setPointerCapture(e.pointerId); drawing.current = true;
    const x = ref.current.getContext('2d'); x.lineWidth = 4; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#14213d';
    const p = at(e); x.beginPath(); x.moveTo(...p); x.lineTo(...p); x.stroke();
  };
  const move = (e) => { if (!drawing.current) return; const x = ref.current.getContext('2d'); x.lineTo(...at(e)); x.stroke(); };
  const end = () => { if (!drawing.current) return; drawing.current = false; setSigned(true); onChange(ref.current.toDataURL('image/png')); };
  const clear = () => { ref.current.getContext('2d').clearRect(0, 0, 600, 198); setSigned(false); onChange(null); };
  return (
    <div className="sign">
      <canvas id="rv-sign" ref={ref} width="600" height="198" aria-label="Signature" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} />
      <div className="sign-foot">
        <span className="muted">Sign in the box. If you leave it empty, the PDF shows a blank signature line.</span>
        <button type="button" className="btn btn-sm" disabled={!signed} onClick={clear}>Clear</button>
      </div>
    </div>
  );
}

/** Pop-up with the approval PDF of a screening approved by Haider */
export function ApprovalPdf({ c, onClose }) {
  const [doc, setDoc] = useState(null); const [err, setErr] = useState(false);
  const name = `Approval ${c.request_no}.pdf`;
  useEffect(() => {
    let url; let gone = false;
    approvalPdf({ letter: c.vp_letter, signature: c.vp_signature, title: `Approval ${c.request_no}` })
      .then(({ blob, images }) => { if (gone) return; url = URL.createObjectURL(blob); setDoc({ url, images }); })
      .catch(() => !gone && setErr(true));
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, [c.id, c.vp_letter, c.vp_signature]);
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <Modal wide title={`Approval · ${c.request_no}`} onClose={onClose}
      footer={<><button type="button" className="btn" onClick={onClose}>Close</button>
        {doc && <a id="btn-pdf-download" className="btn btn-primary" href={doc.url} download={name}>Download PDF</a>}</>}>
      {err ? <div className="error-box">The PDF could not be created. Please try again.</div>
        : !doc ? <div className="empty">Loading…</div>
        : navigator.pdfViewerEnabled ? <iframe className="pdf-view" id="approval-pdf" title={name} src={`${doc.url}#navpanes=0&view=FitH`} />
        : <div className="pdf-view pages">{doc.images.map((src, i) => <img key={i} src={src} alt={i ? '' : c.vp_letter} />)}</div>}
    </Modal>
  );
}
