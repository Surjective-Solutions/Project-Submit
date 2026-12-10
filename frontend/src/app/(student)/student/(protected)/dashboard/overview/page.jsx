import StudentDashboard from '@/components/student/dashboard/StudentDashboard';

export const metadata = { title: 'Dashboard — Syzygy Online' };

// URL: /student/dashboard/overview  (the "Dashboard" item in the student sidebar)
export default function Page() {
  return <StudentDashboard />;
}
