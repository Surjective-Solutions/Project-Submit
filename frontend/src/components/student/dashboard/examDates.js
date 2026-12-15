// Exam dates for the countdown card on the student dashboard.
//
// EDIT THIS FILE WHEN DATES CHANGE OR WHEN A NEW YEAR'S DATES ARE ANNOUNCED.
// A/L and O/L 2027 are the confirmed dates. The Scholarship date is still a PLACEHOLDER: replace it with the official one.
//
// Each level lists its exam dates as 'YYYY-MM-DD', oldest first. The card counts down to the first date that is today
// or later, so next year you only add the new date at the end; you do not have to remove the old one. When a level has
// no upcoming date, the card says the date has not been announced yet.
export const EXAMS = {
  AL: { short: 'A/L', name: 'Advanced Level', dates: ['2027-08-03'] },
  OL: { short: 'O/L', name: 'Ordinary Level', dates: ['2027-12-07'] },
  SCHOLARSHIP: { short: 'Scholarship', name: 'Grade 5 Scholarship', dates: ['2027-08-22'] }, // placeholder, not official
};

// Explicit exam level fields on the profile that getStudentById returns, if the backend ever sends one. The profile does not
// have one today, so the level comes from `grade` (see levelFromStudent).
export const LEVEL_FIELDS = ['exam_level', 'examLevel', 'exam_type', 'examType'];

// What the student chose at registration, in any of the usual spellings ("A/L", "AL", "Advanced Level", "O/L", "Grade 5
// Scholarship"...), turned into one of the keys above. Returns null when it is not recognised.
export function levelKey(value) {
  if (value === null || value === undefined) return null;
  const s = String(value).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!s) return null;
  if (s.includes('scholar') || s.includes('grade5') || s === '5') return 'SCHOLARSHIP';
  if (/^(gce)?(al|alevel|advanced|advancedlevel)\d*$/.test(s)) return 'AL';
  if (/^(gce)?(ol|olevel|ordinary|ordinarylevel)\d*$/.test(s)) return 'OL';
  return null;
}

// The exam level of a student profile, or null. The profile has no exam level field; the level follows from the grade
// chosen at registration: grade 10 or 11 is an O/L student, grade 12 or 13 an A/L student. (If a profile ever carries
// an explicit exam level field from LEVEL_FIELDS, that wins.)
export function levelFromStudent(student) {
  if (!student) return null;
  for (const field of LEVEL_FIELDS) {
    const v = student[field];
    if (v !== null && v !== undefined && String(v).trim() !== '' && levelKey(v)) return v;
  }
  return levelFromGrade(student.grade);
}

// "10", "Grade 11", "12th", "Grade 13" ... -> 'OL' | 'AL' | null
export function levelFromGrade(grade) {
  if (grade === null || grade === undefined) return null;
  const m = String(grade).match(/(?:^|\D)(1[0-3])(?:\D|$)/);
  if (!m) return null;
  return Number(m[1]) <= 11 ? 'OL' : 'AL';
}

function parseDay(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d); // local midnight
}

// Days from today (a calendar day, in the student's own time zone) to a date; 0 on the day itself.
export function daysUntil(iso, now) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((parseDay(iso) - today) / 86_400_000);
}

// What the card shows for a level: { status, key, short, name, date, days }
//   status 'unknown'  the level is missing or not one we know
//   status 'none'     a known level with no upcoming date in EXAMS
//   status 'upcoming' days is 0 or more
export function examFor(levelValue, now) {
  const key = levelKey(levelValue);
  if (!key) return { status: 'unknown' };
  const exam = EXAMS[key];
  const next = exam.dates.filter((d) => daysUntil(d, now) >= 0).sort()[0];
  if (!next) return { status: 'none', key, short: exam.short, name: exam.name };
  return { status: 'upcoming', key, short: exam.short, name: exam.name, date: next, days: daysUntil(next, now) };
}

export function formatExamDate(iso) {
  return parseDay(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
