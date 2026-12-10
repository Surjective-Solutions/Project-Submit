'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarCheck,
  Check,
  ClipboardCheck,
  Download,
  FileText,
  Wallet,
} from 'lucide-react';

import DashboardCalendar from './DashboardCalendar';
import { getTokenPayload } from '@/lib/auth';
import { getStudentById } from '@/lib/api-client';
import {
  announcements,
  classDates,
  links,
  nextClass,
  recentMarks,
  stats,
  student,
  subjects,
  totalStudents,
  tutes,
  upcoming,
} from './studentDashboardData';
import styles from './studentDashboard.module.css';

const STAT_ICONS = {
  attendance: { Icon: CalendarCheck, chip: 'chipCyan' },
  papers: { Icon: ClipboardCheck, chip: 'chipYellow' },
  fees: { Icon: Wallet, chip: 'chipGreen' },
};
const FILE_CHIPS = ['chipCyan', 'chipYellow', 'chipPink'];

function SubjectLabel({ subject }) {
  return (
    <span className={`${styles.subject} ${styles['subject_' + subject]}`}>
      <span className={styles.subjectDot} aria-hidden="true" />
      {subjects[subject].label}
    </span>
  );
}

function greetingFor(date) {
  const h = date.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

// Content only: it renders inside your existing student layout (sidebar etc.), so there is no sidebar here.
export default function StudentDashboard() {
  const [reminders, setReminders] = useState({});
  // the live-class card uses the class picture (uploaded by the admin) as its background; without one, or if it fails
  // to load, it keeps the blue "space" background
  const [photoFailed, setPhotoFailed] = useState(false);
  const hasPhoto = Boolean(nextClass.imageUrl) && !photoFailed;
  // today's date, greeting and the student's name are only known in the browser, so they are filled in after mount
  const [now, setNow] = useState(null);
  const [firstName, setFirstName] = useState('');

  useEffect(() => {
    setNow(new Date());
    let alive = true;
    (async () => {
      try {
        const payload = getTokenPayload();
        if (!payload?.userSeq) return;
        const data = await getStudentById(payload.userSeq);
        if (alive) setFirstName((data?.first_name ?? '').trim());
      } catch {
        /* keep the plain greeting */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  function toggleReminder(id) {
    setReminders((r) => ({ ...r, [id]: !r[id] }));
  }

  return (
    <div className={styles.root}>
      {/* Lexend + Plus Jakarta Sans, same as the login page */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Lexend:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
      />

      {/* ───── Top bar ───── */}
      <header className={`${styles.topbar} ${styles.rise}`}>
        <div className={styles.greeting}>
          <h1 className={styles.h1}>
            {now ? greetingFor(now) : 'Welcome'}
            {firstName ? `, ${firstName}` : ''}
          </h1>
          <p className={styles.subline}>
            You have {student.liveToday} live class today and {student.papersDueThisWeek} papers to submit this week.
          </p>
        </div>

      </header>

      {/* ───── Row 1: next live class + stats ───── */}
      <section className={`${styles.row} ${styles.row1} ${styles.rise}`} style={{ '--d': 80 }} aria-label="Today at a glance">
        <article className={`${styles.hero} ${hasPhoto ? styles.heroHasPhoto : ''}`}>
          {hasPhoto ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={nextClass.imageUrl}
                alt=""
                className={styles.heroPhoto}
                onError={() => setPhotoFailed(true)}
              />
              <div className={styles.heroShade} aria-hidden="true" />
            </>
          ) : (
            <div className={styles.heroArt} aria-hidden="true">
              <span className={styles.heroRing1} />
              <span className={styles.heroRing2} />
              <span className={styles.heroSun} />
              <span className={styles.heroRed} />
              <span className={`${styles.heroStar} ${styles.heroStarA}`} />
              <span className={`${styles.heroStar} ${styles.heroStarB}`} />
              <span className={`${styles.heroStar} ${styles.heroStarC}`} />
            </div>
          )}
          <div className={styles.heroBody}>
            <div className={styles.heroTop}>
              <p className={styles.livePill}>
                <span className={styles.liveDot} aria-hidden="true" />
                LIVE TODAY
              </p>
              <p className={styles.heroKicker}>Your next live class</p>
            </div>
            <h2 className={styles.heroTitle}>{nextClass.title}</h2>
            <p className={styles.heroDetail}>{nextClass.detail}</p>
            <p className={styles.heroTime}>
              <span>{nextClass.timeLabel}</span>
              <span className={styles.heroStarts}>{nextClass.startsIn}</span>
            </p>
            <div className={styles.heroActions}>
              <Link href={nextClass.joinHref} className={`${styles.btn} ${styles.btnYellow}`}>
                Join class <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <p className={styles.heroNote}>The join button opens 15 minutes before class starts.</p>
            </div>
          </div>
        </article>

        <ul className={styles.stats}>
          {stats.map((s) => {
            const { Icon, chip } = STAT_ICONS[s.id];
            return (
              <li key={s.id} className={styles.stat}>
                <span className={`${styles.chip} ${styles[chip]}`} aria-hidden="true">
                  <Icon size={20} />
                </span>
                <p className={styles.statLabel}>{s.label}</p>
                <p className={styles.statValue}>
                  {s.paid ? (
                    <span className={styles.paid}>
                      <Check size={22} strokeWidth={3} aria-hidden="true" /> {s.value}
                    </span>
                  ) : (
                    <>
                      {s.value}
                      {s.valueSuffix ? <span className={styles.statSuffix}>{s.valueSuffix}</span> : null}
                    </>
                  )}
                </p>
                <p className={styles.statNote}>{s.note}</p>
              </li>
            );
          })}
        </ul>

        <DashboardCalendar classDates={classDates} />
      </section>

      {/* ───── Row 2: upcoming classes ───── */}
      <section className={`${styles.row} ${styles.row2} ${styles.rise}`} style={{ '--d': 160 }}>
        <article className={styles.card} aria-labelledby="upcoming-h">
          <div className={styles.cardHead}>
            <h2 id="upcoming-h" className={styles.h2}>
              Upcoming classes
            </h2>
            <Link href={links.calendar} className={styles.more}>
              View all
            </Link>
          </div>
          <ul className={styles.upList}>
            {upcoming.map((c) => (
              <li key={c.id} className={styles.upRow}>
                <div className={`${styles.dateBlock} ${c.today ? styles.dateToday : ''}`} aria-hidden="true">
                  <span className={styles.dateDay}>{c.day}</span>
                  <span className={styles.dateNum}>{c.date}</span>
                </div>
                <div className={styles.upInfo}>
                  <p className={styles.upTitle}>
                    <span className={styles.srOnly}>
                      {c.day} {c.date} December:{' '}
                    </span>
                    <span className={`${styles.subjectBar} ${styles['bar_' + c.subject]}`} aria-hidden="true" />
                    {c.title}
                  </p>
                  <p className={styles.upMeta}>
                    <span className={`${styles.tag} ${c.kind === 'Live' ? styles.tagLive : styles.tagRec}`}>{c.kind}</span>
                    <span>{c.time}</span>
                    <span className={styles.dotSep} aria-hidden="true">
                      ·
                    </span>
                    <span>{c.teacher}</span>
                  </p>
                </div>
                <div className={styles.upAction}>
                  {c.action.type === 'join' ? (
                    <Link href={c.action.href} className={`${styles.btn} ${styles.btnNavy}`}>
                      {c.action.label}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className={`${styles.btn} ${styles.btnOutline}`}
                      aria-pressed={!!reminders[c.id]}
                      onClick={() => toggleReminder(c.id)}
                    >
                      {reminders[c.id] ? (
                        <>
                          <Check size={16} strokeWidth={3} aria-hidden="true" /> Reminder set
                        </>
                      ) : (
                        'Remind me'
                      )}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </article>

      </section>

      {/* ───── Row 3: recent marks ───── */}
      <section className={`${styles.row} ${styles.row3} ${styles.rise}`} style={{ '--d': 240 }}>
        <article className={styles.card} aria-labelledby="marks-h">
          <div className={styles.cardHead}>
            <h2 id="marks-h" className={styles.h2}>
              Recent marks
            </h2>
            <Link href={links.statistics} className={styles.more}>
              All marks
            </Link>
          </div>
          <div className={styles.tableScroll} role="region" aria-labelledby="marks-h" tabIndex={0}>
            <table className={styles.table}>
              <caption className={styles.srOnly}>Your five most recent paper marks</caption>
              <thead>
                <tr>
                  <th scope="col">Paper</th>
                  <th scope="col">Date</th>
                  <th scope="col" className={styles.num}>
                    Marks /100
                  </th>
                  <th scope="col">Grade</th>
                  <th scope="col">Rank</th>
                </tr>
              </thead>
              <tbody>
                {recentMarks.map((m) => (
                  <tr key={m.id}>
                    <th scope="row" className={styles.paperCell}>
                      <span className={styles.paperName}>{m.paper}</span>
                      <SubjectLabel subject={m.subject} />
                    </th>
                    <td>{m.date}</td>
                    <td className={styles.num}>
                      <strong>{m.marks}</strong>
                    </td>
                    <td>
                      <span className={`${styles.grade} ${styles['grade' + m.grade]}`}>{m.grade}</span>
                    </td>
                    <td className={styles.rankCell}>
                      #{m.rank} of {totalStudents}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

      </section>

      {/* ───── Row 4: tutes + announcements ───── */}
      <section className={`${styles.row} ${styles.row4} ${styles.rise}`} style={{ '--d': 320 }}>
        <article className={styles.card} aria-labelledby="tutes-h">
          <div className={styles.cardHead}>
            <h2 id="tutes-h" className={styles.h2}>
              New tutes &amp; past papers
            </h2>
            <Link href={links.classes} className={styles.more}>
              View all
            </Link>
          </div>
          <ul className={styles.fileList}>
            {tutes.map((t, i) => (
              <li key={t.id} className={styles.fileRow}>
                <span className={`${styles.chip} ${styles[FILE_CHIPS[i % FILE_CHIPS.length]]}`} aria-hidden="true">
                  <FileText size={20} />
                </span>
                <div className={styles.fileInfo}>
                  <p className={styles.fileTitle}>{t.title}</p>
                  <p className={styles.fileMeta}>
                    <SubjectLabel subject={t.subject} />
                    <span aria-hidden="true"> · </span>PDF<span aria-hidden="true"> · </span>
                    {t.size}
                    <span aria-hidden="true"> · </span>
                    {t.added}
                  </p>
                </div>
                <button type="button" className={`${styles.btn} ${styles.btnOutline}`} aria-label={`Download ${t.title}`}>
                  <Download size={16} aria-hidden="true" /> Download
                </button>
              </li>
            ))}
          </ul>
        </article>

        <article className={styles.card} aria-labelledby="ann-h">
          <div className={styles.cardHead}>
            <h2 id="ann-h" className={styles.h2}>
              Announcements
            </h2>
            <Link href={links.classes} className={styles.more}>
              View all
            </Link>
          </div>
          <ul className={styles.annList}>
            {announcements.map((a) => (
              <li key={a.id} className={styles.annRow}>
                <span className={styles.annDot} aria-hidden="true" />
                <div>
                  <p className={styles.annDate}>
                    {a.date}
                    {a.isNew ? <span className={styles.newTag}>NEW</span> : null}
                  </p>
                  <p className={styles.annTitle}>{a.title}</p>
                  <p className={styles.annText}>{a.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </article>
      </section>
    </div>
  );
}
