'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CreditCard } from 'lucide-react';
import adminStyles from '@/components/admin/study-packs/study-packs.module.css';
import { brandOf, formatCardNumber, formatExpiry, onlyDigits, validateCard } from '@/study-packs/cardUtils';
import styles from './studentStudyPacks.module.css';

const EMPTY = { number: '', name: '', expiry: '', cvv: '' };
const ORDER = ['number', 'name', 'expiry', 'cvv'];

// The dialog that asks for the card details. `onPay(card)` resolves when the payment went through (the caller then
// closes this dialog) and throws an Error with a message to show when it did not. `onCancel` closes the dialog.
// The details live only in this component and are gone when it closes.
export default function CardPaymentDialog({ packName, price, onPay, onCancel }) {
  const dialogRef = useRef(null);
  const fieldRefs = useRef({});
  const [values, setValues] = useState(EMPTY);
  const [touched, setTouched] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const brand = brandOf(onlyDigits(values.number));
  const errors = validateCard(values);
  const shown = (field) => (touched[field] ? errors[field] : undefined);

  // focus the first field, give the focus back to whatever opened the dialog on close, and keep Tab inside it
  useEffect(() => {
    const opener = document.activeElement;
    fieldRefs.current.number?.focus();
    return () => {
      if (opener instanceof HTMLElement && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape' && !busy) {
        e.stopPropagation();
        onCancel();
        return;
      }
      if (e.key !== 'Tab') return;
      const focusable = [...dialogRef.current.querySelectorAll('button, input')].filter((el) => !el.disabled);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [onCancel, busy]);

  function change(field, next) {
    setError('');
    setValues((prev) => ({ ...prev, [field]: next }));
  }

  async function submit(e) {
    e.preventDefault();
    const problems = validateCard(values);
    const firstBad = ORDER.find((field) => problems[field]);
    if (firstBad) {
      setTouched({ number: true, name: true, expiry: true, cvv: true });
      fieldRefs.current[firstBad]?.focus();
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onPay({ number: onlyDigits(values.number), name: values.name.trim(), expiry: values.expiry, cvv: values.cvv });
    } catch (err) {
      setError(err?.message || 'The payment did not go through. Please try again.');
      setBusy(false);
    }
  }

  const field = (id, label, input, hint) => (
    <div className={adminStyles.field}>
      <label className={adminStyles.label} htmlFor={`card-${id}`}>
        {label}
      </label>
      {input}
      {shown(id) ? (
        <p className={adminStyles.errorText} id={`card-${id}-error`}>
          {shown(id)}
        </p>
      ) : hint ? (
        <p className={adminStyles.hint}>{hint}</p>
      ) : null}
    </div>
  );

  const inputProps = (id) => ({
    id: `card-${id}`,
    ref: (el) => {
      fieldRefs.current[id] = el;
    },
    value: values[id],
    disabled: busy,
    className: `${adminStyles.input} ${shown(id) ? adminStyles.inputInvalid : ''}`,
    'aria-invalid': shown(id) ? 'true' : undefined,
    'aria-describedby': shown(id) ? `card-${id}-error` : undefined,
    onBlur: () => setTouched((prev) => ({ ...prev, [id]: true })),
  });

  return createPortal(
    <>
      <div className={styles.cardOverlay} aria-hidden="true" />
      <div className={styles.cardWrap}>
        <form ref={dialogRef} className={styles.cardDialog} role="dialog" aria-modal="true" aria-labelledby="card-dialog-title" onSubmit={submit} noValidate>
          <div className={styles.cardHead}>
            <span className={styles.methodIcon} aria-hidden="true">
              <CreditCard size={20} />
            </span>
            <div>
              <h2 className={styles.cardTitle} id="card-dialog-title">
                Pay by card
              </h2>
              <p className={styles.cardSub}>
                {packName} · <strong>{price}</strong>
              </p>
            </div>
          </div>

          {field(
            'number',
            'Card number',
            <div className={styles.numberWrap}>
              <input
                {...inputProps('number')}
                type="text"
                name="cardnumber"
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="1234 5678 9012 3456"
                maxLength={23}
                onChange={(e) => change('number', formatCardNumber(e.target.value))}
              />
              {brand ? <span className={styles.brand}>{brand}</span> : null}
            </div>
          )}

          {field(
            'name',
            'Name on card',
            <input {...inputProps('name')} type="text" name="ccname" autoComplete="cc-name" placeholder="As printed on the card" maxLength={60} onChange={(e) => change('name', e.target.value)} />
          )}

          <div className={styles.cardRow}>
            {field(
              'expiry',
              'Expiry date',
              <input
                {...inputProps('expiry')}
                type="text"
                name="cc-exp"
                inputMode="numeric"
                autoComplete="cc-exp"
                placeholder="MM/YY"
                maxLength={5}
                onChange={(e) => change('expiry', formatExpiry(e.target.value))}
              />
            )}
            {field(
              'cvv',
              'Security code',
              <input
                {...inputProps('cvv')}
                type="password"
                name="cvc"
                inputMode="numeric"
                autoComplete="cc-csc"
                placeholder={brand === 'Amex' ? '4 digits' : '3 digits'}
                maxLength={4}
                onChange={(e) => change('cvv', onlyDigits(e.target.value, 4))}
              />
            )}
          </div>

          {error ? (
            <p className={styles.inlineError} role="alert">
              {error}
            </p>
          ) : null}

          <div className={styles.cardActions}>
            <button type="button" className={`${adminStyles.neutralButton} ${styles.touchButton}`} onClick={onCancel} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className={`${adminStyles.primaryButton} ${styles.buyButton}`} disabled={busy}>
              {busy ? 'Processing…' : `Pay ${price}`}
            </button>
          </div>
        </form>
      </div>
    </>,
    document.body
  );
}
