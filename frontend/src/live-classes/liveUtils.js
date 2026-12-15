// Helpers for the student Live classes page: what state a session is in right now, and how to show its times.

// A session appears on the Live tab, with a Join button, this many minutes before it starts.
export const SHOW_BEFORE_MIN = 30;

const MIN = 60_000;

// 'live' | 'soon' (starts within SHOW_BEFORE_MIN minutes) | 'upcoming' (further away) | 'ended' | 'cancelled'
export function sessionState(session, now) {
  if (session.cancelled) return 'cancelled';
  const start = new Date(session.startsAt).getTime();
  const end = new Date(session.endsAt).getTime();
  const t = now.getTime();
  if (t >= end) return 'ended';
  if (t >= start) return 'live';
  if (start - t <= SHOW_BEFORE_MIN * MIN) return 'soon';
  return 'upcoming';
}

// true for a session that has not started yet but is close enough to be listed (a cancelled one is listed too, so
// a student who planned to join sees that it is off)
export function startsSoon(session, now) {
  const wait = new Date(session.startsAt).getTime() - now.getTime();
  return wait > 0 && wait <= SHOW_BEFORE_MIN * MIN;
}

// "6:15 PM"
export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

// "6:15 – 7:15 PM", or "11:30 AM – 12:30 PM" when the two halves of the day differ
export function formatRange(startIso, endIso) {
  const start = formatTime(startIso);
  const end = formatTime(endIso);
  const startHalf = start.slice(-2);
  const endHalf = end.slice(-2);
  return startHalf === endHalf ? `${start.slice(0, -3)} – ${end}` : `${start} – ${end}`;
}

export function durationLabel(startIso, endIso) {
  const minutes = Math.max(0, Math.round((new Date(endIso) - new Date(startIso)) / MIN));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h} h ${m} min`;
  return h ? `${h} h` : `${m} min`;
}

// "12 min", "2 h 10 min", "3 days"
export function untilLabel(ms) {
  const minutes = Math.max(1, Math.round(ms / MIN));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return minutes % 60 ? `${hours} h ${minutes % 60} min` : `${hours} h`;
  const days = Math.round(minutes / 1440);
  return days === 1 ? '1 day' : `${days} days`;
}

// a key for the local calendar day, e.g. "2026-12-15"
export function dayKey(iso) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// "Today", "Tomorrow", "Yesterday", or "Wed, 16 Dec"
export function dayHeading(iso, now) {
  const dayDiff = Math.round((new Date(dayKey(iso)) - new Date(dayKey(now.toISOString()))) / 86_400_000);
  if (dayDiff === 0) return 'Today';
  if (dayDiff === 1) return 'Tomorrow';
  if (dayDiff === -1) return 'Yesterday';
  return new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

// splits sessions that are already sorted into [{ key, heading, sessions }] by calendar day
export function groupByDay(sessions, now) {
  const groups = [];
  for (const session of sessions) {
    const key = dayKey(session.startsAt);
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      group = { key, heading: dayHeading(session.startsAt, now), sessions: [] };
      groups.push(group);
    }
    group.sessions.push(session);
  }
  return groups;
}
