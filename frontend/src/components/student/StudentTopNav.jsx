'use client';

import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { getTokenPayload } from '@/lib/auth';
import { getStudentById } from '@/lib/api-client';

// "Thursday, 10 December 2026"
function dateLabelFor(date) {
  const weekday = date.toLocaleDateString('en-GB', { weekday: 'long' });
  const rest = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return `${weekday}, ${rest}`;
}

export default function StudentTopNav() {
  const [student, setStudent] = useState(null);
  // today's date is only known in the browser, so it is filled in after mount
  const [today, setToday] = useState('');

  useEffect(() => {
    setToday(dateLabelFor(new Date()));
    loadStudent();
  }, []);

  async function loadStudent() {
    try {
      const payload = getTokenPayload();
      const userSeq = payload?.userSeq;
      if (!userSeq) return;
      const data = await getStudentById(userSeq);
      setStudent(data);
    } catch {
      console.error('Failed to load student');
    }
  }

  const initials = student?.first_name?.[0]?.toUpperCase() || '?';

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-white px-4">
      {/* On desktop the sidebar toggle lives inside the sidebar. On phones the sidebar is a slide-over panel,
          so this button is the only way to open it. */}
      <SidebarTrigger className="-ml-1 text-gray-400 hover:text-gray-700 md:hidden" />

      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="hidden shrink-0 items-center gap-1.5 sm:flex" aria-hidden="true">
          <span className="h-1.5 w-10 rounded-full" style={{ background: '#154093' }} />
          <span className="h-1.5 w-6 rounded-full" style={{ background: '#ED1E28' }} />
          <span className="h-1.5 w-4 rounded-full" style={{ background: '#24A5CC' }} />
          <span className="h-1.5 w-3 rounded-full" style={{ background: '#F7DF46' }} />
        </span>
        <p className="min-w-0 truncate text-sm font-medium text-slate-600">{today || ' '}</p>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Notifications"
          className="h-8 w-8 text-gray-400 hover:text-gray-700 hover:bg-gray-100 relative"
        >
          <Bell className="h-[17px] w-[17px]" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-rose-500" />
        </Button>

        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white cursor-pointer shrink-0"
          style={{ background: 'linear-gradient(135deg, #3940A0 0%, #5a62ff 100%)' }}
          aria-label="Student menu"
        >
          {initials}
        </div>
      </div>
    </header>
  );
}
