'use client';

import { PlayCircle } from 'lucide-react';
import styles from '@/components/admin/study-packs/study-packs.module.css';
import { coverTint } from '@/study-packs/utils';

// 16:9 cover used on the pack cards: the uploaded image, or a block tinted by subject.
// `children` sit over the cover (the Owned / Expired chip).
export default function StudentPackCover({ coverUrl, subject, grade, children }) {
  if (coverUrl) {
    return (
      <div
        className={styles.cover}
        style={{ backgroundImage: `url(${JSON.stringify(coverUrl)})` }}
        role="img"
        aria-label="Study pack cover"
      >
        {children}
      </div>
    );
  }

  const tint = coverTint(subject);
  return (
    <div className={styles.cover} style={{ background: tint.bg, color: tint.ink }}>
      <span className={styles.coverIcon} aria-hidden="true">
        <PlayCircle size={30} />
      </span>
      <div className={styles.coverText}>
        <span className={styles.coverSubject}>{subject ? subject.toUpperCase() : 'SUBJECT'}</span>
        <span className={styles.coverGrade}>{grade || 'Grade'}</span>
      </div>
      {children}
    </div>
  );
}
