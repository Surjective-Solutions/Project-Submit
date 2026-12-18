'use client';

import { Check, Circle, X } from 'lucide-react';
import s from './studentRegister.module.css';

// Shows the eight password rules with a strength bar. `rules` and `strength` come from student-registration/password.js.
// Unmet rules stay grey until the student tries to continue, then they turn red.
export default function PasswordRulesList({ id, rules, strength, showUnmet }) {
  return (
    <div>
      <div className={s.strength}>
        <div className={s.bars} aria-hidden="true">
          {[1, 2, 3, 4].map((step) => (
            <span key={step} className={s.bar} style={step <= strength.level ? { backgroundColor: strength.color } : undefined} />
          ))}
        </div>
        <span className={s.strengthLabel} aria-live="polite">
          {strength.label}
        </span>
      </div>
      <ul id={id} className={s.rules} aria-label="Password requirements">
        {rules.map((rule) => {
          const failed = !rule.met && showUnmet;
          return (
            <li key={rule.id} className={`${s.rule} ${rule.met ? s.ruleMet : failed ? s.ruleFailed : ''}`}>
              {rule.met ? <Check size={14} aria-hidden="true" /> : failed ? <X size={14} aria-hidden="true" /> : <Circle size={12} aria-hidden="true" />}
              <span>
                {rule.label}
                <span className={s.visuallyHidden}>{rule.met ? ' (done)' : ' (not done yet)'}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
