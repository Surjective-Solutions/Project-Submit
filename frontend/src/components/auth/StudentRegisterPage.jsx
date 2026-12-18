import { GraduationCap } from 'lucide-react';

import BrandPanel from './BrandPanel';
import StudentRegisterForm from './StudentRegisterForm';
import auth from './studentLogin.module.css';
import s from './studentRegister.module.css';

// Full-page student sign-up, built like StudentLoginPage: the animated brand panel on the left (desktop) and the
// sign-up card on the right. Below 1024px the brand panel is replaced by a compact brand card above the form.
// The card is wider than the sign-in card because the form has more fields, and only this side scrolls.
export default function StudentRegisterPage() {
  return (
    <main className={auth.page}>
      {/* Lexend + Plus Jakarta Sans, loaded the same way as on the sign-in page. */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Lexend:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap"
      />

      <BrandPanel />

      <section className={auth.auth} data-auth-scroll="">
        <div className={`${auth.mobileCard} ${auth.rise}`} style={{ '--d': 0 }}>
          <div className={auth.miniOrbit} aria-hidden="true">
            <div className={auth.miniRing}>
              <span className={auth.miniSat} />
            </div>
            <div className={`${auth.miniRing} ${auth.miniRing2}`}>
              <span className={`${auth.miniSat} ${auth.miniSat2}`} />
            </div>
          </div>
          <span className={auth.capBadge} aria-hidden="true">
            <GraduationCap size={24} />
          </span>
          <div className={auth.mobileText}>
            <p className={`${auth.display} ${auth.mobileName}`}>Syzygy Online</p>
            <p className={auth.mobileTag}>Learn together. Rise higher.</p>
          </div>
        </div>

        <div className={`${s.card} ${auth.rise}`} style={{ '--d': 140 }}>
          <div className={auth.dashes} aria-hidden="true">
            <span style={{ width: 40, background: '#154093' }} />
            <span style={{ width: 24, background: '#ED1E28' }} />
            <span style={{ width: 16, background: '#24A5CC' }} />
            <span style={{ width: 12, background: '#F7DF46' }} />
          </div>

          <StudentRegisterForm />
        </div>
      </section>
    </main>
  );
}
