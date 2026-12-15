// Study Packs API for the student account. The student page talks to the backend only through this file.
//
// SAMPLE_MODE = true  -> sample packs kept in memory, so the page can be seen and tried before the backend is ready.
//                        Paying online marks a pack as owned and a bank transfer marks it as waiting for approval, but
//                        only until the page is refreshed.
// SAMPLE_MODE = false -> the endpoints below. They are written to the backend spec and have not been run against a
//                        real server yet, because those endpoints do not exist at the moment.
//
//   GET  /api/student/study-packs                    published packs, each with `owned`, `expiresAt` and `paymentStatus`
//                                                    ('pending' while a bank transfer waits for approval) for this student
//   POST /api/student/study-packs/{id}/pay-online    starts an online payment; answers { paymentUrl } to send the student to
//   POST /api/student/study-packs/{id}/bank-transfer multipart: `slip` (photo or PDF) and `reference`; answers the pack again
//                                                    with paymentStatus 'pending'. An admin approves it, then the pack is owned.
//
// The student response must NOT contain the revenue split (`shares`), `sold` or any draft. It carries `teacherName`, so
// the page does not need the tutor list. Every function returns a Promise and throws an Error whose message is safe to
// show on screen.

import { API_BASE, protectedRequestPath } from '@/lib/api-client';

const SAMPLE_MODE = true;

// A pack as the student pages use it, from what the server sends.
function toPack(row) {
  const items = (row.items ?? []).map((item, index) => ({
    recordingCode: item.recordingCode,
    title: item.title,
    order: item.order ?? index + 1,
    recording: item.recording,
  }));
  return {
    id: String(row.id),
    name: row.name,
    description: row.description ?? '',
    teacherName: row.teacherName ?? '',
    grade: row.grade ?? '',
    subject: row.subject ?? '',
    price: row.price ?? 0,
    validity: row.validity,
    customDays: row.customDays ?? undefined,
    // the server sends the cover as a path on itself
    coverUrl: row.coverUrl ? `${API_BASE}${row.coverUrl}` : null,
    sessions: row.sessions ?? items.length,
    totalDuration: row.totalDuration ?? 0,
    owned: Boolean(row.owned),
    paymentPending: row.paymentStatus === 'pending',
    expiresAt: row.expiresAt ?? null,
    items,
  };
}

// ── Sample data ─────────────────────────────────────────────────────────

const DAY = 86_400_000;
const daysFromNow = (n) => new Date(Date.now() + n * DAY).toISOString();
const dateOnly = (n) => daysFromNow(n).slice(0, 10);

// lessons: [title, minutes, class held N days ago]
function sample(id, prefix, fields, lessons) {
  const items = lessons.map(([title, durationMins, ago], index) => ({
    recordingCode: `${prefix}-${String(index + 1).padStart(3, '0')}`,
    title,
    order: index + 1,
    recording: { code: `${prefix}-${String(index + 1).padStart(3, '0')}`, title, durationMins, classDate: dateOnly(-ago) },
  }));
  return {
    id,
    ...fields,
    sessions: items.length,
    totalDuration: items.reduce((sum, item) => sum + item.recording.durationMins, 0),
    items,
  };
}

let samplePacks = null;

