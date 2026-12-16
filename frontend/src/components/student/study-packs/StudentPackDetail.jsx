'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CreditCard, Landmark, Lock, Play, Upload } from 'lucide-react';
import adminStyles from '@/components/admin/study-packs/study-packs.module.css';
import '@/components/admin/study-packs/PackDetail.css';
import { SLIP_RULES, referenceFor } from '@/study-packs/paymentConfig';
import { coverTint, formatDuration, formatLkr, sessionsLabel, validityLabel } from '@/study-packs/utils';
import { formatDate, packState, slipError } from '@/study-packs/studentUtils';
import BankAccounts from './BankAccounts';
import CardPaymentDialog from './CardPaymentDialog';
import styles from './studentStudyPacks.module.css';

// The view a pack card grows into (same look as the admin / teacher detail view): cover, facts, the sessions, and the
// Buy button. Buy asks how the student wants to pay:
//   Pay by card    -> opens the card details dialog, then onPayOnline(pack, card)
//   Bank transfer  -> shows the bank details and asks for the payment slip, then onBankTransfer(pack, { slip, reference })
// Both resolve when done and throw an Error with a message to show when they fail.
export default function StudentPackDetail({ pack, onClose, onPayOnline, onBankTransfer }) {
  const closeRef = useRef(null);
  const panelRef = useRef(null);
  const [step, setStep] = useState('view'); // 'view' | 'method' | 'bank'
  const [busy, setBusy] = useState(''); // '' | 'bank'
  const [cardOpen, setCardOpen] = useState(false); // the card details dialog
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [slip, setSlip] = useState(null);
  const [slipProblem, setSlipProblem] = useState('');

  const state = packState(pack);
  const tint = coverTint(pack.subject);
  const hasCover = Boolean(pack.coverUrl);
  const ink = hasCover ? '#fff' : tint.ink;
  const price = formatLkr(pack.price);
  const reference = referenceFor(pack);

  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus({ preventScroll: true });
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
      if (opener instanceof HTMLElement && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, []);

  const busyNow = busy !== '';
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape' && !busyNow && !cardOpen) onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, busyNow, cardOpen]);

  // when the payment panel changes, bring it into view and move the focus into it, so everyone follows along
  useEffect(() => {
    const panel = panelRef.current;
    if (step === 'view' || !panel) return;
    panel.focus({ preventScroll: true });
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    panel.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  }, [step]);

  function goTo(next) {
    setError('');
    setSlipProblem('');
    setStep(next);
  }

  // Called by the card dialog; throws when the payment fails so the dialog can show the message.
  async function payByCard(card) {
    await onPayOnline(pack, card);
    setCardOpen(false);
    setStep('view');
    setNote('Payment received. You can watch every session in this pack now.');
  }

  function pickSlip(e) {
    const file = e.target.files?.[0] ?? null;
    setError('');
    if (!file) {
      setSlip(null);
      setSlipProblem('');
      return;
    }
    const problem = slipError(file, SLIP_RULES);
    setSlipProblem(problem);
    setSlip(problem ? null : file);
  }

  async function sendSlip() {
    if (!slip) return;
    setBusy('bank');
    setError('');
    try {
      await onBankTransfer(pack, { slip, reference });
      setStep('view');
      setSlip(null);
      setNote('Your payment slip was sent.');
    } catch (err) {
      setError(err?.message || 'Could not send your payment slip. Please try again.');
    } finally {
      setBusy('');
    }
  }

  const facts = [
    ['Subject', pack.subject || '—'],
    ['Teacher', pack.teacherName || '—'],
    ['Price', price],
    [
      'Access',
      state === 'active'
        ? `Until ${formatDate(pack.expiresAt)}`
        : state === 'expired'
          ? `Ended ${formatDate(pack.expiresAt)}`
          : validityLabel(pack.validity, pack.customDays),
    ],
    ['Sessions', sessionsLabel(pack.sessions, pack.totalDuration)],
  ];

  const canBuy = state === 'available' || state === 'expired' || state === 'rejected';

  return createPortal(
    <>
      <div className="pd-overlay" onClick={busyNow ? undefined : onClose} aria-hidden="true" style={{ viewTransitionName: 'pack-overlay' }} />
      <div className="pd-wrap" inert={cardOpen}>
        <article
          className="pd-card"
          role="dialog"
          aria-modal="true"
          aria-label={pack.name}
          style={{ viewTransitionName: `pack-${pack.id}`, viewTransitionClass: 'pack-vt pack-vt-top' }}
        >
          <header className="pd-hero" style={{ background: hasCover ? '#1c2554' : tint.bg, color: ink }}>
            {hasCover ? <img className="pd-cover" src={pack.coverUrl} alt="" /> : null}
            {hasCover ? <span className="pd-shade" aria-hidden="true" /> : null}
            <button ref={closeRef} type="button" className="pd-close" aria-label="Close" onClick={onClose}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <div className="pd-title">
              <span className="pd-kicker">{pack.grade || 'Study pack'}</span>
              <h2>{pack.name}</h2>
              {state === 'active' ? <span className="pd-status pd-live">Purchased</span> : null}
              {state === 'expired' ? <span className="pd-status">Access ended</span> : null}
              {state === 'pending' ? <span className="pd-status">Payment pending</span> : null}
              {state === 'rejected' ? <span className="pd-status">Payment rejected</span> : null}
            </div>
          </header>

          <div className="pd-body">
            {state === 'active' ? (
              <p className={styles.banner}>You have access to every session until {formatDate(pack.expiresAt)}.</p>
            ) : null}
            {state === 'expired' ? (
              <p className={`${styles.banner} ${styles.bannerExpired}`}>
                Your access ended on {formatDate(pack.expiresAt)}. Buy the pack again to keep watching.
              </p>
            ) : null}
            {state === 'rejected' ? (
              <div className={`${styles.banner} ${styles.bannerRejected}`} role="alert">
                <p className={styles.bannerTitle}>Your last payment slip was rejected.</p>
                <p className={styles.bannerReason}>
                  {pack.rejectionReason ? `Reason: ${pack.rejectionReason}` : 'No reason was given.'}
                </p>
                <p className={styles.bannerReason}>Try uploading the slip again.</p>
              </div>
            ) : null}
            {state === 'pending' ? (
              <p className={`${styles.banner} ${styles.bannerExpired}`}>
                Your bank transfer slip was sent. This pack unlocks as soon as the payment is approved.
              </p>
            ) : null}

            <dl className="pd-facts">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>

            {pack.description ? <p className="pd-desc">{pack.description}</p> : null}

            <h3 className="pd-h">Sessions</h3>
            {pack.items.length === 0 ? (
              <p className="pd-empty">No recordings in this pack yet.</p>
            ) : (
              <ol className="pd-sessions">
                {pack.items.map((item) => (
                  <li key={item.recordingCode}>
                    <span className="pd-num">{item.order}</span>
                    <span className="pd-session-title">{item.title}</span>
                    {item.recording?.durationMins ? (
                      <span className="pd-session-meta">{formatDuration(item.recording.durationMins)}</span>
                    ) : null}
                    {state === 'active' ? (
                      <button
                        type="button"
                        className={styles.playButton}
                        aria-label={`Watch ${item.title}`}
                        onClick={() => setNote('Video playback is not available yet. It will open here once it is connected.')}
                      >
                        <Play size={14} aria-hidden="true" />
                      </button>
                    ) : (
                      <span className={styles.lock}>
                        <Lock size={14} aria-hidden="true" />
                        <span className={adminStyles.srOnly}>Locked until you buy this pack</span>
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            )}

            <p className={styles.note} role="status" aria-live="polite">
              {note}
            </p>

            {canBuy && step === 'method' ? (
              <div className={styles.payBox} ref={panelRef} tabIndex={-1} role="group" aria-labelledby="pay-title">
                <h3 className={styles.payTitle} id="pay-title">
                  How would you like to pay {price}?
                </h3>
                <div className={styles.methodGrid}>
                  <button type="button" className={styles.method} onClick={() => setCardOpen(true)} disabled={busyNow}>
                    <span className={styles.methodIcon} aria-hidden="true">
                      <CreditCard size={20} />
                    </span>
                    <span className={styles.methodText}>
                      <span className={styles.methodName}>Pay by card</span>
                      <span className={styles.methodSub}>Debit or credit card. Unlocks right away.</span>
                    </span>
                  </button>
                  <button type="button" className={styles.method} onClick={() => goTo('bank')} disabled={busyNow}>
                    <span className={styles.methodIcon} aria-hidden="true">
                      <Landmark size={20} />
                    </span>
                    <span className={styles.methodText}>
                      <span className={styles.methodName}>Bank transfer</span>
                      <span className={styles.methodSub}>Pay at the bank or in your bank app, then upload the slip. Unlocks once it is approved.</span>
                    </span>
                  </button>
                </div>
                {error ? (
                  <p className={styles.inlineError} role="alert">
                    {error}
                  </p>
                ) : null}
                <div className="pd-actions">
                  <button type="button" className={`${adminStyles.neutralButton} ${styles.touchButton}`} onClick={() => goTo('view')} disabled={busyNow}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : null}

            {canBuy && step === 'bank' ? (
              <div className={styles.payBox} ref={panelRef} tabIndex={-1} role="group" aria-labelledby="pay-title">
                <h3 className={styles.payTitle} id="pay-title">
                  Pay {price} by bank transfer
                </h3>
                <p className={styles.payHint}>Transfer the amount to either account.</p>
                <BankAccounts />
                <dl className={styles.bankList}>
                  <div>
                    <dt>Amount</dt>
                    <dd>{price}</dd>
                  </div>
                  <div>
                    <dt>Reference</dt>
                    <dd className={styles.reference}>{reference}</dd>
                  </div>
                </dl>
                <p className={styles.payHint}>Write the reference in the bank’s remarks box so we can match your payment to this pack.</p>

                <div className={styles.slipRow}>
                  <label className={styles.slipPick}>
                    <input type="file" className={adminStyles.srOnly} accept="image/jpeg,image/png,image/webp,application/pdf" onChange={pickSlip} disabled={busyNow} />
                    <Upload size={16} aria-hidden="true" />
                    {slip ? 'Change slip' : 'Upload payment slip'}
                  </label>
                  <span className={styles.slipName}>{slip ? slip.name : 'A photo or PDF, up to 5 MB'}</span>
                </div>
                {slipProblem ? (
                  <p className={styles.inlineError} role="alert">
                    {slipProblem}
                  </p>
                ) : null}
                {error ? (
                  <p className={styles.inlineError} role="alert">
                    {error}
                  </p>
                ) : null}

                <div className="pd-actions">
                  <button type="button" className={`${adminStyles.neutralButton} ${styles.touchButton}`} onClick={() => goTo('method')} disabled={busyNow}>
                    Back
                  </button>
                  <button type="button" className={`${adminStyles.primaryButton} ${styles.buyButton}`} onClick={sendSlip} disabled={!slip || busyNow}>
                    {busy === 'bank' ? 'Sending…' : 'Send payment slip'}
                  </button>
                </div>
              </div>
            ) : null}

            {step === 'view' || !canBuy ? (
              <div className="pd-actions">
                <button type="button" className={`${adminStyles.neutralButton} ${styles.touchButton}`} onClick={onClose}>
                  Close
                </button>
                {canBuy ? (
                  <button
                    type="button"
                    className={`${adminStyles.primaryButton} ${styles.buyButton}`}
                    onClick={() => {
                      setNote('');
                      goTo('method');
                    }}
                  >
                    {state === 'expired' ? `Buy again · ${price}` : state === 'rejected' ? `Pay again · ${price}` : `Buy · ${price}`}
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </article>
      </div>
      {cardOpen ? (
        <CardPaymentDialog packName={pack.name} price={price} onPay={payByCard} onCancel={() => setCardOpen(false)} />
      ) : null}
    </>,
    document.body
  );
}
