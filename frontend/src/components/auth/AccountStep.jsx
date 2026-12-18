'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { passwordStrength, passwordsMatch } from '@/student-registration/password';
import { Field, describedBy, fieldId } from './RegisterFields';
import PasswordRulesList from './PasswordRulesList';

// Step 3: the password and the two consents. `rules` are the eight password rules, worked out by the form.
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
    <div className="space-y-5">
      <Field name="password" label="Password" required error={errors.password}>
        <div className="relative">
          <Input
            id={fieldId('password')}
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Create a password"
            value={password}
            onChange={(e) => onPassword(e.target.value)}
            aria-invalid={!!errors.password}
            aria-describedby={`${errors.password ? `${fieldId('password')}-error ` : ''}sr-password-rules`}
            className="pr-10"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
          >
            {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </Field>

      <PasswordRulesList id="sr-password-rules" rules={rules} strength={strength} showUnmet={showRules} />

      <Field name="confirmPassword" label="Confirm password" required error={errors.confirmPassword}>
        <div className="relative">
          <Input
            id={fieldId('confirmPassword')}
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Repeat your password"
            value={confirm}
            onChange={(e) => onConfirm(e.target.value)}
            aria-invalid={!!errors.confirmPassword}
            aria-describedby={describedBy('confirmPassword', { error: errors.confirmPassword })}
            className="pr-10"
          />
          <button
            type="button"
            onClick={() => setShowConfirm((v) => !v)}
            aria-label={showConfirm ? 'Hide password' : 'Show password'}
            aria-pressed={showConfirm}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
          >
            {showConfirm ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
        <p className="min-h-4 text-xs text-emerald-700" aria-live="polite">
          {matches && !errors.confirmPassword ? 'Passwords match' : ''}
        </p>
      </Field>

      <div className="flex items-start gap-2.5">
        <Checkbox id="sr-marketing" checked={marketing} onCheckedChange={(checked) => onMarketing(checked === true)} className="mt-0.5" />
        <Label htmlFor="sr-marketing" className="cursor-pointer text-sm font-normal leading-relaxed text-gray-500">
          I agree to receive promotional materials, updates and offers via SMS, WhatsApp and email.
        </Label>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-start gap-2.5">
          <Checkbox
            id={fieldId('termsAccepted')}
            checked={terms}
            onCheckedChange={(checked) => onTerms(checked === true)}
            aria-invalid={!!errors.termsAccepted}
            aria-describedby={describedBy('termsAccepted', { error: errors.termsAccepted })}
            className="mt-0.5"
          />
          <Label htmlFor={fieldId('termsAccepted')} className="cursor-pointer text-sm font-normal leading-relaxed text-gray-700">
            I agree to the{' '}
            <Link href="/terms" className="font-medium text-gray-900 underline">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link href="/privacy" className="font-medium text-gray-900 underline">
              Privacy Policy
            </Link>
          </Label>
        </div>
        {errors.termsAccepted ? (
          <p id={`${fieldId('termsAccepted')}-error`} className="pl-7 text-xs text-destructive" role="alert">
            {errors.termsAccepted}
          </p>
        ) : null}
      </div>
    </div>
  );
}
