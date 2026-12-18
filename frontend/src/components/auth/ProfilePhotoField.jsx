'use client';

import { useEffect, useRef, useState } from 'react';
import { Upload, UserCircle, X } from 'lucide-react';
import { checkPhotoFile } from '@/student-registration/utils';
import auth from './studentLogin.module.css';
import s from './studentRegister.module.css';

// The optional profile photo. `photo` is the chosen File (or null); onChange gets the File, or null when removed.
// A file that isn't a JPG, PNG or WebP image, or is over 2 MB, is refused here with a message; `error` is the
// server's message when it refused the photo.
export default function ProfilePhotoField({ photo, onChange, error }) {
  const inputRef = useRef(null);
  const [problem, setProblem] = useState('');
  const [preview, setPreview] = useState('');

  useEffect(() => {
    if (!photo) {
      setPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function pick(e) {
    const file = e.target.files?.[0] ?? null;
    e.target.value = ''; // so choosing the same file again still fires
    if (!file) return;
    const message = checkPhotoFile(file);
    setProblem(message);
    if (!message) onChange(file);
  }

  return (
    <div className={s.photo}>
      <label htmlFor="sr-photo" className={auth.label}>
        Profile photo (optional)
      </label>
      <div className={s.photoRow}>
        <div className={s.avatar}>
          {preview ? <img src={preview} alt="Your photo" /> : <UserCircle size={40} aria-hidden="true" />}
        </div>
        <input
          ref={inputRef}
          id="sr-photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className={s.visuallyHidden}
          onChange={pick}
        />
        <div className={s.photoButtons}>
          <button type="button" className={s.btnSmall} onClick={() => inputRef.current?.click()}>
            <Upload size={14} aria-hidden="true" />
            {photo ? 'Change' : 'Upload'}
          </button>
          {photo ? (
            <button
              type="button"
              className={`${s.btnSmall} ${s.btnSmallQuiet}`}
              onClick={() => {
                setProblem('');
                onChange(null);
              }}
            >
              <X size={14} aria-hidden="true" />
              Remove
            </button>
          ) : null}
        </div>
      </div>
      <p className={s.hint}>JPG, PNG or WebP, up to 2 MB.</p>
      {problem || error ? (
        <p className={s.error} role="alert">
          {problem || error}
        </p>
      ) : null}
    </div>
  );
}
