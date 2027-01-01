import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  HelpCircle,
  Inbox,
  Loader2,
  Pause,
  RefreshCw,
  Share2,
  AlertTriangle,
  X,
  XCircle,
} from 'lucide-react';

import { useApp } from '../App';
import { api } from '../lib/api';
import { formatDate, todayIST } from '../lib/dates';
import { interestGradient } from '../lib/interests';
import { resolveCurrentRecap } from '../lib/recap';
import { getCachedRecap, recapCacheKey, setCachedRecap } from '../lib/recapCache';
import { shareOrCopy } from '../lib/share';
import { getLastRecap, saveLastRecap } from '../lib/storage';
import GlassCard from './GlassCard';
import LiquidGlass from './ui/LiquidGlass';
import OfflineBanner from './OfflineBanner';
import RuleTrack from './RuleTrack';
import ShareFallback from './ShareFallback';
import StageBadge from './StageBadge';
import { SkeletonCard } from './States';

const AFFECTS_META = {
  yes: { key: 'story_affects_yes', Icon: CheckCircle2, color: 'text-success' },
  no: { key: 'story_affects_no', Icon: XCircle, color: 'text-text-soft' },
  maybe: { key: 'story_affects_maybe', Icon: HelpCircle, color: 'text-accent-soft' },
};

const HOLD_MS = 350;
const INTERACTIVE_SELECTOR = 'a, button, input, textarea, select, [data-no-tap]';

