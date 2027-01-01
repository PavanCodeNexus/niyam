import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Flame, Home as HomeIcon, RotateCcw, Share2 } from 'lucide-react';

import { useApp } from '../App';
import { api } from '../lib/api';
import { computeStreak, todayIST } from '../lib/dates';
import { shareOrCopy } from '../lib/share';
import LiquidGlass from './ui/LiquidGlass';
import ShareFallback from './ShareFallback';

export default function EndScreen() {
  const { user, t } = useApp();
  const location = useLocation();
  const completedDate = location.state?.date || null;
  const completedRecapId = location.state?.recapId || null;
  const token = user?.token;

  const [streak, setStreak] = useState(null);
  const [shareMsg, setShareMsg] = useState('');
  const [shareFallback, setShareFallback] = useState('');
  const shareTimerRef = useRef(null);

  useEffect(
    () => () => {
      clearTimeout(shareTimerRef.current);
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    if (!token) {
      setStreak(completedDate ? 1 : 0);
      return undefined;
    }
    api
      .listRecaps(token, 30)
      .then((recaps) => {
        if (cancelled) return;
        const activeDates = (recaps || [])
          .filter(
            (item) =>
              Boolean(item.completed_at) ||
              (completedDate && item.date === completedDate) ||
              (completedRecapId && item.id === completedRecapId)
          )
          .map((item) => item.date);
        // The completion event may still be in flight; count today optimistically.
        if (completedDate) activeDates.push(completedDate);
        setStreak(computeStreak(activeDates, todayIST()));
      })
      .catch(() => {
        if (cancelled) return;
        setStreak(completedDate ? 1 : 0);
      });
    return () => {
      cancelled = true;
    };
  }, [token, completedDate, completedRecapId]);

  const handleShare = async () => {
    const shareText = t('end_share_text');
    const result = await shareOrCopy({ title: 'Niyam', text: shareText });
    clearTimeout(shareTimerRef.current);
    if (result === 'copied') {
      setShareFallback('');
      setShareMsg(t('end_copied'));
      shareTimerRef.current = setTimeout(() => setShareMsg(''), 2500);
    } else if (result === 'failed') {
      // No native share sheet and no clipboard access: keep the text selectable.
      setShareMsg('');
      setShareFallback(shareText);
    }
  };

  const storyLink = completedDate ? `/story?date=${encodeURIComponent(completedDate)}` : '/story';

  return (
    <div className="app-bg flex min-h-[100dvh] items-center justify-center px-4 pb-8 pt-24">
      <div className="w-full max-w-md">
        <div className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-3 -top-8 bottom-6 rounded-[40px]"
            style={{
              background:
                'radial-gradient(62% 58% at 50% 4%, rgba(230, 255, 85, 0.22), rgba(230, 255, 85, 0) 72%)',
            }}
          />
          <LiquidGlass contentClassName="p-7 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#5EF2C8]/15 text-[#5EF2C8]">
              <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
            </div>

            <h1 className="mt-5 font-display text-[28px] leading-tight text-white sm:text-[40px]">
              {t('end_title')}
            </h1>
            <p className="mt-2 text-base text-text-soft">{t('end_sub')}</p>

            <div className="surface-soft mt-6 rounded-2xl px-4 py-4">
              {streak === null ? (
                <div role="status" aria-label={t('loading')}>
                  <div className="skeleton mx-auto h-8 w-28" />
                  <div className="skeleton mx-auto mt-2.5 h-4 w-24" />
                </div>
              ) : streak > 0 ? (
                <>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Flame className="h-7 w-7 shrink-0 text-amber" aria-hidden="true" />
                    <span className="font-display text-[28px] leading-tight text-white">
                      {streak === 1 ? t('end_streak_day') : t('end_streak_days', { count: streak })}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-text-soft">{t('end_streak')}</p>
                </>
              ) : (
                <p className="flex items-center justify-center gap-2 text-base font-bold text-white">
                  <Flame className="h-5 w-5 text-amber" aria-hidden="true" />
                  {t('end_streak_none')}
                </p>
              )}
            </div>

            <div className="mt-6">
              <button type="button" onClick={handleShare} className="btn-primary min-h-[52px] w-full">
                <Share2 className="h-5 w-5" aria-hidden="true" />
                <span>{t('end_share')}</span>
              </button>
              <p
                role="status"
                aria-live="polite"
                className="mt-2 min-h-[20px] text-sm text-success"
              >
                {shareMsg}
              </p>
              <ShareFallback text={shareFallback} />

              <Link to="/" replace className="btn-secondary mt-2 w-full">
                <HomeIcon className="h-5 w-5" aria-hidden="true" />
                <span>{t('end_home')}</span>
              </Link>

              <Link
                to={storyLink}
                className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 px-3 text-sm font-semibold text-text-soft underline-offset-4 hover:text-white hover:underline"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{t('end_again')}</span>
              </Link>
            </div>
          </LiquidGlass>
        </div>
      </div>
    </div>
  );
}