function seedSamples() {
  return [
    sample('sp-1', 'PH', {
      name: 'Mechanics — Motion & Forces',
      description: 'Every mechanics session from the term, from kinematics to Newton’s laws, with worked past-paper questions.',
      teacherName: 'Mr. Ruwan Perera', grade: 'Grade 13 · A/L 2026', subject: 'Physics', price: 4500, validity: '6m',
      owned: true, expiresAt: daysFromNow(150),
    }, [
      ['Kinematics in one dimension', 95, 60], ['Projectile motion', 100, 53], ['Newton’s laws of motion', 105, 46],
      ['Friction and inclined planes', 90, 39], ['Circular motion', 95, 32], ['Past-paper session', 95, 25],
    ]),
    sample('sp-2', 'PE', {
      name: 'Electricity & Magnetism',
      description: 'Electric fields, circuits and magnetic effects, recorded live with full derivations and exam-style practice.',
      teacherName: 'Mr. Ruwan Perera', grade: 'Grade 13 · A/L 2026', subject: 'Physics', price: 5500, validity: 'exam',
    }, [
      ['Electric fields', 90, 80], ['Potential and capacitance', 95, 73], ['DC circuits', 100, 66], ['Kirchhoff’s laws', 95, 59],
      ['Magnetic fields', 95, 52], ['Electromagnetic induction', 100, 45], ['AC basics', 95, 38], ['Past-paper session', 95, 31],
    ]),
    sample('sp-3', 'CM', {
      name: 'Differentiation — Complete Unit',
      description: 'First principles to applications: limits, rules, curve sketching and optimisation, step by step.',
      teacherName: 'Mr. C. Wickramasinghe', grade: 'Grade 12 · A/L 2027', subject: 'Combined Maths', price: 3800, validity: '3m',
    }, [
      ['Limits and continuity', 85, 40], ['Differentiation from first principles', 90, 33], ['Rules of differentiation', 90, 26],
      ['Curve sketching', 90, 19], ['Optimisation and rates of change', 85, 12],
    ]),
    sample('sp-4', 'CH', {
      name: 'Organic Chemistry Part I',
      description: 'Nomenclature, isomerism and reaction mechanisms for the first half of the organic syllabus.',
      teacherName: 'Mrs. D. Jayasinghe', grade: 'Grade 13 · A/L 2026', subject: 'Chemistry', price: 4200, validity: '6m',
    }, [
      ['Nomenclature', 80, 70], ['Isomerism', 80, 63], ['Alkanes and alkenes', 80, 56], ['Alcohols', 80, 49],
      ['Carbonyl compounds', 80, 42], ['Reaction mechanisms', 80, 35], ['Past-paper session', 80, 28],
    ]),
    sample('sp-5', 'MA', {
      name: 'Algebra Revision',
      description: 'Equations, inequalities and factorising, covered quickly for students catching up before the term test.',
      teacherName: 'Ms. P. Sivakumar', grade: 'Grade 11 · O/L 2026', subject: 'Mathematics (O/L)', price: 2500, validity: '1m',
      owned: true, expiresAt: daysFromNow(-5),
    }, [['Equations', 75, 50], ['Inequalities', 75, 43], ['Factorising', 75, 36], ['Mixed revision', 75, 29]]),
    sample('sp-6', 'BI', {
      name: 'Cell Biology & Genetics',
      description: 'Cell structure, division and inheritance with labelled diagrams and past-paper walkthroughs.',
      teacherName: 'Mrs. N. Fernando', grade: 'Grade 13 · A/L 2026', subject: 'Biology', price: 4000, validity: '6m',
    }, [
      ['Cell structure', 90, 45], ['Cell division', 85, 38], ['Mendelian genetics', 90, 31], ['Gene expression', 80, 24], ['Past-paper session', 70, 17],
    ]),
  ];
}

function expiryFor(pack) {
  const months = { '1m': 1, '3m': 3, '6m': 6 }[pack.validity];
  const date = new Date();
  if (months) date.setMonth(date.getMonth() + months);
  else if (pack.validity === 'custom') date.setDate(date.getDate() + (pack.customDays || 0));
  else date.setMonth(date.getMonth() + 8); // "until exam day": the real date comes from the server
  return date.toISOString();
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ── The API the page uses ───────────────────────────────────────────────

export async function getPacks() {
  if (SAMPLE_MODE) {
    await wait(250);
    samplePacks ??= seedSamples();
    return samplePacks.map(toPack);
  }
  const rows = await protectedRequestPath('/api/student/study-packs', { method: 'GET' });
  return (Array.isArray(rows) ? rows : []).map(toPack);
}

// Card payment. `card` is { number, name, expiry, cvv } from the card dialog. In sample mode the payment "succeeds" at
// once and the pack is bought; a card number ending in 0002 is declined, so the error message can be seen.
// Against the real server the card numbers must NOT be sent to your own backend: they go straight to the payment
// provider (its hosted page or secure card fields) and the server only hears the result. This live branch therefore
// ignores `card` and sends the student to the provider's payment page instead.
export async function payOnline(id, card) {
  if (SAMPLE_MODE) {
    await wait(900);
    samplePacks ??= seedSamples();
    const pack = samplePacks.find((p) => p.id === String(id));
    if (!pack) throw new Error('This study pack is no longer available.');
    if (String(card?.number).endsWith('0002')) throw new Error('Your card was declined. Please try another card.');
    pack.owned = true;
    pack.paymentStatus = null;
    pack.expiresAt = expiryFor(pack);
    return toPack(pack);
  }
  const row = await protectedRequestPath(`/api/student/study-packs/${encodeURIComponent(id)}/pay-online`, { method: 'POST' });
  if (!row?.paymentUrl) throw new Error('Could not start the online payment. Please try again.');
  window.location.assign(row.paymentUrl);
  return new Promise(() => {}); // the page is being left
}

// Bank transfer: the student has paid and sends the slip. The pack stays locked until an admin approves it.
// Resolves to the pack with `paymentPending` set.
export async function submitBankTransfer(id, { slip, reference }) {
  if (SAMPLE_MODE) {
    await wait(800);
    samplePacks ??= seedSamples();
    const pack = samplePacks.find((p) => p.id === String(id));
    if (!pack) throw new Error('This study pack is no longer available.');
    pack.paymentStatus = 'pending';
    return toPack(pack);
  }
  const body = new FormData();
  body.append('slip', slip);
  body.append('reference', reference);
  const row = await protectedRequestPath(`/api/student/study-packs/${encodeURIComponent(id)}/bank-transfer`, { method: 'POST', body });
  if (!row?.id) throw new Error('Could not send your payment slip. Please try again.');
  return toPack(row);
}