export default function Story() {
  const { user, t, language, online } = useApp();
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const dateParam = searchParams.get('date') || '';
  const token = user?.token;
  const reduceMotion = useReducedMotion();

  const [recap, setRecap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [usedCache, setUsedCache] = useState(false);
  const [paused, setPaused] = useState(false);
  const [direction, setDirection] = useState(1);
  const [finishing, setFinishing] = useState(false);
  const [shareMsg, setShareMsg] = useState('');
  const [shareFallback, setShareFallback] = useState('');

  const cardRef = useRef(null);
  const reqRef = useRef(0);
  const openedIdRef = useRef(null);
  const closingRef = useRef(false);
  const finishingRef = useRef(false);
  const pressRef = useRef(null);
  const holdTimerRef = useRef(null);
  const suppressTapRef = useRef(false);
  const actionsRef = useRef({});
  const shareTimerRef = useRef(null);

  const cacheKey = recapCacheKey(dateParam || 'today', language, user?.profile);

  const load = useCallback(
    async (force = false) => {
      const reqId = reqRef.current + 1;
      reqRef.current = reqId;
      setError(false);
      setShareMsg('');
      setShareFallback('');

      if (!token) {
        setLoading(false);
        return;
      }

      if (!force) {
        const memory = getCachedRecap(cacheKey);
        if (memory?.cards?.length) {
          setRecap(memory);
          setUsedCache(false);
          setLoading(false);
          return;
        }
      }

      setLoading(true);
      try {
        const { recap: data, isFallback } = await resolveCurrentRecap(token, { dateParam });
        if (reqId !== reqRef.current) return;

        setRecap(data);
        setUsedCache(false);
        if (data?.cards?.length) {
          // Do not cache a previous day's fallback under "today", so a new recap
          // appears as soon as it is generated.
          const cacheTarget = dateParam
            ? cacheKey
            : isFallback
              ? recapCacheKey(data.date, language, user?.profile)
              : cacheKey;
          setCachedRecap(cacheTarget, data);
          saveLastRecap(data);
        }
      } catch (err) {
        if (reqId !== reqRef.current) return;
        const offlineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
        const isNetwork = Boolean(err?.isNetwork) || offlineNow;
        const local = getLastRecap();
        const canUseLocal =
          isNetwork &&
          local?.cards?.length &&
          (!dateParam || local.date === dateParam);
        if (canUseLocal) {
          setRecap(local);
          setUsedCache(true);
        } else {
          setError(true);
        }
      } finally {
        if (reqId === reqRef.current) setLoading(false);
      }
    },
    [token, dateParam, cacheKey]
  );

  useEffect(() => {
    load();
  }, [load]);

  const cards = recap?.cards || [];
  const rawIndex = Number.parseInt(params.cardIndex ?? '0', 10);
  const safeRawIndex = Number.isFinite(rawIndex) ? rawIndex : 0;
  const index = cards.length ? Math.min(Math.max(safeRawIndex, 0), cards.length - 1) : 0;
  const current = cards[index] || null;
  const isLast = index >= cards.length - 1;

  // Clear transient feedback when the card changes.
  useEffect(() => {
    setShareMsg('');
    setShareFallback('');
    clearTimeout(shareTimerRef.current);
  }, [current?.id]);

  useEffect(
    () => () => {
      clearTimeout(shareTimerRef.current);
      clearTimeout(holdTimerRef.current);
    },
    []
  );

  // Record "opened" once for the recap (closed-recap event is recorded on finish).
  useEffect(() => {
    if (recap?.id && recap.cards?.length && openedIdRef.current !== recap.id) {
      openedIdRef.current = recap.id;
      api.postRecapEvent(token, recap.id, 'opened').catch(() => {});
    }
  }, [recap, token]);

  const storyPath = useCallback(
    (idx) => `/story/${idx}${dateParam ? `?date=${encodeURIComponent(dateParam)}` : ''}`,
    [dateParam]
  );

  const closeStory = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    navigate('/', { replace: true });
  }, [navigate]);

  const handleFinish = useCallback(async () => {
    if (!recap?.id || finishingRef.current) return;
    finishingRef.current = true;
    setFinishing(true);
    const state = { recapId: recap.id, date: recap.date };
    try {
      await Promise.race([
        api.postRecapEvent(token, recap.id, 'completed').catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
    } catch {
      // Still take the user to the end screen; Home will re-sync completion later.
    }
    navigate('/end', { state });
  }, [recap, token, navigate]);

  const goTo = useCallback(
    (idx) => {
      if (idx < 0 || idx >= cards.length || finishingRef.current) return;
      setPaused(false);
      navigate(storyPath(idx), { replace: true });
    },
    [cards.length, navigate, storyPath]
  );

  const goPrev = useCallback(() => {
    if (index <= 0) return;
    setDirection(-1);
    goTo(index - 1);
  }, [index, goTo]);

  const goNext = useCallback(() => {
    if (!cards.length) return;
    if (index >= cards.length - 1) {
      handleFinish();
      return;
    }
    setDirection(1);
    goTo(index + 1);
  }, [cards.length, index, goTo, handleFinish]);

  useEffect(() => {
    actionsRef.current = { goPrev, goNext, closeStory };
  }, [goPrev, goNext, closeStory]);

  // Keyboard: arrows / Esc / hold Space.
  useEffect(() => {
    const isTypingTarget = (target) => {
      const tag = (target?.tagName || '').toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable;
    };
    const isButtonLike = (target) =>
      Boolean(target?.closest?.('button, a, input, textarea, select, [contenteditable="true"]'));

    const onKeyDown = (e) => {
      if (isTypingTarget(e.target)) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        actionsRef.current.goNext?.();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        actionsRef.current.goPrev?.();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        actionsRef.current.closeStory?.();
      } else if (e.key === ' ' || e.key === 'Spacebar') {
        // A keyboard-focused button should still activate with Space. After a
        // mouse/touch click focus is not :focus-visible, so Space pauses instead.
        let keyboardActivation = false;
        try {
          keyboardActivation = Boolean(isButtonLike(e.target) && e.target.matches(':focus-visible'));
        } catch {
          keyboardActivation = false;
        }
        if (!keyboardActivation) {
          e.preventDefault();
          if (!e.repeat) setPaused(true);
        }
      }
    };
    const onKeyUp = (e) => {
      if (e.key === ' ' || e.key === 'Spacebar') setPaused(false);
    };
    const onWindowBlur = () => setPaused(false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, []);

  // Touch swipe-down-to-close. Native non-passive listener so we can stop
  // the pull-to-refresh gesture when the drag starts at the top of the page.
  useEffect(() => {
    if (!current) return undefined;
    const el = cardRef.current;
    if (!el) return undefined;
    let start = null;

    const onTouchStart = (e) => {
      if (e.touches.length !== 1 || e.target?.closest?.(INTERACTIVE_SELECTOR) || finishingRef.current) {
        start = null;
        return;
      }
      const touch = e.touches[0];
      start = { x: touch.clientX, y: touch.clientY, swiping: false };
    };
    const onTouchMove = (e) => {
      if (!start || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      const atTop = (window.scrollY || document.documentElement.scrollTop || 0) <= 0;
      if (dy > 14 && dy > Math.abs(dx) * 1.2 && atTop) {
        start.swiping = true;
        if (e.cancelable) e.preventDefault();
      } else if (Math.abs(dx) > 12 || dy < -12) {
        start = null;
      }
    };
    const onTouchEnd = (e) => {
      if (!start) return;
      const s = start;
      start = null;
      if (!s.swiping) return;
      const touch = e.changedTouches[0];
      const dx = touch.clientX - s.x;
      const dy = touch.clientY - s.y;
      if (dy > 90 && Math.abs(dx) < 70) {
        suppressTapRef.current = true;
        closeStory();
      }
    };
    const onTouchCancel = () => {
      start = null;
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchCancel, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchCancel);
    };
  }, [current, closeStory]);

  const clearHoldTimer = () => {
    clearTimeout(holdTimerRef.current);
    holdTimerRef.current = null;
  };

  const onCardPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target?.closest?.(INTERACTIVE_SELECTOR) || finishingRef.current) return;
    suppressTapRef.current = false;
    pressRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      hold: false,
      type: e.pointerType,
      t: Date.now(),
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Pointer capture is a nice-to-have; gestures still work without it.
    }
    clearHoldTimer();
    holdTimerRef.current = setTimeout(() => {
      const p = pressRef.current;
      if (p && !p.moved) {
        p.hold = true;
        suppressTapRef.current = true;
        setPaused(true);
      }
    }, HOLD_MS);
  };

  const onCardPointerMove = (e) => {
    const p = pressRef.current;
    if (!p || p.id !== e.pointerId) return;
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) {
      p.moved = true;
      clearHoldTimer();
    }
  };

  const releasePress = (pointerId, cancelled = false) => {
    const p = pressRef.current;
    if (!p || (pointerId != null && p.id !== pointerId)) return null;
    pressRef.current = null;
    clearHoldTimer();
    if (p.hold) setPaused(false);
    if (cancelled) suppressTapRef.current = true;
    return p;
  };

  const onCardPointerUp = (e) => {
    const p = releasePress(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;

    if (p.hold) {
      suppressTapRef.current = true;
      return;
    }
    if (p.moved) {
      // Mouse/pen drag down closes; touch drags are handled by the touch listener.
      if (p.type !== 'touch' && dy > 90 && Math.abs(dx) < 70) closeStory();
      return;
    }
    if (suppressTapRef.current) {
      suppressTapRef.current = false;
      return;
    }
    if (Date.now() - p.t > HOLD_MS + 250) return;

    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const frac = (e.clientX - rect.left) / rect.width;
    if (frac < 0.38) goPrev();
    else if (frac > 0.62) goNext();
  };

  const onCardPointerCancel = (e) => {
    releasePress(e.pointerId, true);
  };

  const onCardPointerLeave = (e) => {
    if (e.pointerType === 'mouse' && e.buttons === 0) releasePress(e.pointerId, true);
  };

  const handleShare = async () => {
    if (!current) return;
    const lines = [t('story_share_prefix', { headline: current.headline })];
    if (language === 'en' && current.affects_you !== 'no' && current.reason) lines.push(current.reason);
    if (current.summary) lines.push(current.summary);
    const url = current.sources?.find((source) => source.url)?.url;
    if (url) lines.push(url);
    const shareText = lines.join('\n');
    const result = await shareOrCopy({ text: shareText });
    clearTimeout(shareTimerRef.current);
    if (result === 'copied') {
      setShareFallback('');
      setShareMsg(t('story_copied'));
      shareTimerRef.current = setTimeout(() => setShareMsg(''), 2500);
    } else if (result === 'failed') {
      // No native share sheet and no clipboard access: keep the text selectable.
      setShareMsg('');
      setShareFallback(shareText);
    }
  };

  const variants = useMemo(
    () =>
      reduceMotion
        ? { enter: { opacity: 0 }, center: { opacity: 1 }, exit: { opacity: 0 } }
        : {
            enter: (dir) => ({ opacity: 0, x: dir > 0 ? 42 : -42 }),
            center: { opacity: 1, x: 0 },
            exit: (dir) => ({ opacity: 0, x: dir > 0 ? -42 : 42 }),
          },
    [reduceMotion]
  );

  const closeButton = (
    <button
      type="button"
      onClick={closeStory}
      aria-label={t('story_close')}
      className="icon-btn shrink-0 border border-white/20 bg-white/10"
    >
      <X className="h-5 w-5" aria-hidden="true" />
    </button>
  );

  if (loading && !recap) {
    return (
      <div className="app-bg flex min-h-[100dvh] flex-col">
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pb-6 pt-24">
          <div className="flex items-center gap-3">
            <div className="flex flex-1 gap-1.5" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="skeleton h-1.5 flex-1" />
              ))}
            </div>
            {closeButton}
          </div>
          <div className="flex flex-1 flex-col justify-center py-8" role="status">
            <SkeletonCard lines={4} />
            <p className="mt-4 text-center text-sm text-white">{t('story_loading')}</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-bg flex min-h-[100dvh] items-center justify-center px-4 pb-10 pt-24">
        <GlassCard className="w-full max-w-md p-7 text-center" role="alert">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-danger/15 text-danger">
            <AlertTriangle className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-[20px] leading-snug text-white sm:text-[28px]">
            {t('story_error')}
          </h1>
          <div className="mt-6 flex flex-col gap-3">
            <button type="button" onClick={() => load(true)} className="btn-primary w-full">
              <RefreshCw className="h-5 w-5" aria-hidden="true" />
              <span>{t('retry')}</span>
            </button>
            <button type="button" onClick={closeStory} className="btn-secondary w-full">
              {t('end_home')}
            </button>
          </div>
        </GlassCard>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="app-bg flex min-h-[100dvh] items-center justify-center px-4 pb-10 pt-24">
        <GlassCard className="w-full max-w-md p-7 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white/10 text-accent">
            <Inbox className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-[28px] leading-tight text-white">{t('story_empty')}</h1>
          <p className="mt-2 text-base text-text-soft">{t('home_no_news_sub')}</p>
          <button type="button" onClick={closeStory} className="btn-primary mt-6 w-full">
            {t('end_home')}
          </button>
        </GlassCard>
      </div>
    );
  }

  const affectsMeta = AFFECTS_META[current.affects_you] || AFFECTS_META.maybe;
  const AffectsIcon = affectsMeta.Icon;
  const showReason =
    language === 'en' && current.affects_you !== 'no' && Boolean(current.reason);
  const firstSource = (current.sources || []).find((source) => source.name || source.url) || null;
  const sourceCount = (current.sources || []).length;
  const showingCached = usedCache || (!online && cards.length > 0);
  const dateLabel = formatDate(recap.date, language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="app-bg flex min-h-[100dvh] flex-col">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pb-5 pt-24">
        <div className="flex items-center gap-3">
          <div
            className="flex flex-1 items-center gap-1.5"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={cards.length}
            aria-valuenow={index + 1}
            aria-valuetext={t('story_card_of', { current: index + 1, total: cards.length })}
            aria-label={t('story_card_of', { current: index + 1, total: cards.length })}
          >
            {cards.map((card, i) => (
              <span
                key={card.id}
                aria-hidden="true"
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                  i < index ? 'bg-white/90' : i === index ? 'bg-accent' : 'bg-white/25'
                }`}
              />
            ))}
          </div>
          {closeButton}
        </div>

        <p className="mt-3 text-center text-sm font-medium text-white">{dateLabel}</p>

        {showingCached && (
          <div className="mt-3">
            <OfflineBanner message={t('offline_banner')} />
          </div>
        )}

        <main className="flex flex-1 flex-col justify-center py-4">
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={current.id}
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: reduceMotion ? 0.15 : 0.24, ease: 'easeOut' }}
            >
              <div
                ref={cardRef}
                className="relative touch-pan-y select-none rounded-[24px]"
                style={{ background: interestGradient(current.interest) }}
                onPointerDown={onCardPointerDown}
                onPointerMove={onCardPointerMove}
                onPointerUp={onCardPointerUp}
                onPointerCancel={onCardPointerCancel}
                onPointerLeave={onCardPointerLeave}
                onContextMenu={(e) => e.preventDefault()}
              >
                <LiquidGlass contentClassName="flex min-h-[400px] flex-col p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
                    {current.interest === 'rules' && <StageBadge stage={current.stage} />}
                    {current.interest === 'alerts' && (
                      <span className="inline-flex items-center rounded-full border border-[#FFC857]/50 bg-[#FFC857]/15 px-2.5 py-1 text-xs font-bold leading-none text-[#FFC857]">
                        {t('interest_alerts')}
                      </span>
                    )}
                    <span className="text-sm font-medium text-text-soft">
                      {t(`region_${current.region || 'central'}`)}
                    </span>
                  </div>

                  <h1 className="mt-4 font-display text-[28px] leading-tight text-white">
                    {current.headline}
                  </h1>

                  {current.summary && (
                    <p className="mt-3 line-clamp-3 text-base leading-relaxed text-text-soft">
                      {current.summary}
                    </p>
                  )}

                  <div className="mt-4 flex items-start gap-2.5">
                    <AffectsIcon
                      className={`mt-0.5 h-5 w-5 shrink-0 ${affectsMeta.color}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-base font-bold leading-snug text-white">
                        {t(affectsMeta.key)}
                      </p>
                      {showReason && (
                        <p className="mt-0.5 text-sm leading-relaxed text-text-soft">
                          {current.reason}
                        </p>
                      )}
                    </div>
                  </div>

                  {current.interest === 'rules' && (
                    <RuleTrack
                      stage={current.stage}
                      className="mt-5 rounded-2xl border border-white/10 bg-[#121214]/50 px-3 pb-2.5 pt-3"
                    />
                  )}

                  <div className="min-h-[16px] flex-1" />

                  {firstSource && (
                    <div className="border-t border-white/10 pt-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-text-soft/80">
                        {t('story_source')}
                      </p>
                      {firstSource.url ? (
                        <a
                          href={firstSource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-white underline-offset-2 hover:underline"
                        >
                          <span className="line-clamp-2">{firstSource.name || firstSource.url}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {sourceCount > 1 && (
                            <span className="shrink-0 text-text-soft">+{sourceCount - 1}</span>
                          )}
                        </a>
                      ) : (
                        <p className="mt-0.5 text-sm text-text-soft">{firstSource.name}</p>
                      )}
                    </div>
                  )}

                  <div className="mt-3 flex items-stretch gap-2.5">
                    <Link
                      to={`/detail/${current.id}`}
                      state={{ fromStory: true, date: dateParam, index }}
                      className="btn-secondary flex-1 px-3 py-2.5 text-sm"
                    >
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                      <span>{t('story_read_more')}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleShare}
                      className="btn-secondary flex-1 px-3 py-2.5 text-sm"
                    >
                      <Share2 className="h-4 w-4" aria-hidden="true" />
                      <span>{t('story_share')}</span>
                    </button>
                  </div>
                  {shareMsg && (
                    <p
                      role="status"
                      aria-live="polite"
                      className="mt-2 text-center text-sm text-success"
                    >
                      {shareMsg}
                    </p>
                  )}
                  <ShareFallback text={shareFallback} />
                </LiquidGlass>

                {paused && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 rounded-[24px] bg-ink/85 px-6 text-center"
                  >
                    <span className="grid h-14 w-14 place-items-center rounded-full bg-white/10">
                      <Pause className="h-6 w-6 text-white" aria-hidden="true" />
                    </span>
                    <p className="font-display text-[20px] text-white">{t('story_paused')}</p>
                    <p className="text-sm text-text-soft">{t('story_release_hint')}</p>
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </main>

        <div>
          <div className="flex items-stretch gap-2.5">
            <button
              type="button"
              onClick={goPrev}
              disabled={index === 0 || finishing}
              className="btn-secondary flex-1 px-3"
              aria-label={t('story_prev')}
            >
              <ChevronLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t('back')}</span>
            </button>

            <button
              type="button"
              className="btn-secondary w-[52px] shrink-0 px-0"
              aria-label={t('story_hold_hint')}
              title={t('story_hold_hint')}
              onPointerDown={(e) => {
                if (finishingRef.current) return;
                setPaused(true);
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {}
              }}
              onPointerUp={() => setPaused(false)}
              onPointerCancel={() => setPaused(false)}
              onLostPointerCapture={() => setPaused(false)}
              onKeyDown={(e) => {
                if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                  e.preventDefault();
                  setPaused(true);
                }
              }}
              onKeyUp={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  setPaused(false);
                }
              }}
            >
              <Pause className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={goNext}
              disabled={finishing}
              className="btn-primary flex-[1.35] px-3"
              aria-label={isLast ? t('story_finish') : t('story_next')}
            >
              {finishing ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : isLast ? (
                <Check className="h-5 w-5" aria-hidden="true" />
              ) : null}
              <span>{isLast ? t('story_finish') : t('next')}</span>
              {!isLast && !finishing && <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />}
            </button>
          </div>

          <p className="mt-3 text-center text-xs text-white">
            {t('story_tap_hint')} · {t('story_hold_hint')}
          </p>
          <p className="mt-1 hidden text-center text-xs text-white sm:block">
            {t('story_keys_hint')}
          </p>
        </div>
      </div>
    </div>
  );
}
