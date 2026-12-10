// Sample data for the student dashboard. Everything here is placeholder content that matches the design spec;
// swap each export for a real API call when the student endpoints are ready.

// Where the "View all" links and buttons go. Only these sections exist in the student area so far;
// point them at the real pages (payments, announcements, tutes …) when those are built.
const section = (name) => `/student/dashboard?section=${name}`;
export const links = {
  classes: section('classes'),
  calendar: section('calendar'),
  statistics: section('statistics'),
};

// firstName / date / greeting are filled in by the page (real student + today's date); the counts below are sample data.
export const student = {
  liveToday: 1,
  papersDueThisWeek: 2,
};

export const nextClass = {
  title: 'Combined Mathematics — Theory',
  detail: 'Lesson 14 · Integration by parts, with Mr. K. Perera',
  timeLabel: 'Today, 6:30 – 9:00 PM',
  startsIn: 'Starts in 1 h 33 min',
  // The class picture the admin uploaded when creating the class: a full URL (or null when the class has none).
  // With a picture the card uses it as its background; with null it keeps the blue "space" background.
  imageUrl: null,
  joinHref: links.classes,
};

export const stats = [
  { id: 'attendance', label: 'Attendance', value: '92%', note: '23 of 25 classes this term' },
  { id: 'papers', label: 'Papers done', value: '18', valueSuffix: '/24', note: '2 due this week' },
  { id: 'fees', label: 'December fees', value: 'Paid', note: 'January due by 5 Jan', paid: true },
];

// subject keys: maths | physics | chemistry
export const subjects = {
  maths: { label: 'Combined Maths' },
  physics: { label: 'Physics' },
  chemistry: { label: 'Chemistry' },
};

// Days that have a class (shown as a dot on the calendar). Sample data: use the real class dates when they come from the API.
export const classDates = ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'];

export const upcoming = [
  {
    id: 'u1',
    day: 'THU',
    date: '10',
    today: true,
    subject: 'maths',
    title: 'Combined Maths — Theory',
    kind: 'Live',
    time: '6:30 – 9:00 PM',
    teacher: 'Mr. K. Perera',
    action: { type: 'join', label: 'Join at 6:15', href: links.classes },
  },
  {
    id: 'u2',
    day: 'FRI',
    date: '11',
    subject: 'physics',
    title: 'Physics — Electromagnetism',
    kind: 'Live',
    time: '4:00 – 6:00 PM',
    teacher: 'Mrs. S. Fernando',
    action: { type: 'remind' },
  },
  {
    id: 'u3',
    day: 'SAT',
    date: '12',
    subject: 'chemistry',
    title: 'Chemistry — Organic Reactions',
    kind: 'Live',
    time: '8:00 – 10:30 AM',
    teacher: 'Mr. R. Silva',
    action: { type: 'remind' },
  },
  {
    id: 'u4',
    day: 'SUN',
    date: '13',
    subject: 'maths',
    title: 'Combined Maths — Past-paper discussion',
    kind: 'Recording',
    time: 'Available from 8:00 AM',
    teacher: 'Mr. K. Perera',
    action: { type: 'remind' },
  },
];

export const recentMarks = [
  { id: 'm1', paper: 'Unit Test 6 — Integration', subject: 'maths', date: '5 Dec', marks: 82, grade: 'A', rank: 14 },
  { id: 'm2', paper: 'Weekly Paper 9 — Electricity', subject: 'physics', date: '3 Dec', marks: 71, grade: 'B', rank: 41 },
  { id: 'm3', paper: 'Paper 5 — Organic Chemistry', subject: 'chemistry', date: '1 Dec', marks: 58, grade: 'C', rank: 96 },
  { id: 'm4', paper: 'Weekly Paper 13 — Differentiation', subject: 'maths', date: '28 Nov', marks: 76, grade: 'A', rank: 17 },
  { id: 'm5', paper: 'Term Test — Mechanics', subject: 'physics', date: '24 Nov', marks: 68, grade: 'B', rank: 52 },
];
export const totalStudents = 326;

export const tutes = [
  { id: 't1', title: 'Integration by parts: worked examples', subject: 'maths', size: '2.4 MB', added: 'Added 9 Dec' },
  { id: 't2', title: 'Electromagnetism: short notes', subject: 'physics', size: '1.8 MB', added: 'Added 8 Dec' },
  { id: 't3', title: '2024 A/L Chemistry paper with marking scheme', subject: 'chemistry', size: '5.2 MB', added: 'Added 6 Dec' },
  { id: 't4', title: '2023 A/L Combined Maths Paper II', subject: 'maths', size: '3.1 MB', added: 'Added 4 Dec' },
];

export const announcements = [
  {
    id: 'a1',
    date: '9 Dec',
    isNew: true,
    title: 'Revision seminar this Saturday',
    text: 'A full-day Combined Maths revision seminar runs from 8:00 AM to 4:00 PM. Bring your Unit Test 6 paper.',
  },
  {
    id: 'a2',
    date: '8 Dec',
    isNew: true,
    title: 'January class fees',
    text: 'January fees open on 1 Jan and are due by 5 Jan. Pay online from the Payments page.',
  },
  {
    id: 'a3',
    date: '6 Dec',
    isNew: true,
    title: 'Physics paper marks released',
    text: 'Weekly Paper 9 marks and ranks are now on your Marks & rankings page.',
  },
];
