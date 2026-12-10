// In-memory stand-in for the Instructors API. Used only when NEXT_PUBLIC_INSTRUCTORS_MOCK=true (see api.js).
// Nothing is saved anywhere: a page refresh puts the sample data back.

import { DIRECTORY, SEED_CLASSES, SEED_INSTRUCTORS } from './mockData';
import { normaliseInstructorId } from './utils';

const LOOKUP_MS = 900;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const clone = (value) => JSON.parse(JSON.stringify(value));

let instructors = clone(SEED_INSTRUCTORS);

export async function getInstructors() {
  await wait(250);
  return clone(instructors);
}

export async function getClasses() {
  await wait(150);
  return clone(SEED_CLASSES);
}

// The "Find" step: who is behind this ID? `alreadyAdded` tells the page to show the "already one of your instructors" message.
export async function lookupInstructor(rawId) {
  const { id, error } = normaliseInstructorId(rawId);
  if (error) throw new Error(error);
  await wait(LOOKUP_MS);
  const added = instructors.find((i) => i.id === id);
  if (added) return { id, name: added.name, email: added.email, since: '', alreadyAdded: true };
  const found = DIRECTORY.find((i) => i.id === id);
  if (!found) {
    throw Object.assign(
      new Error(`No instructor found with ID ${id}. Ask them to check the ID on their profile page.`),
      { code: 'NOT_FOUND' }
    );
  }
  return { ...clone(found), alreadyAdded: false };
}

export async function addInstructor(rawId) {
  const { id, error } = normaliseInstructorId(rawId);
  if (error) throw new Error(error);
  await wait(500);
  if (instructors.some((i) => i.id === id)) throw new Error(`${id} is already one of your instructors.`);
  const found = DIRECTORY.find((i) => i.id === id);
  if (!found) throw new Error(`No instructor found with ID ${id}.`);
  const today = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const instructor = {
    id,
    name: found.name,
    email: found.email,
    addedAt: `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`,
    lastActive: 'Not yet',
  };
  instructors = [instructor, ...instructors];
  return clone(instructor);
}

export async function removeInstructor(id) {
  await wait(400);
  if (!instructors.some((i) => i.id === id)) throw new Error('That instructor is no longer on your list.');
  instructors = instructors.filter((i) => i.id !== id);
}
