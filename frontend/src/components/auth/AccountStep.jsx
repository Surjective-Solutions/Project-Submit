'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { passwordStrength, passwordsMatch } from '@/student-registration/password';
import { Field, describedBy, fieldId } from './RegisterFields';
import PasswordRulesList from './PasswordRulesList';
import auth from './studentLogin.module.css';
import s from './studentRegister.module.css';

// Step 3: the password and the two consents. `rules` are the eight password rules, worked out by the form.
// The password boxes are the sign-in form's own (lock icon, show/hide eye).
export default function AccountStep({
  password,
  confirm,
  rules,
  marketing,
  terms,
  errors,
  showRules,
  onPassword,
  onConfirm,
  onMarketing,
  onTerms,
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const strength = passwordStrength(password, rules);
  const matches = passwordsMatch(password, confirm);

  return (
    <div className={s.passwordBlock}>
      <div>
        <Field name="password" label="Password" required error={errors.password}>
          <div className={auth.control}>
            <Lock className={auth.icon} aria-hidden="true" />
            <input
              id={fieldId('password')}
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Create a password"
              value={password}
              onChange={(e) => onPassword(e.target.value)}
              aria-invalid={!!errors.password}
              aria-describedby={`${errors.password ? `${fieldId('password')}-error ` : ''}sr-password-rules`}
              className={`${s.input} ${s.inputIcon} ${errors.password ? s.inputError : ''}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className={auth.eye}
            >
              {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
            </button>
          </div>
        </Field>
        <PasswordRulesList id="sr-password-rules" rules={rules} strength={strength} showUnmet={showRules} />
      </div>

      <Field name="confirmPassword" label="Confirm password" required error={errors.confirmPassword}>
        <div className={auth.control}>
          <Lock className={auth.icon} aria-hidden="true" />
          <input
            id={fieldId('confirmPassword')}
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Repeat your password"
            value={confirm}
            onChange={(e) => onConfirm(e.target.value)}
            aria-invalid={!!errors.confirmPassword}
            aria-describedby={describedBy('confirmPassword', { error: errors.confirmPassword })}
            className={`${s.input} ${s.inputIcon} ${errors.confirmPassword ? s.inputError : ''}`}
          />
          <button
            type="button"
            onClick={() => setShowConfirm((v) => !v)}
            aria-label={showConfirm ? 'Hide password' : 'Show password'}
            aria-pressed={showConfirm}
            className={auth.eye}
          >
            {showConfirm ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
          </button>
        </div>
        <p className={s.match} aria-live="polite">
          {matches && !errors.confirmPassword ? 'Passwords match' : ''}
        </p>
      </Field>

      <div className={s.consents}>
        <label htmlFor="sr-marketing" className={`${s.checkRow} ${s.checkQuiet}`}>
          <input id="sr-marketing" type="checkbox" checked={marketing} onChange={(e) => onMarketing(e.target.checked)} />
          I agree to receive promotional materials, updates and offers via SMS, WhatsApp and email.
        </label>

        <div>
          <label htmlFor={fieldId('termsAccepted')} className={s.checkRow}>
            <input
              id={fieldId('termsAccepted')}
              type="checkbox"
              checked={terms}
              onChange={(e) => onTerms(e.target.checked)}
              aria-invalid={!!errors.termsAccepted}
              aria-describedby={describedBy('termsAccepted', { error: errors.termsAccepted })}
            />
            <span>
              I agree to the{' '}
              <Link href="/terms" className={s.inlineLink}>
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link href="/privacy" className={s.inlineLink}>
                Privacy Policy
              </Link>
            </span>
          </label>
          {errors.termsAccepted ? (
            <p id={`${fieldId('termsAccepted')}-error`} className={s.consentError} role="alert">
              {errors.termsAccepted}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
