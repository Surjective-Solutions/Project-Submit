// Live classes API for the student account. The student page talks to the backend only through this file.
//
// SAMPLE_MODE = true  -> sample sessions built around the current time, so every state can be seen (live now, starting
//                        soon, cancelled, past, and ones too far ahead to be listed yet).
// SAMPLE_MODE = false -> the endpoint below. It is written to the planned backend spec and has not been run against a
//                        real server, because that endpoint does not exist at the moment.
//
//   GET /api/student/live-sessions   the live sessions of the classes this student has registered for (the page
//                                    decides which are shown: the Live tab lists only those that are on now or start
//                                    within 30 minutes, the Past tab the ones that are over). Each one:
//                                    { id, title, classId, className, classImageUrl, subject, teacherName, startsAt, endsAt, cancelled, joinUrl }
//                                    `classImageUrl` is the optional image the admin or teacher uploaded when creating the
//                                    class (a server path such as /uploads/..., or a full URL); null when there is none.
//                                    `startsAt` / `endsAt` are ISO date-times; `joinUrl` is where Join leads (null when the
//                                    room is not open yet).
//
// Every function returns a Promise and throws an Error whose message is safe to show on screen.

import { API_BASE, protectedRequestPath } from '@/lib/api-client';

const SAMPLE_MODE = true;

// A server path needs the API address in front; a full URL is used as it is.
function imageSrc(url) {
  if (!url) return null;
  return /^(https?:|data:|blob:)/i.test(url) ? url : `${API_BASE}${url}`;
}

// A session as the page uses it, from what the server sends.
function toSession(row) {
  return {
    id: String(row.id),
    title: row.title ?? '',
    classId: String(row.classId ?? ''),
    className: row.className ?? '',
    classImageUrl: imageSrc(row.classImageUrl),
    subject: row.subject ?? '',
    teacherName: row.teacherName ?? '',
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    cancelled: Boolean(row.cancelled),
    joinUrl: row.joinUrl ?? null,
  };
}

// ── Sample data ─────────────────────────────────────────────────────────

const MIN = 60_000;
// a light picture standing in for an uploaded class image (only the Physics sample class has one)
const PHYSICS_IMAGE =
  "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20800%20300'%20preserveAspectRatio='xMidYMid%20slice'%3E%3Cdefs%3E%3ClinearGradient%20id='g'%20x1='0'%20y1='0'%20x2='1'%20y2='1'%3E%3Cstop%20offset='0'%20stop-color='%23f6e7b4'/%3E%3Cstop%20offset='1'%20stop-color='%238fd3f4'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width='800'%20height='300'%20fill='url%28%23g%29'/%3E%3Ccircle%20cx='620'%20cy='90'%20r='120'%20fill='%23ffffff'%20fill-opacity='.7'/%3E%3Ccircle%20cx='700'%20cy='230'%20r='80'%20fill='%23fff7d6'/%3E%3Cpath%20d='M0%20240%20Q200%20160%20400%20230%20T800%20200%20V300%20H0Z'%20fill='%23ffffff'%20fill-opacity='.85'/%3E%3C/svg%3E";
const CLASSES = {
  phy: { classId: 'c-phy', className: 'A/L Physics 2026', classImageUrl: PHYSICS_IMAGE, subject: 'Physics', teacherName: 'Mr. Ruwan Perera' },
  cm: { classId: 'c-cm', className: 'A/L Combined Maths 2027', subject: 'Combined Maths', teacherName: 'Mr. C. Wickramasinghe' },
  chem: { classId: 'c-chem', className: 'A/L Chemistry 2026', subject: 'Chemistry', teacherName: 'Mrs. D. Jayasinghe' },
  maths: { classId: 'c-maths', className: 'O/L Mathematics 2026', subject: 'Mathematics (O/L)', teacherName: 'Ms. P. Sivakumar' },
  bio: { classId: 'c-bio', className: 'A/L Biology 2026', subject: 'Biology', teacherName: 'Mrs. N. Fernando' },
};

// offsets are minutes from now; a session lasts `length` minutes
function sample(id, cls, title, startOffset, length = 60, extra = {}) {
  const start = Date.now() + startOffset * MIN;
  return { id, title, ...CLASSES[cls], startsAt: new Date(start).toISOString(), endsAt: new Date(start + length * MIN).toISOString(), ...extra };
}

function seedSamples() {
  const day = 1440;
  return [
    sample('s1', 'phy', 'Mechanics — Revision Class', -25, 90, { joinUrl: null }),
    sample('s2', 'cm', 'Differentiation — Applications', 12, 75),
    sample('s3', 'chem', 'Organic Chemistry — Alkenes', 4 * 60, 90),
    sample('s4', 'maths', 'Algebra — Problem Solving', day + 90, 60),
    sample('s5', 'phy', 'Electricity — Circuits', 2 * day + 30, 90),
    sample('s6', 'bio', 'Cell Biology — Q&A Session', 20, 60, { cancelled: true }),
    sample('s7', 'cm', 'Integration — Introduction', 45, 90),
    sample('s8', 'chem', 'Organic Chemistry — Alcohols', 5 * day, 90),
    sample('s9', 'phy', 'Kinematics — Past Paper Discussion', -day + 30, 90),
    sample('s10', 'maths', 'Algebra — Equations', -2 * day + 60, 60),
    sample('s11', 'cm', 'Limits and Continuity', -3 * day, 75),
    sample('s12', 'bio', 'Cell Division', -5 * day + 120, 60),
    sample('s13', 'chem', 'Isomerism', -8 * day, 90),
  ];
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ── The API the page uses ───────────────────────────────────────────────

// Every live session of this student's registered classes, past and upcoming.
export async function getSessions() {
  if (SAMPLE_MODE) {
    await wait(250);
    return seedSamples().map(toSession);
  }
  const rows = await protectedRequestPath('/api/student/live-sessions', { method: 'GET' });
  return (Array.isArray(rows) ? rows : []).map(toSession);
}
