'use client';

import { Radio } from 'lucide-react';
import { durationLabel, formatRange, formatTime, sessionState, untilLabel } from '@/live-classes/liveUtils';
import styles from './studentLiveClasses.module.css';

const MONTH = { month: 'short' };

// A session in the list: a date tile, the title and class, the time, and either a Join button (live now, or starting
// within 30 minutes) or a short status ("Ended", "Cancelled").
// `variant="live"` is the card used for sessions that are on right now, built like the dashboard's live card: the class
// image (if the admin or teacher uploaded one) behind a navy shade, otherwise the dashboard's navy sky.
export default function SessionCard({ session, now, variant = 'row', onJoin }) {
  const state = sessionState(session, now);
  const start = new Date(session.startsAt);
  const canJoin = state === 'live' || state === 'soon';
  const meta = [session.className, session.teacherName].filter(Boolean).join(' · ');

  if (variant === 'live') {
    const startedAgo = untilLabel(now - start);
    const photo = session.classImageUrl;
    return (
      <li className={photo ? `${styles.liveCard} ${styles.liveHasPhoto}` : styles.liveCard}>
        {photo ? (
          <>
            <span className={styles.livePhoto} style={{ backgroundImage: `url(${JSON.stringify(photo)})` }} aria-hidden="true" />
            <span className={styles.liveShade} aria-hidden="true" />
          </>
        ) : (
          <span className={styles.liveArt} aria-hidden="true">
            <span className={styles.liveSun} />
            <span className={styles.liveRing1} />
            <span className={styles.liveRing2} />
            <span className={`${styles.liveStar} ${styles.liveStarA}`} />
            <span className={`${styles.liveStar} ${styles.liveStarB}`} />
            <span className={`${styles.liveStar} ${styles.liveStarC}`} />
          </span>
        )}
        <div className={styles.liveBody}>
          <div className={styles.liveTop}>
            <span className={styles.liveBadge}>
              <span className={styles.liveDot} aria-hidden="true" />
              Live now
            </span>
          </div>
          <h3 className={styles.liveTitle}>{session.title}</h3>
          {meta ? <p className={styles.liveMeta}>{meta}</p> : null}
          <p className={styles.liveTime}>
            Started {startedAgo} ago · Ends {formatTime(session.endsAt)}
          </p>
          <div className={styles.liveActions}>
            <button type="button" className={styles.joinLive} onClick={() => onJoin(session)} aria-label={`Join ${session.title}`}>
              <Radio size={17} aria-hidden="true" />
              Join now
            </button>
          </div>
        </div>
      </li>
    );
  }

  let chip = null;
  if (state === 'ended') chip = <span className={`${styles.chip} ${styles.chipEnded}`}>Ended</span>;
  else if (state === 'cancelled') chip = <span className={`${styles.chip} ${styles.chipCancelled}`}>Cancelled</span>;
  else if (state === 'soon') chip = <span className={`${styles.chip} ${styles.chipSoon}`}>Starts in {untilLabel(start - now)}</span>;

  const dimmed = state === 'ended' || state === 'cancelled';

  return (
    <li className={dimmed ? `${styles.row} ${styles.rowDim}` : styles.row}>
      <time className={styles.dateTile} dateTime={session.startsAt} aria-hidden="true">
        <span className={styles.dateMonth}>{start.toLocaleDateString('en-GB', MONTH)}</span>
        <span className={styles.dateDay}>{start.getDate()}</span>
      </time>

      <div className={styles.rowInfo}>
        <h3 className={styles.rowTitle}>{session.title}</h3>
        {meta ? <p className={styles.rowMeta}>{meta}</p> : null}
        <p className={styles.rowTime}>
          <Radio size={14} aria-hidden="true" />
          <time dateTime={session.startsAt}>
            {start.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, {formatRange(session.startsAt, session.endsAt)}
          </time>
          <span className={styles.rowLength}> · {durationLabel(session.startsAt, session.endsAt)}</span>
        </p>
      </div>

      <div className={styles.rowSide}>
        {chip}
        {canJoin ? (
          <button type="button" className={styles.joinButton} onClick={() => onJoin(session)} aria-label={`Join ${session.title}`}>
            Join
          </button>
        ) : null}
      </div>
    </li>
  );
}
