'use client';

import { useEffect, useRef, useState } from 'react';
import { Upload, UserCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { checkPhotoFile } from '@/student-registration/utils';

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
    <div className="space-y-2">
      <Label htmlFor="sr-photo">Profile photo (optional)</Label>
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100">
          {preview ? (
            <img src={preview} alt="Your photo" className="h-full w-full object-cover" />
          ) : (
            <UserCircle className="h-10 w-10 text-gray-300" aria-hidden="true" />
          )}
        </div>
        <input
          ref={inputRef}
          id="sr-photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={pick}
        />
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => inputRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            {photo ? 'Change' : 'Upload'}
          </Button>
          {photo ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="gap-1.5"
              onClick={() => {
                setProblem('');
                onChange(null);
              }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </Button>
          ) : null}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">JPG, PNG or WebP, up to 2 MB.</p>
      {problem || error ? (
        <p className="text-xs text-destructive" role="alert">
          {problem || error}
        </p>
      ) : null}
    </div>
  );
}
