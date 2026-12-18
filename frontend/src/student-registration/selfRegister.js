// The public student sign-up, wired to the backend (no login needed):
//   POST /api/auth/student-register       multipart: the registration fields, the password and an optional `photo`
//                                         -> { isSuccess, message, field, studentId, codeSent, resendInSeconds }
//   POST /api/auth/student-verify-email   { email, code }  -> { isSuccess, message }
//   POST /api/auth/student-resend-code    { email }        -> { isSuccess, message, resendInSeconds }
//
// `field` names the form field a refusal is about. Every function returns a Promise and throws an Error whose message
// is safe to show on screen when the server can't be reached or breaks.

import { API_BASE } from '@/lib/api-client';

const OFFLINE = 'Could not reach the server. Check your connection and try again.';
const BROKEN = 'Something went wrong on our side. Please try again in a moment.';

async function send(path, init) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, init);
  } catch {
    throw new Error(OFFLINE);
  }
  if (!response.ok) throw new Error(BROKEN);
  try {
    return await response.json();
  } catch {
    throw new Error(BROKEN);
  }
}

function sendJson(path, body) {
  return send(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

// `fields` is buildPayload() plus password, confirmPassword, marketingConsent and termsAccepted.
export function registerStudentSelf(fields, photo) {
  const body = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined && value !== null) body.append(key, String(value));
  });
  if (photo) body.append('photo', photo);
  return send('/api/auth/student-register', { method: 'POST', body });
}

export function verifyStudentEmail(email, code) {
  return sendJson('/api/auth/student-verify-email', { email, code });
}

export function resendStudentEmailCode(email) {
  return sendJson('/api/auth/student-resend-code', { email });
}
