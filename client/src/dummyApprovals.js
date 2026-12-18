// PLACEHOLDER for EDD > Management Approval (UI only): which applications were sent. Nothing is saved or sent to anyone yet;
// replace with API calls when the feature is built. Kept while moving between pages; a page refresh starts again.
let sent = {}; // application id -> when it was sent

export const getSent = () => sent;
export const sendForApproval = (ids) => {
  const at = new Date().toISOString();
  sent = { ...sent, ...Object.fromEntries(ids.map((id) => [id, at])) };
  return sent;
};
