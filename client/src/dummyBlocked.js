// PLACEHOLDER DATA for Risk Escalations > Block (UI only, fictional companies). Replace with an API call when the feature is built.
let blocked = [
  { license_no: 'DSO-141027', company: 'Silver Palm General Trading FZCO', cluster: 'DSO', reason: 'Confirmed sanctions match on a shareholder' },
  { license_no: 'DAFZ-226310', company: 'Crescent Gate Shipping FZE', cluster: 'DAFZ', reason: 'Source of funds documents not provided after repeated requests' },
  { license_no: 'DCC-348092', company: 'Marble Arch Bullion LLC', cluster: 'DCC', reason: 'Adverse media: money laundering investigation' },
  { license_no: 'DSO-152764', company: 'Vertex Harbour Consulting FZ-LLC', cluster: 'DSO', reason: 'UBO could not be verified' },
  { license_no: 'DAFZ-231885', company: 'Red Cedar Aviation Parts FZCO', cluster: 'DAFZ', reason: 'Suspected dual-use goods shipments to a restricted jurisdiction' },
  { license_no: 'DCC-355410', company: 'Opal Coast Foodstuff Trading LLC', cluster: 'DCC', reason: 'Forged trade license submitted during renewal' },
];

// kept while moving between pages (the Block page and the AI Agent read the same list); a page refresh starts again
export const getBlocked = () => blocked;
export const unblock = (license_no) => { blocked = blocked.filter((r) => r.license_no !== license_no); return blocked; };
