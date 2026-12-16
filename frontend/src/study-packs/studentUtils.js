// Small helpers for the student Study Packs pages.

// 'available' = not bought yet, 'pending' = a bank transfer was submitted and is waiting for approval,
// 'rejected' = the last bank transfer slip was turned down (the student can send a new one),
// 'active' = bought and still inside the access period, 'expired' = bought, access ended.
export function packState(pack, now = new Date()) {
  if (!pack.owned) {
    if (pack.paymentPending) return 'pending';
    return pack.paymentRejected ? 'rejected' : 'available';
  }
  if (pack.expiresAt && new Date(pack.expiresAt) < now) return 'expired';
  return 'active';
}

// The packs shown under "My packs": bought ones, and ones whose bank transfer is waiting for approval or was turned down.
export function isMine(pack) {
  return Boolean(pack.owned || pack.paymentPending || pack.paymentRejected);
}

// Returns an error message for a payment slip that can't be used, or '' if it is fine.
export function slipError(file, { types, maxBytes }) {
  if (!types.includes(file.type)) return 'Upload a photo (JPG, PNG, WebP) or a PDF of your payment slip.';
  if (file.size > maxBytes) return `This file is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is ${Math.round(maxBytes / 1024 / 1024)} MB.`;
  return '';
}

// "10 Jun 2027"
export function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
