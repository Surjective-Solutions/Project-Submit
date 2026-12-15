'use client';

import { Hourglass } from 'lucide-react';
import { examFor, formatExamDate } from './examDates';
import styles from './studentDashboard.module.css';

// "Days left" card for the student's own exam: the level comes from the grade (10/11 O/L, 12/13 A/L) and the date from the
// exam year chosen at registration. `grade` and `examYear` come from the profile; `now` is null until the page has mounted (the date is only known in the
// browser); `loading` is true while the profile is still being fetched.
export default function ExamCountdown({ grade, examYear, now, loading }) {
  if (!now || loading) {
    return (
      <article className={`${styles.exam} ${styles.examLoading}`} aria-busy="true" aria-label="Exam countdown">
        <span className={styles.examSkeleton} aria-hidden="true" />
      </article>
    );
  }

  const exam = examFor({ grade, examYear }, now);
  let title = 'Exam countdown';
  let body;

  if (exam.status === 'upcoming') {
    title = `${exam.short} ${exam.date.slice(0, 4)} exam`;
    const { days } = exam;
    body = (
      <>
        {days === 0 ? (
          <p className={styles.examCount}>
            <span className={styles.examWord}>Today</span>
          </p>
        ) : (
          <p className={styles.examCount}>
            <span className={styles.examNum}>{days}</span>
            <span className={styles.examUnit}>{days === 1 ? 'day to go' : 'days to go'}</span>
          </p>
        )}
        <p className={styles.examDate}>{formatExamDate(exam.date)}</p>
        <p className={styles.examNote}>
          {days === 0
            ? 'Exam day. Best of luck!'
            : days === 1
              ? 'Tomorrow. Get a good night’s sleep.'
              : days <= 7
                ? 'Final week. You have got this.'
                : days >= 14
                  ? `About ${Math.round(days / 7)} weeks left`
                  : 'Less than two weeks left'}
        </p>
      </>
    );
  } else if (exam.status === 'past') {
    title = `${exam.short} ${exam.year} exam`;
    body = (
      <>
        <p className={styles.examCount}>
          <span className={styles.examWord}>Exam finished</span>
        </p>
        <p className={styles.examNote}>The {exam.short} exam has been held. Best wishes for your results!</p>
      </>
    );
  } else if (exam.status === 'none') {
    title = exam.year ? `${exam.short} ${exam.year} exam` : `${exam.short} exam`;
    body = (
      <>
        <p className={styles.examCount}>
          <span className={styles.examWord}>Date to be announced</span>
        </p>
        <p className={styles.examNote}>The countdown starts as soon as your {exam.short} {exam.year ?? ''} exam date is announced.</p>
      </>
    );
  } else {
    body = (
      <>
        <p className={styles.examCount}>
          <span className={styles.examWord}>Grade not set</span>
        </p>
        <p className={styles.examNote}>Your grade (10 to 13) is missing from your profile, so we can’t show an exam countdown yet.</p>
      </>
    );
  }

  return (
    <article className={styles.exam} aria-labelledby="exam-h">
      <div className={styles.examHead}>
        <span className={`${styles.chip} ${styles.chipYellow}`} aria-hidden="true">
          <Hourglass size={20} />
        </span>
        <h2 id="exam-h" className={styles.examTitle}>
          {title}
        </h2>
      </div>
      <div className={styles.examBody}>{body}</div>
    </article>
  );
}
