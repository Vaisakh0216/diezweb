// The letter sent with "Escalate to Haider", and the approval PDF made from it (letter + signature block + watermark).
import { ORG } from './org.js';
import { DUMMY_COMPANIES } from './dummyCompanies.js';

export const APPROVER = { name: 'Haider', title: 'AML Vice President' };

/** Standard letter. The license number comes from the (dummy) company list; the UBO from the review when the match is a UBO. */
export function buildVpLetter({ company, license = DUMMY_COMPANIES.find((c) => c.name === company)?.license_no, ubo }) {
  return `Dear ${APPROVER.name},

Company: ${company}
License No.: ${license || ''}
UBO: ${ubo || ''}

During the AML review, potential money laundering indicators were identified, including unexplained source of funds and suspicious transaction patterns. The case has been classified as High Risk.

Compliance recommends rejecting the application, subject to management’s final approval.

Kindly review and provide your approval.`;
}
/** what still has to be filled in before the letter can be sent */
export function letterMissing(letter) {
  if (!letter.trim()) return ['Letter to Haider'];
  return [['License No.', /^License No\.:[ \t]*$/m], ['UBO', /^UBO:[ \t]*$/m]].filter(([, re]) => re.test(letter)).map(([l]) => l);
}

/* ---------- PDF: each A4 page is drawn on a canvas and embedded as an image, so any language prints correctly ---------- */
const W = 595; const H = 842; const M = 64; const SCALE = 3; const LINE = 19; // points
const FONT = 'Inter, "IBM Plex Sans Arabic", system-ui, sans-serif';
const isRtl = (s) => /^[^A-Za-z]*[؀-ۿ]/.test(s);

function newPage() {
  const canvas = document.createElement('canvas'); canvas.width = W * SCALE; canvas.height = H * SCALE;
  const x = canvas.getContext('2d'); x.scale(SCALE, SCALE);
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  x.save(); x.translate(W / 2, H / 2); x.rotate(-Math.PI / 5); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 170px ${FONT}`; x.fillStyle = 'rgba(70, 60, 160, .09)'; x.fillText(ORG.company, 0, 0); x.restore();
  x.fillStyle = '#16181f'; x.textBaseline = 'alphabetic';
  return { canvas, x };
}
function wrap(x, text, width) {
  const out = []; let line = '';
  for (let word of text.split(/\s+/)) {
    if (line && x.measureText(`${line} ${word}`).width > width) { out.push(line); line = ''; }
    while (x.measureText(word).width > width) { // a single word longer than the line
      let n = word.length; while (n > 1 && x.measureText(word.slice(0, n)).width > width) n--;
      out.push(word.slice(0, n)); word = word.slice(n);
    }
    line = line ? `${line} ${word}` : word;
  }
  return [...out, line];
}
const loadImage = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

async function drawPages({ letter, signature }) {
  await document.fonts?.ready;
  const pages = [newPage()]; let y = M + 12;
  const page = () => pages[pages.length - 1].x;
  const room = (h) => { if (y + h > H - M) { pages.push(newPage()); y = M + 12; } };
  const write = (text, weight = 400) => {
    const font = `${weight} 12px ${FONT}`; page().font = font;
    for (const line of wrap(page(), text, W - 2 * M)) {
      room(LINE); const x = page(); const rtl = isRtl(text);
      x.font = font; x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = rtl ? 'right' : 'left';
      x.fillText(line, rtl ? W - M : M, y); y += LINE;
    }
  };
  for (const p of letter.trim().split('\n')) { if (p.trim()) write(p.trim()); else y += LINE * 0.7; }
  y += LINE * 1.6;
  room(LINE * 4 + 84); // the signature block is never split over two pages
  write('Approved by'); write(APPROVER.name, 700); write(APPROVER.title); write('Signature');
  const x = page();
  if (signature) {
    const img = await loadImage(signature); const k = Math.min(200 / img.width, 66 / img.height);
    x.drawImage(img, M, y - 4, img.width * k, img.height * k);
  }
  x.strokeStyle = '#16181f'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(M, y + 66); x.lineTo(M + 200, y + 66); x.stroke();
  return pages.map((p) => p.canvas);
}

/** smallest valid PDF around one JPEG per page */
function pdfFrom(jpegs, title) {
  const enc = new TextEncoder(); const parts = []; const offsets = []; let size = 0;
  const add = (d) => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); size += b.length; };
  const obj = (n, ...body) => { offsets[n] = size; add(`${n} 0 obj\n`); body.forEach(add); add('\nendobj\n'); };
  const hex = `FEFF${[...Array(title.length).keys()].map((i) => title.charCodeAt(i).toString(16).padStart(4, '0')).join('')}`;
  add('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${jpegs.length} /Kids [${jpegs.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}] >>`);
  obj(3, `<< /Title <${hex}> >>`);
  jpegs.forEach((j, i) => {
    const n = 4 + i * 3; const draw = `q ${W} 0 0 ${H} 0 0 cm /I Do Q`;
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Contents ${n + 1} 0 R /Resources << /XObject << /I ${n + 2} 0 R >> >> >>`);
    obj(n + 1, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
    obj(n + 2, `<< /Type /XObject /Subtype /Image /Width ${W * SCALE} /Height ${H * SCALE} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.length} >>\nstream\n`, j, '\nendstream');
  });
  const xref = size;
  add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`);
  add(`trailer\n<< /Size ${offsets.length} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

/** -> { blob, images }: the PDF, and its pages as pictures for browsers that cannot show a PDF inside a page */
export async function approvalPdf({ letter, signature, title }) {
  const canvases = await drawPages({ letter, signature });
  const images = canvases.map((c) => c.toDataURL('image/jpeg', 0.92));
  const bytes = (u) => Uint8Array.from(atob(u.split(',')[1]), (c) => c.charCodeAt(0));
  return { blob: pdfFrom(images.map(bytes), title), images };
}
