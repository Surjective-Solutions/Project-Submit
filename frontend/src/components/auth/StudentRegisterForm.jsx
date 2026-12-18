'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { EMPTY_FORM } from '@/student-registration/constants';
import { passwordRules, unmetCount } from '@/student-registration/password';
import { registerStudentSelf } from '@/student-registration/selfRegister';
import { DOB_MESSAGE, buildPayload, formatPhoneInput, isOrdinaryLevel, normalizePhone, validate } from '@/student-registration/utils';

import AccountStep from './AccountStep';
import SchoolAddressStep from './SchoolAddressStep';
import StudentDetailsStep from './StudentDetailsStep';
import VerifyEmailStep from './VerifyEmailStep';
import { fieldId } from './RegisterFields';
import auth from './studentLogin.module.css';
import s from './studentRegister.module.css';

// Where the student signs in. Change this if the student login page lives somewhere else.
const LOGIN_ROUTE = '/login';

// The sign-up form. The fields, the rules and the password requirements are the ones the admin registration uses
// (src/student-registration), so a student can't get in with details an admin would be refused. Three steps, then the
// account is created and the student confirms their email with a 6-digit code.
//
//   1 About you + guardian    2 Address, school, exam, email, photo    3 Password + consents  ->  Verify your email

const STEP_FIELDS = {
  1: ['firstName', 'lastName', 'contactNumber', 'dateOfBirth', 'gender', 'guardianName', 'guardianContact'],
  2: ['address', 'city', 'postalCode', 'district', 'grade', 'stream', 'medium', 'examYear', 'school', 'email', 'nic', 'whatsappNumber'],
  3: ['password', 'confirmPassword', 'termsAccepted'],
};

// Which step a field is on, so a refusal from the server can take the student back to it.
const FIELD_STEP = Object.fromEntries(
  Object.entries(STEP_FIELDS).flatMap(([step, names]) => names.map((name) => [name, Number(step)]))
);
FIELD_STEP.photo = 2;

const STEP_TEXT = {
  1: ['About you', 'Tell us about yourself and your guardian'],
  2: ['Address and school', 'Where you live, and what you study'],
  3: ['Create your account', 'Set a secure password for your account'],
};

// The shared rules speak to an admin ("the student"); the student reads these instead.
const OWN_WORDS = {
  firstName: 'Enter your first name',
  lastName: 'Enter your last name',
  gender: 'Select your gender',
  address: (message) => message.replace('the full address', 'your full address'),
  city: 'Enter your city',
  district: 'Select your district',
  guardianName: "Enter your guardian's name",
  email: (message) => (message.startsWith('Enter the email') ? 'Enter your email address' : message),
  school: 'Enter your school name',
  grade: 'Select your grade',
  stream: 'Select your subject stream',
  medium: 'Select your medium',
  examYear: 'Select your exam year',
  dateOfBirth: (message) => (message === DOB_MESSAGE ? 'Check the date. You should be 10 to 30 years old.' : 'Enter your date of birth'),
};

function inOwnWords(errors) {
  const result = {};
  Object.entries(errors).forEach(([name, message]) => {
    const own = OWN_WORDS[name];
    result[name] = typeof own === 'function' ? own(message) : (own ?? message);
  });
  return result;
}

const PHONE_FIELDS = new Set(['contactNumber', 'guardianContact', 'whatsappNumber']);

