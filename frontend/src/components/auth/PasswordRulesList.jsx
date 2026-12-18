'use client';

import { Check, Circle, X } from 'lucide-react';

// Shows the eight password rules with a strength bar. `rules` and `strength` come from student-registration/password.js.
// Unmet rules stay grey until the student tries to continue, then they turn red.
export default function PasswordRulesList({ id, rules, strength, showUnmet }) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-3">
        <div className="flex flex-1 gap-1" aria-hidden="true">
          {[1, 2, 3, 4].map((step) => (
            <span
              key={step}
              className="h-1.5 flex-1 rounded-full transition-colors duration-300"
              style={{ backgroundColor: step <= strength.level ? strength.color : '#e2e8f0' }}
            />
          ))}
        </div>
        <span className="w-16 text-right text-xs font-medium text-muted-foreground" aria-live="polite">
          {strength.label}
        </span>
      </div>
      <ul id={id} className="grid grid-cols-1 gap-x-4 gap-y-1 @md:grid-cols-2" aria-label="Password requirements">
        {rules.map((rule) => {
          const failed = !rule.met && showUnmet;
          return (
            <li
              key={rule.id}
              className={`flex items-center gap-1.5 text-xs ${
                rule.met ? 'text-emerald-700' : failed ? 'text-destructive' : 'text-muted-foreground'
              }`}
            >
              {rule.met ? (
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : failed ? (
                <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Circle className="h-3 w-3 shrink-0" aria-hidden="true" />
              )}
              <span>
                {rule.label}
                <span className="sr-only">{rule.met ? ' (done)' : ' (not done yet)'}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
