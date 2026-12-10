import { GraduationCap } from 'lucide-react';

import BrandPanel from './BrandPanel';
import StudentLoginForm from './StudentLoginForm';
import styles from './studentLogin.module.css';

// Full-page student sign-in: animated brand panel on the left (desktop), sign-in card on the right.
// Below 1024px the brand panel is replaced by a compact brand card above the form.
export default function StudentLoginPage() {
  return (
    <main className={styles.page}>
      {/* Lexend + Plus Jakarta Sans. Loaded here (not with next/font) so the page needs no build-time font download. */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Lexend:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap"
      />

      <BrandPanel />

      <section className={styles.auth}>
        <div className={`${styles.mobileCard} ${styles.rise}`} style={{ '--d': 0 }}>
          <div className={styles.miniOrbit} aria-hidden="true">
            <div className={styles.miniRing}>
              <span className={styles.miniSat} />
            </div>
            <div className={`${styles.miniRing} ${styles.miniRing2}`}>
              <span className={`${styles.miniSat} ${styles.miniSat2}`} />
            </div>
          </div>
          <span className={styles.capBadge} aria-hidden="true">
            <GraduationCap size={24} />
          </span>
          <div className={styles.mobileText}>
            <p className={`${styles.display} ${styles.mobileName}`}>Syzygy Online</p>
            <p className={styles.mobileTag}>Learn together. Rise higher.</p>
          </div>
        </div>

        <div className={`${styles.card} ${styles.rise}`} style={{ '--d': 140 }}>
          <div className={styles.dashes} aria-hidden="true">
            <span style={{ width: 40, background: '#154093' }} />
            <span style={{ width: 24, background: '#ED1E28' }} />
            <span style={{ width: 16, background: '#24A5CC' }} />
            <span style={{ width: 12, background: '#F7DF46' }} />
          </div>

          <h2 className={`${styles.display} ${styles.title}`}>Welcome back, student</h2>
          <p className={styles.subtitle}>Sign in with your email or contact number to continue learning.</p>

          <StudentLoginForm />
        </div>
      </section>
    </main>
  );
}
