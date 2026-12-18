'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Loader2, MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { resendStudentEmailCode, verifyStudentEmail } from '@/student-registration/selfRegister';

// After the account is created: the student types the 6-digit code that was emailed to them.
// The account already works for signing in, so "Skip for now" is always there. The same screen will do for a phone
// number later: only the two functions it calls and the words change.
//   email        where the code went          loginHref   where Sign in goes
//   studentId    shown once it is verified    initialNote the message the server gave when the account was created
//   codeSent     false when the first email could not be sent
export default function VerifyEmailStep({ email, studentId, loginHref, initialNote, codeSent, initialWait }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState(initialNote || '');
  const [wait, setWait] = useState(initialWait ?? 60);
  const [verified, setVerified] = useState(false);
  const headingRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (verified) headingRef.current?.focus({ preventScroll: true });
  }, [verified]);

  // the seconds until another code can be asked for
  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = setInterval(() => setWait((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => clearInterval(timer);
  }, [wait > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(e) {
    e.preventDefault();
    if (busy || code.length !== 6) return;
    setBusy(true);
    setError('');
    setInfo('');
    try {
      const result = await verifyStudentEmail(email, code);
      if (result?.isSuccess) {
        setVerified(true);
      } else {
        setError(result?.message || 'That code did not work. Please try again.');
        setCode('');
        inputRef.current?.focus();
      }
    } catch (err) {
      setError(err?.message || 'Could not check the code. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (busy || wait > 0) return;
    setBusy(true);
    setError('');
    setInfo('');
    try {
      const result = await resendStudentEmailCode(email);
      if (result?.isSuccess) {
        setInfo(result.message || 'A new code is on its way.');
        setCode('');
      } else {
        setError(result?.message || 'Could not send a new code. Please try again.');
      }
      setWait(result?.resendInSeconds ?? (result?.isSuccess ? 60 : 0));
    } catch (err) {
      setError(err?.message || 'Could not send a new code. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (verified) {
    return (
      <div className="space-y-5 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <MailCheck className="h-6 w-6" aria-hidden="true" />
        </span>
        <div>
          <h1 ref={headingRef} tabIndex={-1} className="mb-1 text-2xl font-bold text-gray-900 outline-none">
            You&apos;re all set
          </h1>
          <p className="text-sm text-gray-500">Your email is verified and your account is ready.</p>
        </div>
        {studentId ? (
          <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-600">
            Your student ID is <span className="font-semibold text-gray-900">{studentId}</span>
          </p>
        ) : null}
        <Button render={<Link href={loginHref} />} nativeButton={false} className="h-9 w-full bg-[#0f172a] text-white hover:bg-[#1e293b]">
          Sign in
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div>
        <p className="mb-4 text-xs text-gray-400">Account created</p>
        <h1 ref={headingRef} tabIndex={-1} className="mb-1 text-2xl font-bold text-gray-900 outline-none">
          Verify your email
        </h1>
        <p className="text-sm text-gray-500">
          {codeSent === false ? (
            <>We could not email a code to </>
          ) : (
            <>We sent a 6-digit code to </>
          )}
          <span className="font-medium text-gray-900">{email}</span>
          {codeSent === false ? '. Use Resend code below.' : '. It is valid for 3 minutes.'}
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="sr-code" className={error ? 'text-destructive' : ''}>
          Verification code
        </Label>
        <Input
          ref={inputRef}
          id="sr-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="123456"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          aria-invalid={!!error}
          aria-describedby={error ? 'sr-code-error' : undefined}
          className="h-11 text-center text-xl tracking-[0.5em]"
        />
        {error ? (
          <p id="sr-code-error" className="text-xs text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <p className="min-h-4 text-xs text-gray-500" role="status" aria-live="polite">
          {info}
        </p>
      </div>

      <Button type="submit" disabled={busy || code.length !== 6} className="h-9 w-full bg-[#0f172a] text-white hover:bg-[#1e293b]">
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        Verify email
      </Button>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <button
          type="button"
          onClick={resend}
          disabled={busy || wait > 0}
          className="font-medium text-gray-900 underline disabled:cursor-not-allowed disabled:text-gray-400 disabled:no-underline"
        >
          {wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}
        </button>
        <Link href={loginHref} className="text-gray-500 hover:underline">
          Skip for now
        </Link>
      </div>
    </form>
  );
}
