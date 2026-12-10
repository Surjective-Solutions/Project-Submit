// Instructors API for the teacher account. Talks to the backend through the signed-in teacher's token, so the
// teacher is never named in a request. Every function returns a Promise and throws an Error whose message is safe
// to show on screen.
//
//   GET    /api/tutor/instructors                    -> [{ instructorId, name, email, addedAt, lastActiveAt }]
//   GET    /api/tutor/instructors/classes            -> [{ id, name }]
//   GET    /api/tutor/instructors/lookup/{id}        -> { found, message, id, name, email (masked), since, alreadyAdded }
//   POST   /api/tutor/instructors { instructorId }   -> { isSuccess, message, instructor }
//   DELETE /api/tutor/instructors/{id}               -> { isSuccess, message }
//
// Instructor IDs look like INS0003. Set NEXT_PUBLIC_INSTRUCTORS_MOCK=true in .env.local to use the in-memory
// sample data instead (mockApi.js).

import { protectedRequestPath } from '@/lib/api-client';
import * as mock from './mockApi';
import { formatLastActive, normaliseInstructorId } from './utils';

const USE_MOCK = process.env.NEXT_PUBLIC_INSTRUCTORS_MOCK === 'true';
const BASE = '/api/tutor/instructors';

const toRow = (row) => ({
  id: row.instructorId,
  name: row.name,
  email: row.email ?? '',
  addedAt: row.addedAt,
  lastActive: formatLastActive(row.lastActiveAt),
});

// The shared api-client throws the raw response body on failure; turn that into something a person can read.
async function call(path, options) {
  try {
    return await protectedRequestPath(path, options);
  } catch (error) {
    const text = String(error?.message ?? '');
    if (/HTTP Error 40[13]|forbidden|unauthori[sz]ed/i.test(text)) {
      throw new Error('Your session has expired or this account can’t manage instructors. Sign in again.');
    }
    throw new Error('Couldn’t reach the server. Please try again.');
  }
}

async function realGetInstructors() {
  const rows = await call(BASE, { method: 'GET' });
  return (Array.isArray(rows) ? rows : []).map(toRow);
}

async function realGetClasses() {
  const classes = await call(`${BASE}/classes`, { method: 'GET' });
  return Array.isArray(classes) ? classes : [];
}

// The "Find" step: who is behind this ID? `alreadyAdded` makes the page show "already one of your instructors".
async function realLookup(rawId) {
  const { id, error } = normaliseInstructorId(rawId);
  if (error) throw new Error(error);
  const result = await call(`${BASE}/lookup/${encodeURIComponent(id)}`, { method: 'GET' });
  if (!result?.found) {
    throw Object.assign(new Error(result?.message || `No instructor found with ID ${id}.`), { code: 'NOT_FOUND' });
  }
  return {
    id: result.id,
    name: result.name,
    email: result.email ?? '',
    since: result.since ?? '',
    alreadyAdded: Boolean(result.alreadyAdded),
  };
}

async function realAdd(rawId) {
  const { id, error } = normaliseInstructorId(rawId);
  if (error) throw new Error(error);
  const result = await call(BASE, { method: 'POST', body: { instructorId: id } });
  if (!result?.isSuccess || !result.instructor) throw new Error(result?.message || 'Couldn’t add that instructor.');
  return toRow(result.instructor);
}

async function realRemove(id) {
  const result = await call(`${BASE}/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!result?.isSuccess) throw new Error(result?.message || 'Couldn’t remove that instructor.');
}

const real = {
  getInstructors: realGetInstructors,
  getClasses: realGetClasses,
  lookupInstructor: realLookup,
  addInstructor: realAdd,
  removeInstructor: realRemove,
};
const chosen = USE_MOCK ? mock : real;

export const getInstructors = (...args) => chosen.getInstructors(...args);
export const getClasses = (...args) => chosen.getClasses(...args);
export const lookupInstructor = (...args) => chosen.lookupInstructor(...args);
export const addInstructor = (...args) => chosen.addInstructor(...args);
export const removeInstructor = (...args) => chosen.removeInstructor(...args);
