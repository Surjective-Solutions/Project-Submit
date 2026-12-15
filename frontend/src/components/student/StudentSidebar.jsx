'use client';

import Link from 'next/link';
import { useSearchParams, usePathname } from 'next/navigation';
import { LayoutDashboard, BookOpen, User, GraduationCap, BarChart2, CalendarDays, HelpCircle, LogOut, Library, Radio } from 'lucide-react';
import { useState, useEffect } from 'react';
import { getTokenPayload } from '@/lib/auth';
import { getStudentById, logoutSession } from '@/lib/api-client';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';

// Same look as the teacher sidebar: navy gradient, logo header, one accent colour per item.
// The Dashboard overview has its own route; every other item is a ?section= of /student/dashboard.
const NAV_ITEMS = [
  {
    label: 'Dashboard',
    section: 'overview',
    href: '/student/dashboard/overview',
    icon: LayoutDashboard,
    accent: '#F9A8D4',
    activeBg: 'rgba(249,168,212,0.14)',
  },
  {
    label: 'My Classes',
    section: 'classes',
    icon: BookOpen,
    accent: '#B8FF8F',
    activeBg: 'rgba(184,255,143,0.13)',
  },
  {
    label: 'Live Classes',
    section: 'live-classes',
    href: '/student/live-classes',
    icon: Radio,
    accent: '#F87171',
    activeBg: 'rgba(248,113,113,0.14)',
  },
  {
    label: 'Teachers',
    section: 'teachers',
    icon: GraduationCap,
    accent: '#9CEEF9',
    activeBg: 'rgba(156,238,249,0.14)',
  },
  {
    label: 'Study Packs',
    section: 'study-packs',
    href: '/student/study-packs',
    icon: Library,
    accent: '#FDBA74',
    activeBg: 'rgba(253,186,116,0.14)',
  },
  {
    label: 'Statistics',
    section: 'statistics',
    icon: BarChart2,
    accent: '#E9D848',
    activeBg: 'rgba(233,216,72,0.13)',
  },
  {
    label: 'Calendar',
    section: 'calendar',
    icon: CalendarDays,
    accent: '#C4B5FD',
    activeBg: 'rgba(196,181,253,0.14)',
  },
  {
    label: 'Account',
    section: 'account',
    icon: User,
    accent: '#34A0C5',
    activeBg: 'rgba(52,160,197,0.15)',
  },
  {
    label: 'Help',
    section: 'help',
    icon: HelpCircle,
    accent: '#94A3B8',
    activeBg: 'rgba(148,163,184,0.13)',
  },
];

// Sidebar colour tokens used by the teacher shell (globals.css → [data-teacher-shell]); set here so the
// student sidebar gets the same hover / pressed colours without touching globals.css or the layout.
const SHELL_TOKENS = {
  '--sidebar-foreground': 'rgba(255, 255, 255, 0.82)',
  '--color-sidebar-foreground': 'rgba(255, 255, 255, 0.82)',
  '--sidebar-primary': '#ffffff',
  '--sidebar-accent': 'rgba(255, 255, 255, 0.10)',
  '--color-sidebar-accent': 'rgba(255, 255, 255, 0.10)',
  '--sidebar-accent-foreground': '#ffffff',
  '--color-sidebar-accent-foreground': '#ffffff',
  '--sidebar-border': 'rgba(255, 255, 255, 0.08)',
  '--color-sidebar-border': 'rgba(255, 255, 255, 0.08)',
  '--sidebar-ring': 'rgba(255, 255, 255, 0.25)',
  '--color-sidebar-ring': 'rgba(255, 255, 255, 0.25)',
};