export default function StudentRegisterForm() {
  const [step, setStep] = useState(1); // 1 | 2 | 3 | 'verify'
  const [form, setForm] = useState(EMPTY_FORM);
  const [sameWhatsapp, setSameWhatsapp] = useState(true);
  const [photo, setPhoto] = useState(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [marketing, setMarketing] = useState(false);
  const [terms, setTerms] = useState(false);
  const [tried, setTried] = useState({ 1: false, 2: false, 3: false }); // a step shows its errors after "Next" was pressed on it
  const [serverErrors, setServerErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(null); // what the server said when the account was made
  const [focusField, setFocusField] = useState(null);

  const headingRef = useRef(null);
  const firstRender = useRef(true);

  // The rules the admin registration uses, plus the ones only the password step has.
  const formErrors = useMemo(() => inOwnWords(validate(form, { sameWhatsapp })), [form, sameWhatsapp]);
  const rules = useMemo(
    () => passwordRules(password, { firstName: form.firstName, lastName: form.lastName, contactDigits: normalizePhone(form.contactNumber) }),
    [password, form.firstName, form.lastName, form.contactNumber]
  );
  const accountErrors = useMemo(() => {
    const errors = {};
    if (unmetCount(rules) > 0) errors.password = 'The password does not meet the requirements.';
    if (confirm !== password || !confirm) errors.confirmPassword = confirm ? "The two passwords don't match." : 'Confirm your password.';
    if (!terms) errors.termsAccepted = 'You must accept the Terms of Service and Privacy Policy.';
    return errors;
  }, [rules, password, confirm, terms]);

  const errors = useMemo(() => {
    const merged = {};
    [1, 2, 3].forEach((number) => {
      if (!tried[number]) return;
      STEP_FIELDS[number].forEach((name) => {
        const message = number === 3 ? accountErrors[name] : formErrors[name];
        if (message) merged[name] = message;
      });
    });
    return { ...merged, ...serverErrors };
  }, [tried, formErrors, accountErrors, serverErrors]);

  // a new step starts at the top, with its heading read out
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.closest('[data-auth-scroll]')?.scrollTo?.({ top: 0 }); // the right-hand side scrolls on a desktop
    window.scrollTo?.({ top: 0 }); // the page scrolls on a phone
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  // move focus to a field once its step is on screen
  useEffect(() => {
    if (!focusField) return;
    const el = document.getElementById(fieldId(focusField));
    if (el) {
      el.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
      el.focus({ preventScroll: true });
      setFocusField(null);
    }
  }, [focusField, step]);

  function clearServerError(name) {
    setServerErrors((current) => {
      if (!(name in current)) return current;
      const { [name]: removed, ...rest } = current; // eslint-disable-line no-unused-vars
      return rest;
    });
  }

  function change(name, rawValue) {
    let value = rawValue;
    if (PHONE_FIELDS.has(name)) value = formatPhoneInput(rawValue);
    else if (name === 'postalCode') value = rawValue.replace(/\D/g, '').slice(0, 5); // digits only
    setForm((current) => {
      const next = { ...current, [name]: value };
      // an O/L grade has no stream
      if (name === 'grade' && isOrdinaryLevel(value)) next.stream = '';
      return next;
    });
    clearServerError(name);
  }

  function changePhoto(file) {
    setPhoto(file);
    clearServerError('photo');
  }

  function changeSameWhatsapp(checked) {
    setSameWhatsapp(checked);
    if (checked) setForm((current) => ({ ...current, whatsappNumber: '' }));
    clearServerError('whatsappNumber');
  }

  function changePassword(value) {
    setPassword(value);
    clearServerError('password');
  }

  function changeConfirm(value) {
    setConfirm(value);
    clearServerError('confirmPassword');
  }

  function changeTerms(checked) {
    setTerms(checked);
    clearServerError('termsAccepted');
  }

  function stepErrors(number) {
    const source = number === 3 ? accountErrors : formErrors;
    return STEP_FIELDS[number].filter((name) => source[name]);
  }

  function next() {
    setTried((current) => ({ ...current, [step]: true }));
    const invalid = stepErrors(step);
    if (invalid.length > 0) {
      setFocusField(invalid[0]);
      return;
    }
    setStep(step + 1);
  }

  function back() {
    setStep(step - 1);
  }

  async function createAccount(e) {
    e.preventDefault();
    if (submitting) return;
    setTried({ 1: true, 2: true, 3: true });

    // the earlier steps were checked on the way here, but check again in case something was edited
    const bad = [1, 2, 3].find((number) => stepErrors(number).length > 0);
    if (bad) {
      setStep(bad);
      setFocusField(stepErrors(bad)[0]);
      return;
    }

    setSubmitting(true);
    try {
      const result = await registerStudentSelf(
        { ...buildPayload(form, { sameWhatsapp }), password, confirmPassword: confirm, marketingConsent: marketing, termsAccepted: terms },
        photo
      );

      if (!result?.isSuccess) {
        const target = FIELD_STEP[result?.field];
        if (target) {
          setServerErrors({ [result.field]: result.message });
          setStep(target);
          setFocusField(result.field);
        } else {
          toast.error(result?.message || 'Could not create your account. Please try again.');
        }
        return;
      }

      setCreated({
        email: form.email.trim(),
        studentId: result.studentId,
        codeSent: result.codeSent !== false,
        wait: result.resendInSeconds ?? 60,
        note: result.message,
      });
      // the password is not kept once the account exists
      setPassword('');
      setConfirm('');
      setStep('verify');
    } catch (err) {
      toast.error(err?.message || 'Could not create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (step === 'verify' && created) {
    return (
      <VerifyEmailStep
        email={created.email}
        studentId={created.studentId}
        codeSent={created.codeSent}
        initialWait={created.wait}
        initialNote={created.codeSent ? '' : created.note}
        loginHref={LOGIN_ROUTE}
      />
    );
  }

  const [title, subtitle] = STEP_TEXT[step];
  const isLast = step === 3;

  return (
    <div className={s.body}>
      <div className={s.progress}>
        <span className={s.stepLabel}>Step {step} of 3</span>
        <div className={s.segments} aria-hidden="true">
          {[1, 2, 3].map((number) => (
            <span key={number} className={`${s.segment} ${number <= step ? s.segmentOn : ''}`} />
          ))}
        </div>
      </div>
      <h2 ref={headingRef} tabIndex={-1} className={`${auth.display} ${auth.title} ${s.heading}`}>
        {title}
      </h2>
      <p className={auth.subtitle}>{subtitle}</p>

      <form onSubmit={isLast ? createAccount : (e) => { e.preventDefault(); next(); }} noValidate className={s.form}>
        {step === 1 ? <StudentDetailsStep form={form} errors={errors} onChange={change} /> : null}
        {step === 2 ? (
          <SchoolAddressStep
            form={form}
            errors={errors}
            sameWhatsapp={sameWhatsapp}
            onSameWhatsapp={changeSameWhatsapp}
            photo={photo}
            onPhoto={changePhoto}
            onChange={change}
          />
        ) : null}
        {step === 3 ? (
          <AccountStep
            password={password}
            confirm={confirm}
            rules={rules}
            marketing={marketing}
            terms={terms}
            errors={errors}
            showRules={tried[3]}
            onPassword={changePassword}
            onConfirm={changeConfirm}
            onMarketing={setMarketing}
            onTerms={changeTerms}
          />
        ) : null}

        <div className={s.actions}>
          {step > 1 ? (
            <button type="button" className={s.btnGhost} onClick={back} disabled={submitting}>
              Back
            </button>
          ) : null}
          <button type="submit" className={auth.btn} disabled={submitting} aria-busy={submitting || undefined}>
            {submitting ? (
              <>
                <Loader2 className={auth.spin} aria-hidden="true" />
                Creating account…
              </>
            ) : (
              <>
                {isLast ? 'Create account' : 'Next'}
                <ArrowRight className={auth.arrow} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>

      <div className={s.footer}>
        <p className={auth.register} style={{ marginTop: 0 }}>
          Already have an account?{' '}
          <Link href={LOGIN_ROUTE} className={auth.link}>
            Sign in
          </Link>
        </p>
        <p className={auth.instructor}>
          Are you an instructor?{' '}
          <Link href="/instructor/register" className={auth.link}>
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}
