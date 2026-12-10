'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import styles from './studentCalendar.module.css';

const WEEKDAYS = [
  ['Sunday', 'S'],
  ['Monday', 'M'],
  ['Tuesday', 'T'],
  ['Wednesday', 'W'],
  ['Thursday', 'T'],
  ['Friday', 'F'],
  ['Saturday', 'S'],
];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const pad = (n) => String(n).padStart(2, '0');
const keyOf = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;

// Month calendar that highlights today. `classDates` is a list of "YYYY-MM-DD" strings that get a small dot.
// Today's date is read in the browser (after mount), so the card fills in a moment after the page loads.
export default function DashboardCalendar({ classDates = [] }) {
  const [today, setToday] = useState(null); // { year, month, day }
  const [view, setView] = useState(null); // { year, month } being shown

  useEffect(() => {
    const n = new Date();
    setToday({ year: n.getFullYear(), month: n.getMonth(), day: n.getDate() });
    setView({ year: n.getFullYear(), month: n.getMonth() });
  }, []);

  function shift(delta) {
    setView((v) => {
      const d = new Date(v.year, v.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  }

  const marked = new Set(classDates);
  const isCurrentMonth = view && today && view.year === today.year && view.month === today.month;

  // always 6 weeks, so the card keeps the same height in every month
  const cells = [];
  if (view) {
    const lead = new Date(view.year, view.month, 1).getDay();
    for (let i = 0; i < 42; i += 1) {
      const d = new Date(view.year, view.month, 1 - lead + i);
      cells.push({
        inMonth: d.getMonth() === view.month,
        y: d.getFullYear(),
        m: d.getMonth(),
        d: d.getDate(),
      });
    }
  }

  return (
    <section className={styles.calendar} aria-label="Calendar" aria-busy={!view}>
      <div className={styles.inner}>
        <div className={styles.head}>
          <h2 className={styles.title}>{view ? `${MONTHS[view.month]} ${view.year}` : ' '}</h2>
          <div className={styles.nav}>
            {view && !isCurrentMonth ? (
              <button
                type="button"
                className={styles.todayBtn}
                onClick={() => setView({ year: today.year, month: today.month })}
              >
                Today
              </button>
            ) : null}
            <button type="button" className={styles.navBtn} aria-label="Previous month" onClick={() => shift(-1)} disabled={!view}>
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button type="button" className={styles.navBtn} aria-label="Next month" onClick={() => shift(1)} disabled={!view}>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className={styles.grid} role="grid" aria-label={view ? `${MONTHS[view.month]} ${view.year}` : 'Calendar'}>
          <div className={styles.weekRow} role="row">
            {WEEKDAYS.map(([full, short]) => (
              <div key={full} className={styles.weekday} role="columnheader">
                <span aria-hidden="true">{short}</span>
                <span className={styles.srOnly}>{full}</span>
              </div>
            ))}
          </div>
          {view
            ? Array.from({ length: 6 }, (_, w) => (
                <div key={w} className={styles.weekRow} role="row">
                  {cells.slice(w * 7, w * 7 + 7).map((c) => {
                    if (!c.inMonth) return <div key={`${c.m}-${c.d}`} className={styles.day} role="gridcell" aria-hidden="true" />;
                    const isToday = today && c.y === today.year && c.m === today.month && c.d === today.day;
                    const hasClass = marked.has(keyOf(c.y, c.m, c.d));
                    return (
                      <div key={`${c.m}-${c.d}`} className={styles.day} role="gridcell" aria-current={isToday ? 'date' : undefined}>
                        <span className={`${styles.num} ${isToday ? styles.today : ''}`}>
                          {c.d}
                          {isToday ? <span className={styles.srOnly}> (today)</span> : null}
                          {hasClass ? <span className={styles.srOnly}> (class day)</span> : null}
                        </span>
                        {hasClass ? <span className={`${styles.dot} ${isToday ? styles.dotToday : ''}`} aria-hidden="true" /> : null}
                      </div>
                    );
                  })}
                </div>
              ))
            : null}
        </div>
      </div>
    </section>
  );
}
