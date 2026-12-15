'use client';

import { useEffect, useMemo, useState } from 'react';
import { getSessions } from '@/live-classes/studentApi';
import { SHOW_BEFORE_MIN, groupByDay, sessionState, startsSoon } from '@/live-classes/liveUtils';
import SessionCard from './SessionCard';
import styles from './studentLiveClasses.module.css';

const TABS = [
  { key: 'live', label: 'Live' },
  { key: 'past', label: 'Past' },
];

// The student's live sessions for the classes they are registered in. The Live tab lists only what is on right now and
// what starts within SHOW_BEFORE_MIN minutes; a session appears there 30 minutes before it starts, and the Past tab
// holds what already happened. `now` ticks every 30 seconds so everything moves between the lists on its own.
export default function StudentLiveClassesPage() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState('live');
  const [classId, setClassId] = useState('');
  const [notice, setNotice] = useState('');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let cancelled = false;
    getSessions()
      .then((loaded) => {
        if (!cancelled) setSessions(loaded);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err?.message || 'Could not load your live classes.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 30_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const classes = useMemo(() => {
    const byId = new Map();
    for (const s of sessions) if (s.classId && !byId.has(s.classId)) byId.set(s.classId, s.className);
    return [...byId].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [sessions]);

  const { liveNow, soon, past } = useMemo(() => {
    const mine = sessions.filter((s) => !classId || s.classId === classId);
    const live = [];
    const starting = [];
    const done = [];
    for (const s of mine) {
      const state = sessionState(s, now);
      if (state === 'live') live.push(s);
      else if (state === 'ended' || (state === 'cancelled' && new Date(s.startsAt) <= now)) done.push(s);
      else if (startsSoon(s, now)) starting.push(s);
      // anything further away is not listed yet
    }
    const byStart = (a, b) => new Date(a.startsAt) - new Date(b.startsAt);
    return { liveNow: live.sort(byStart), soon: starting.sort(byStart), past: done.sort((a, b) => byStart(b, a)) };
  }, [sessions, classId, now]);

  const counts = { live: liveNow.length + soon.length, past: past.length };

  function join(session) {
    if (session.joinUrl) {
      window.open(session.joinUrl, '_blank', 'noopener,noreferrer');
      setNotice('');
    } else {
      setNotice(`“${session.title}” can’t be opened from here yet. The live room will open here once it is connected.`);
    }
  }

  let content;
  if (loading) {
    content = <div className={styles.emptyBox}>Loading your live classes…</div>;
  } else if (loadError) {
    content = <div className={styles.emptyBox}>{loadError}</div>;
  } else if (sessions.length === 0) {
    content = <div className={styles.emptyBox}>No live classes yet. Sessions for the classes you are registered in will appear here.</div>;
  } else if (tab === 'live') {
    content =
      counts.live === 0 ? (
        <div className={styles.emptyBox}>
          {classId ? 'No live sessions for this class right now.' : 'No live classes right now.'} A class shows up here {SHOW_BEFORE_MIN} minutes before
          it starts.
        </div>
      ) : (
        <>
          {liveNow.length > 0 ? (
            <section aria-labelledby="live-now-heading" className={styles.section}>
              <h2 className={styles.groupHeading} id="live-now-heading">
                Live now
              </h2>
              <ul className={styles.liveGrid}>
                {liveNow.map((s) => (
                  <SessionCard key={s.id} session={s} now={now} variant="live" onJoin={join} />
                ))}
              </ul>
            </section>
          ) : null}
          {soon.length > 0 ? (
            <section aria-labelledby="starting-soon-heading" className={styles.section}>
              <h2 className={styles.groupHeading} id="starting-soon-heading">
                Starting soon
              </h2>
              <ul className={styles.list}>
                {soon.map((s) => (
                  <SessionCard key={s.id} session={s} now={now} onJoin={join} />
                ))}
              </ul>
            </section>
          ) : null}
        </>
      );
  } else {
    content =
      past.length === 0 ? (
        <div className={styles.emptyBox}>{classId ? 'No past sessions for this class.' : 'No past sessions yet.'}</div>
      ) : (
        groupByDay(past, now).map((group) => (
          <section key={group.key} aria-labelledby={`day-${group.key}`} className={styles.section}>
            <h2 className={styles.groupHeading} id={`day-${group.key}`}>
              {group.heading}
            </h2>
            <ul className={styles.list}>
              {group.sessions.map((s) => (
                <SessionCard key={s.id} session={s} now={now} onJoin={join} />
              ))}
            </ul>
          </section>
        ))
      );
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.h1}>Live classes</h1>
        <p className={styles.subtitle}>
          Join the live sessions of your registered classes. A class appears here {SHOW_BEFORE_MIN} minutes before it starts.
        </p>
      </header>

      <div className={styles.toolbar}>
        <div className={styles.tabs} role="tablist" aria-label="Live classes">
          {TABS.map((item) => {
            const active = item.key === tab;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                className={active ? `${styles.tab} ${styles.tabActive}` : styles.tab}
                onClick={() => setTab(item.key)}
              >
                {item.label}
                <span className={styles.tabCount}>{counts[item.key]}</span>
              </button>
            );
          })}
        </div>

        {classes.length > 1 ? (
          <div className={styles.filter}>
            <label className={styles.srOnly} htmlFor="live-class-filter">
              Filter by class
            </label>
            <select id="live-class-filter" className={styles.select} value={classId} onChange={(e) => setClassId(e.target.value)}>
              <option value="">All my classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      <p className={styles.notice} role="status" aria-live="polite">
        {notice}
      </p>

      {content}
    </div>
  );
}