export default function StudentSidebar() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';

  const activeSection = pathname.includes('/student/study-packs')
    ? 'study-packs'
    :pathname.includes('/student/live-classes') 
      ? 'live-classes'
      : pathname.includes('/dashboard/overview')
        ? 'overview'
        : pathname.includes('/dashboard/classes/')
          ? 'classes'
          : pathname.includes('/dashboard/teachers/')
            ? 'teachers'
            : searchParams.get('section') ?? 'classes';

  const [student, setStudent] = useState(null);

  useEffect(() => {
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

  const initials = `${student?.first_name?.[0] ?? ''}${student?.last_name?.[0] ?? ''}`.toUpperCase() || '?';
  const fullName = student ? `${student.first_name ?? ''} ${student.last_name ?? ''}`.trim() : '';

  return (
    <Sidebar
      collapsible="icon"
      innerStyle={{
        background: 'linear-gradient(180deg, #1C2554 0%, #172C4E 55%, #0F3447 100%)',
        ...SHELL_TOKENS,
      }}
    >
      {/* ── Brand ───────────────────────────────────────────────────── */}
      <SidebarHeader className={collapsed ? 'px-0 py-4' : 'relative px-4 pt-5 pb-2'}>
        {/* collapse / expand toggle: top-right corner when open, under the logo icon when collapsed */}
        {!collapsed && (
          <SidebarTrigger
            className="absolute right-2 top-2 h-7 w-7 text-white/50 hover:bg-white/10 hover:text-white"
            aria-label="Collapse sidebar"
          />
        )}
        <div className={collapsed ? 'flex flex-col items-center gap-3' : 'flex justify-center'}>
          {collapsed ? (
            <>
              <img src="/images/teacher-sidebar-logo-icon.png" alt="Syzygy" className="h-8 w-8 object-contain" />
              <SidebarTrigger
                className="h-7 w-7 text-white/50 hover:bg-white/10 hover:text-white"
                aria-label="Expand sidebar"
              />
            </>
          ) : (
            <img src="/images/teacher-sidebar-logo.png" alt="Syzygy" className="w-full h-auto max-w-[130px]" />
          )}
        </div>

        {!collapsed && (
          <p
            className="mt-1 text-center text-sm font-semibold tracking-wide"
            style={{ color: 'rgba(255,255,255,0.6)' }}
          >
            Student Portal
          </p>
        )}

        {!collapsed && (
          <div
            className="mt-4 h-px rounded-full"
            style={{
              background:
                'linear-gradient(90deg, rgba(184,255,143,0.4) 0%, rgba(52,160,197,0.4) 50%, rgba(255,255,255,0.05) 100%)',
            }}
          />
        )}
      </SidebarHeader>

      {/* ── Navigation ──────────────────────────────────────────────── */}
      <SidebarContent className="px-2 pt-0">
        <SidebarGroup className="pt-1">
          {!collapsed && (
            <SidebarGroupLabel
              className="h-6 text-[10px] font-semibold uppercase tracking-widest px-2 mb-1"
              style={{ color: 'rgba(255,255,255,0.28)' }}
            >
              Main Menu
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {NAV_ITEMS.map(({ label, section, href: itemHref, icon: Icon, accent, activeBg }) => {
                const href = itemHref ?? `/student/dashboard?section=${section}`;
                const isActive = activeSection === section;
                return (
                  <SidebarMenuItem key={section}>
                    <SidebarMenuButton
                      render={<Link href={href} />}
                      isActive={isActive}
                      tooltip={label}
                      className={
                        collapsed
                          ? 'rounded-xl justify-center'
                          : 'h-10 rounded-xl transition-all duration-150'
                      }
                      style={
                        isActive
                          ? { background: activeBg, border: `1px solid ${accent}22` }
                          : { border: '1px solid transparent' }
                      }
                    >
                      {collapsed ? (
                        <Icon style={{ color: isActive ? accent : 'rgba(255,255,255,0.55)' }} />
                      ) : (
                        <>
                          <div
                            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors"
                            style={{ background: isActive ? `${accent}22` : 'rgba(255,255,255,0.07)' }}
                          >
                            <Icon
                              className="h-[15px] w-[15px]"
                              style={{ color: isActive ? accent : 'rgba(255,255,255,0.45)' }}
                            />
                          </div>
                          <span
                            className="text-[13px] font-medium flex-1 leading-none"
                            style={{ color: isActive ? '#ffffff' : 'rgba(255,255,255,0.62)' }}
                          >
                            {label}
                          </span>
                          {isActive && (
                            <div
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ background: accent }}
                            />
                          )}
                        </>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* ── Footer ──────────────────────────────────────────────────── */}
      <SidebarFooter className="px-3 pb-4 pt-2">
        {!collapsed && (
          <div
            className="mb-3 h-px rounded-full"
            style={{
              background:
                'linear-gradient(90deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.12) 50%, rgba(255,255,255,0.04) 100%)',
            }}
          />
        )}

        {collapsed ? (
          <div className="flex justify-center mb-2 py-1">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0"
              style={{ background: 'linear-gradient(135deg, #3940A0 0%, #B8FF8F 100%)', color: '#0e1a2a' }}
              aria-hidden="true"
            >
              {initials}
            </div>
          </div>
        ) : (
          <div
            className="flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl mb-1"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0"
              style={{ background: 'linear-gradient(135deg, #3940A0 0%, #B8FF8F 100%)', color: '#0e1a2a' }}
              aria-hidden="true"
            >
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate leading-none mb-1">{fullName}</p>
              <span
                className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold leading-tight"
                style={{
                  background: 'rgba(57,64,160,0.3)',
                  color: '#a5b4fc',
                  border: '1px solid rgba(57,64,160,0.4)',
                }}
              >
                Student
              </span>
            </div>
          </div>
        )}

        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Logout"
              className="h-8 rounded-lg text-[13px] mt-0.5 transition-colors"
              style={{ color: 'rgba(255,255,255,0.38)' }}
              onClick={async () => {
                await logoutSession('student');
                window.location.href = '/login';
              }}
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              {!collapsed && <span>Logout</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
