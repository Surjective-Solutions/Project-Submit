'use client';

import { Clock, Video } from 'lucide-react';
import adminStyles from '@/components/admin/study-packs/study-packs.module.css';
import { formatLkr, sessionsLabel, validityLabel } from '@/study-packs/utils';
import { formatDate, packState } from '@/study-packs/studentUtils';
import StudentPackCover from './StudentPackCover';
import styles from './studentStudyPacks.module.css';

export default function StudentPackCard({ pack, onOpen }) {
  const state = packState(pack);
  const byline = [pack.teacherName, pack.subject].filter(Boolean).join(' · ');

  let chip = null;
  if (state === 'active') {
    chip = (
      <span className={`${adminStyles.statusChip} ${adminStyles.chipPublished}`}>
        <span className={adminStyles.chipDot} aria-hidden="true" />
        Owned
      </span>
    );
  } else if (state === 'rejected') {
    chip = (
      <span className={`${adminStyles.statusChip} ${styles.chipRejected}`}>
        <span className={`${adminStyles.chipDot} ${styles.chipRejectedDot}`} aria-hidden="true" />
        Payment rejected
      </span>
    );
  } else if (state === 'expired' || state === 'pending') {
    chip = (
      <span className={`${adminStyles.statusChip} ${adminStyles.chipDraft}`}>
        <span className={adminStyles.chipDot} aria-hidden="true" />
        {state === 'pending' ? 'Payment pending' : 'Access ended'}
      </span>
    );
  }

  const access =
    state === 'active'
      ? `Access until ${formatDate(pack.expiresAt)}`
      : state === 'expired'
        ? `Ended ${formatDate(pack.expiresAt)}`
        : validityLabel(pack.validity, pack.customDays);

  return (
    <article className={adminStyles.card}>
      <StudentPackCover coverUrl={pack.coverUrl} subject={pack.subject} grade={pack.grade}>
        {chip}
      </StudentPackCover>

      <div className={adminStyles.cardBody}>
        <h3 className={adminStyles.cardName}>{pack.name}</h3>
        {byline ? <p className={adminStyles.cardByline}>{byline}</p> : null}
        <ul className={adminStyles.cardFacts}>
          <li>
            <Video size={16} aria-hidden="true" />
            <span>{sessionsLabel(pack.sessions, pack.totalDuration)}</span>
          </li>
          <li>
            <Clock size={16} aria-hidden="true" />
            <span>{access}</span>
          </li>
        </ul>
      </div>

      <div className={adminStyles.cardFooter}>
        <div className={adminStyles.cardPriceBlock}>
          <span className={adminStyles.cardPrice}>{state === 'active' ? 'Purchased' : formatLkr(pack.price)}</span>
          <span className={adminStyles.cardSub}>{pack.grade}</span>
        </div>
        <button
          type="button"
          className={state === 'active' ? `${styles.viewButton} ${styles.viewButtonSolid}` : styles.viewButton}
          onClick={() => onOpen(pack)}
          aria-label={`${state === 'active' ? 'Open' : 'View'} ${pack.name}`}
        >
          {state === 'active' ? 'Open' : 'View'}
        </button>
      </div>
    </article>
  );
}
