// Exam dates for the countdown card on the student dashboard.
//
// A student's exam is worked out from two things on their profile:
//   - the LEVEL, from the grade chosen at registration: grade 10 or 11 is O/L, grade 12 or 13 is A/L
//   - the YEAR, from the exam year chosen at registration (2027, 2028 ...)
// and the date is looked up below.
//
// EDIT THIS FILE WHEN DATES ARE ANNOUNCED OR CHANGED.
// The 2027 dates (A/L 3 Aug, O/L 7 Dec) are the confirmed ones. The 2028 dates are PLACEHOLDERS until the official
// dates are announced: replace them then. For a new year, add one line under each level. An exam year with no line here
// shows "Date to be announced".
export const EXAMS = {
  AL: {
    short: 'A/L',
    name: 'Advanced Level',
    dates: {
      2027: '2027-08-03',
      2028: '2028-08-07', // placeholder, not official
    },
  },
  OL: {
    short: 'O/L',
    name: 'Ordinary Level',
    dates: {
      2027: '2027-12-07',
      2028: '2028-12-04', // placeholder, not official
    },
  },
};

// The grade number (10 to 13) from the grade on a student profile: "12", "Grade 12", "12th"... or null.
export function gradeFrom(value) {
  if (value === null || value === undefined) return null;
  const m = String(value).match(/(?:^|\D)(1[0-3])(?:\D|$)/);
  return m ? Number(m[1]) : null;
}

function yearFrom(value) {
  const y = Number(value);
  return Number.isInteger(y) && y >= 2000 && y <= 2100 ? y : null;
}

// What the countdown needs from the profile that getStudentById returns.
export function examProfileFromStudent(student) {
  if (!student) return { grade: null, examYear: null };
  return { grade: gradeFrom(student.grade), examYear: yearFrom(student.exam_year ?? student.examYear) };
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

// What the card shows: { status, short, name, date, days }
//   status 'unknown'  no usable grade (10 to 13), so the level is not known
//   status 'none'     the level and year are known but EXAMS has no date for that year yet
//   status 'past'     the exam of the student's exam year has already been held
//   status 'upcoming' days is 0 or more (0 on the exam day itself)
// When the profile has no exam year (a student registered before it was asked), the exam is guessed from the grade: grade
// 13 / 11 sit the next exam of their level, grade 12 / 10 the one after it.
export function examFor({ grade, examYear }, now) {
  const g = gradeFrom(grade);
  if (!g) return { status: 'unknown' };
  const exam = g >= 12 ? EXAMS.AL : EXAMS.OL;
  const info = { short: exam.short, name: exam.name };

  let date = null;
  const year = yearFrom(examYear);
  if (year) {
    date = exam.dates[year] ?? null;
  } else {
    const upcoming = Object.values(exam.dates)
      .filter((d) => daysUntil(d, now) >= 0)
      .sort();
    date = upcoming[g === 13 || g === 11 ? 0 : 1] ?? null;
  }
  if (year && ((date && daysUntil(date, now) < 0) || (!date && year < now.getFullYear()))) return { status: 'past', ...info, year };
  if (!date || daysUntil(date, now) < 0) return { status: 'none', ...info, year };
  return { status: 'upcoming', ...info, date, days: daysUntil(date, now) };
}

export function formatExamDate(iso) {
  return parseDay(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
