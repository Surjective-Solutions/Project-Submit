'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { CheckCircle2 } from 'lucide-react';
import adminStyles from '@/components/admin/study-packs/study-packs.module.css';
import '@/components/admin/study-packs/PackDetail.css';
import { getPacks, payOnline, submitBankTransfer } from '@/study-packs/studentApi';
import { formatDate, isMine } from '@/study-packs/studentUtils';
import StudentPackCard from './StudentPackCard';
import StudentPackDetail from './StudentPackDetail';
import StudentPackFilters from './StudentPackFilters';
import styles from './studentStudyPacks.module.css';

const TOAST_MS = 6000;

// A pack card growing into its detail view (same morph as the admin and teacher pages), or a plain change when the
// browser has no View Transitions or the person asked for reduced motion.
function morph(update) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (typeof document.startViewTransition === 'function' && !reduce) {
    document.startViewTransition(() => flushSync(update));
  } else {
    update();
  }
}

export default function StudentStudyPacksPage() {
  const [packs, setPacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState('browse'); // 'browse' | 'mine'
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('');
  const [detailId, setDetailId] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getPacks()
      .then((loaded) => {
        if (!cancelled) setPacks(loaded);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err?.message || 'Could not load study packs.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const counts = useMemo(() => ({ browse: packs.length, mine: packs.filter(isMine).length }), [packs]);
  const subjects = useMemo(() => [...new Set(packs.map((p) => p.subject).filter(Boolean))].sort(), [packs]);

  const visiblePacks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return packs.filter((pack) => {
      if (tab === 'mine' && !isMine(pack)) return false;
      if (subject && pack.subject !== subject) return false;
      if (!query) return true;
      return pack.name.toLowerCase().includes(query) || pack.teacherName.toLowerCase().includes(query);
    });
  }, [packs, tab, subject, search]);

  const detailPack = packs.find((p) => p.id === detailId) ?? null;
  const filtersActive = subject !== '' || search.trim() !== '';

  const openDetail = (pack) => morph(() => setDetailId(pack.id));
  const closeDetail = useCallback(() => morph(() => setDetailId(null)), []);

  const replacePack = (updated) => setPacks((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));

  // Both throw when they fail, so the detail view can show the message.
  async function handlePayOnline(pack, card) {
    const bought = await payOnline(pack.id, card);
    replacePack(bought);
    setToast({ id: Date.now(), message: `“${bought.name}” is yours until ${formatDate(bought.expiresAt)}.` });
  }

  async function handleBankTransfer(pack, details) {
    const updated = await submitBankTransfer(pack.id, details);
    replacePack(updated);
    setToast({ id: Date.now(), message: `Payment slip sent for “${updated.name}”. It unlocks once the payment is approved.` });
  }

  let listContent;
  if (loading) {
    listContent = <div className={adminStyles.emptyBox}>Loading study packs…</div>;
  } else if (loadError) {
    listContent = <div className={adminStyles.emptyBox}>{loadError}</div>;
  } else if (visiblePacks.length === 0) {
    listContent =
      tab === 'mine' && !filtersActive ? (
        <div className={adminStyles.emptyBox}>
          You haven’t bought any study packs yet.{' '}
          <button type="button" className={styles.linkButton} onClick={() => setTab('browse')}>
            Browse study packs
          </button>
        </div>
      ) : (
        <div className={adminStyles.emptyBox}>
          {filtersActive ? 'No study packs match these filters.' : 'No study packs are available right now.'}
        </div>
      );
  } else {
    listContent = (
      <div className={adminStyles.grid}>
        {visiblePacks.map((pack) => (
          <div
            key={pack.id}
            className="pack-slot"
            // the open card gives its name to the detail view, so the two can morph into each other
            style={detailId === pack.id ? undefined : { viewTransitionName: `pack-${pack.id}`, viewTransitionClass: 'pack-vt' }}
          >
            <StudentPackCard pack={pack} onOpen={openDetail} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={adminStyles.page}>
      <div className={adminStyles.headerRow}>
        <div className={adminStyles.headerText}>
          <h1 className={adminStyles.h1}>Study Packs</h1>
          <p className={adminStyles.subtitle}>
            Recordings of past classes, bundled by lesson or unit, so you can catch up on anything you missed.
          </p>
        </div>
      </div>

      {toast ? (
        <div className={adminStyles.toast} role="status" aria-live="polite">
          <CheckCircle2 size={20} aria-hidden="true" />
          <span>{toast.message}</span>
        </div>
      ) : null}

      <StudentPackFilters
        tab={tab}
        onTabChange={setTab}
        counts={counts}
        search={search}
        onSearchChange={setSearch}
        subject={subject}
        onSubjectChange={setSubject}
        subjects={subjects}
      />

      {listContent}

      {detailPack ? <StudentPackDetail key={detailPack.id} pack={detailPack} onClose={closeDetail} onPayOnline={handlePayOnline} onBankTransfer={handleBankTransfer} /> : null}
    </div>
  );
}
