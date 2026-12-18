'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Loader2, MailCheck } from 'lucide-react';
import { resendStudentEmailCode, verifyStudentEmail } from '@/student-registration/selfRegister';
import auth from './studentLogin.module.css';
import s from './studentRegister.module.css';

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
      <div className={`${s.body} ${s.done}`}>
        <span className={s.doneIcon}>
          <MailCheck size={28} aria-hidden="true" />
        </span>
        <div>
          <h2 ref={headingRef} tabIndex={-1} className={`${auth.display} ${auth.title} ${s.heading}`}>
            You&apos;re all set
          </h2>
          <p className={s.doneText}>Your email is verified and your account is ready.</p>
        </div>
        {studentId ? (
          <p className={s.idBox}>
            Your student ID is <strong>{studentId}</strong>
          </p>
        ) : null}
        <Link href={loginHref} className={`${auth.btn} ${s.linkBtn}`}>
          Sign in
          <ArrowRight className={auth.arrow} aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className={`${s.body} ${s.verify}`}>
      <div>
        <p className={s.stepLabel} style={{ marginBottom: '0.9rem' }}>
          Account created
        </p>
        <h2 ref={headingRef} tabIndex={-1} className={`${auth.display} ${auth.title} ${s.heading}`}>
          Verify your email
        </h2>
        <p className={s.verifyIntro}>
          {codeSent === false ? <>We could not email a code to </> : <>We sent a 6-digit code to </>}
          <strong>{email}</strong>
          {codeSent === false ? '. Use Resend code below.' : '. It is valid for 3 minutes.'}
        </p>
      </div>

      <div className={s.field}>
        <label htmlFor="sr-code" className={`${auth.label} ${error ? s.labelError : ''}`}>
          Verification code
        </label>
        <input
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
          className={`${s.input} ${s.codeInput} ${error ? s.inputError : ''}`}
        />
        {error ? (
          <p id="sr-code-error" className={s.error} role="alert">
            {error}
          </p>
        ) : null}
        <p className={s.status} role="status" aria-live="polite">
          {info}
        </p>
      </div>

      <button type="submit" disabled={busy || code.length !== 6} className={`${auth.btn} ${!busy && code.length !== 6 ? s.btnIdle : ''}`}>
        {busy ? (
          <>
            <Loader2 className={auth.spin} aria-hidden="true" />
            Verifying…
          </>
        ) : (
          <>
            Verify email
            <ArrowRight className={auth.arrow} aria-hidden="true" />
          </>
        )}
      </button>

      <div className={s.verifyLinks}>
        <button type="button" onClick={resend} disabled={busy || wait > 0} className={s.textBtn}>
          {wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}
        </button>
        <Link href={loginHref} className={s.quietLink}>
          Skip for now
        </Link>
      </div>
    </form>
  );
}
