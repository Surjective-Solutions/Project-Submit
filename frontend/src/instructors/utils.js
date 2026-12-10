// Small helpers for the teacher Instructors page.

// "7", "0007", "ins 0007", "INS-0007" and "INS0007" all become "INS0007" (the letters INS plus at least 4 digits).
// Returns { id } when it is valid, or { error } with a message that is safe to show.
export function normaliseInstructorId(raw) {
  const text = String(raw ?? '').trim().toUpperCase().replace(/\s+/g, '');
  if (!text) return { error: 'Enter an Instructor ID.' };
  const match = /^(?:INS-?)?(\d{1,6})$/.exec(text);
  if (!match) return { error: 'That doesn’t look like an Instructor ID. IDs look like INS0003.' };
  return { id: `INS${match[1].padStart(4, '0')}` };
}

// hasini.r@gmail.com -> ha••••@gmail.com (never the whole address)
export function maskEmail(email) {
  const [local = '', domain = ''] = String(email ?? '').split('@');
  if (!domain) return '';
  return `${local.slice(0, 2)}••••@${domain}`;
}

const HONORIFICS = /^(mr|mrs|ms|miss|dr|prof|rev)\.?$/i;
const nameParts = (name) => String(name ?? '').split(/\s+/).filter((part) => part && !HONORIFICS.test(part));

export function initials(name) {
  const parts = nameParts(name);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const firstName = (name) => nameParts(name)[0] ?? String(name ?? '');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayKey = (date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

// "2026-10-12" or an ISO date-time -> "12 Oct 2026", or "Today" when it is today.
export function formatAdded(value, now = new Date()) {
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return '—';
  if (dayKey(date) === dayKey(now)) return 'Today';
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

// ISO date-time (or nothing) -> "Today", "Yesterday", "3 days ago", "2 weeks ago", "12 Oct 2026", or "Not yet".
export function formatLastActive(value, now = new Date()) {
  if (!value) return 'Not yet';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not yet';
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86400000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return plural(Math.floor(days / 7), 'week') + ' ago';
  return formatAdded(value, now);
}
