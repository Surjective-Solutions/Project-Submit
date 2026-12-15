'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, User } from 'lucide-react';
import { toast } from 'sonner';

import { studentLoginSchema } from '@/lib/validations/student';
import { studentLogin, verifyStudentDevice } from '@/lib/api-client';
import {
  consumeSessionExpiredFlag,
  consumeAccountDeactivatedFlag,
  getUserSeq,
  getDeviceId,
  saveDeviceId,
  canStoreDeviceId,
} from '@/lib/auth';
import styles from './studentLogin.module.css';

// "Remember" keeps only the email / contact number for next time. The login itself stays per-tab
// (sessionStorage), so closing the tab still signs the student out.
const REMEMBER_KEY = 'syzygy.student.identifier';

function readRemembered() {
  try {
    return localStorage.getItem(REMEMBER_KEY) ?? '';
  } catch {
    return '';
  }
}

function writeRemembered(identifier, remember) {
  try {
    if (remember) localStorage.setItem(REMEMBER_KEY, identifier);
    else localStorage.removeItem(REMEMBER_KEY);
  } catch {
    // storage blocked: nothing to remember, and nothing to tell the student
  }
}

export default function StudentLoginForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [remember, setRemember] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(studentLoginSchema),
    defaultValues: { identifier: '', password: '' },
  });

  useEffect(() => {
    if (consumeSessionExpiredFlag()) {
      toast.error('Session expired. Please log in again.');
    }
    if (consumeAccountDeactivatedFlag()) {
      toast.error('Your account has been disabled. Please contact the institute.');
    }
    const saved = readRemembered();
    if (saved) {
      setValue('identifier', saved);
      setRemember(true);
    }
  }, [setValue]);

  async function onSubmit(data) {
    setIsLoading(true);
    try {
      const result = await studentLogin(data.identifier, data.password);
      if (result.isSuccess) {
        // the device check is a protected call, so the token has to be stored first
        sessionStorage.setItem('token', result.token);
        sessionStorage.setItem('role', result.role);

        // On first login (or the first one after an admin re-activates a blocked account) the
        // backend generates a new device id for this browser to keep; later logins send it back.
        const userSeq = getUserSeq();
        if (result.isFirstLogin && !canStoreDeviceId()) {
          sessionStorage.removeItem('token');
          sessionStorage.removeItem('role');
          toast.error("This browser is blocking site storage, so it can't be registered as your device.");
          return;
        }

        const deviceCheck = await verifyStudentDevice(result.isFirstLogin ? null : getDeviceId(userSeq));
        if (!deviceCheck.isSuccess) {
          sessionStorage.removeItem('token');
          sessionStorage.removeItem('role');
          toast.error(deviceCheck.message ?? 'This device is not allowed for this account.');
          return;
        }
        if (deviceCheck.deviceId) {
          saveDeviceId(userSeq, deviceCheck.deviceId);
        }
        // the login token only allowed the device check; this one carries the session id
        sessionStorage.setItem('token', deviceCheck.token);

        writeRemembered(data.identifier, remember);
        toast.success(result.message ?? 'Logged in successfully');
        router.push('/student/dashboard/overview');
      } else {
        toast.error(result.message ?? 'Invalid credentials');
      }
    } catch {
      // don't leave a token behind if it was the device check that failed
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('role');
      toast.error('Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className={styles.form}>
      {/* Email / contact number */}
      <div>
        <div className={styles.fieldHead}>
          <label htmlFor="identifier" className={styles.label}>
            Email or contact number
          </label>
        </div>
        <div className={styles.control}>
          <User className={styles.icon} aria-hidden="true" />
          <input
            id="identifier"
            autoComplete="username"
            placeholder="name@example.com or +94XXXXXXXXX"
            aria-invalid={!!errors.identifier}
            aria-describedby={errors.identifier ? 'identifier-error' : undefined}
            className={`${styles.input} ${errors.identifier ? styles.inputError : ''}`}
            {...register('identifier')}
          />
        </div>
        {errors.identifier && (
          <p id="identifier-error" className={styles.error} role="alert">
            {errors.identifier.message}
          </p>
        )}
      </div>

      {/* Password */}
      <div>
        <div className={styles.fieldHead}>
          <label htmlFor="password" className={styles.label}>
            Password
          </label>
          <Link href="/forgot-password" className={styles.forgot}>
            Forgot password?
          </Link>
        </div>
        <div className={styles.control}>
          <Lock className={styles.icon} aria-hidden="true" />
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? 'password-error' : undefined}
            className={`${styles.input} ${styles.inputPassword} ${errors.password ? styles.inputError : ''}`}
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className={styles.eye}
          >
            {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
          </button>
        </div>
        {errors.password && (
          <p id="password-error" className={styles.error} role="alert">
            {errors.password.message}
          </p>
        )}
      </div>

      {/* Remember */}
      <label className={styles.check}>
        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        Remember me
      </label>

      {/* Submit */}
      <button type="submit" className={styles.btn} disabled={isLoading}>
        {isLoading ? (
          <>
            <Loader2 className={styles.spin} aria-hidden="true" />
            Signing in…
          </>
        ) : (
          <>
            Sign in
            <ArrowRight className={styles.arrow} aria-hidden="true" />
          </>
        )}
      </button>

      <div>
        <p className={styles.register} style={{ marginTop: 0 }}>
          New to Syzygy?{' '}
          <Link href="/register" className={styles.link}>
            Register for a class
          </Link>
        </p>
        <p className={styles.instructor}>
          Are you an instructor?{' '}
          <Link href="/instructor/login" className={styles.link}>
            Login here
          </Link>
        </p>
      </div>
    </form>
  );
}
