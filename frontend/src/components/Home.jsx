import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BellRing,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Inbox,
  Play,
  RefreshCw,
  Settings as SettingsIcon,
  AlertTriangle,
} from 'lucide-react';

import { useApp } from '../App';
import { api } from '../lib/api';
import { formatDate, normalizeReadTime, todayIST } from '../lib/dates';
import { getPushStatus } from '../lib/push';
import { getLastRecap, saveLastRecap } from '../lib/storage';
import Brand from './Brand';
import GlassCard from './GlassCard';
import ImageStreamHero from './ui/ImageStreamHero';
import LiquidGlass from './ui/LiquidGlass';
import OfflineBanner from './OfflineBanner';
import { SkeletonCard } from './States';

// Local Claude-toned tiles for the Image Stream Hero corridor (offline-cached,
// no remote photos). They mirror the recap interests plus the completion card.
const STREAM_IMAGES = [
  { src: '/stream/rules.svg' },
  { src: '/stream/politics.svg' },
  { src: '/stream/sports.svg' },
  { src: '/stream/tech.svg' },
  { src: '/stream/entertainment.svg' },
  { src: '/stream/milestone.svg' },
];

export default function Home() {
  const { user, t, language, online } = useApp();
  const token = user?.token;

  const [loading, setLoading] = useState(true);
  const [today, setToday] = useState(null);
  const [past, setPast] = useState([]);
  const [usedCache, setUsedCache] = useState(false);
  const [error, setError] = useState(false);
  const [pushReady, setPushReady] = useState(true);
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    const reqId = requestRef.current + 1;
    requestRef.current = reqId;
    setError(false);
    setLoading(true);

    const cached = getLastRecap();

    if (!token) {
      setLoading(false);
      return;
    }

    // Offline: show the last saved recap straight away (if we have one).
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      if (cached?.cards?.length) {
        setToday(cached);
        setUsedCache(true);
        setPast([]);
      } else {
        setError(true);
      }
      setLoading(false);
      return;
    }

    try {
      const [todayRes, listRes] = await Promise.all([
        api.getTodayRecap(token),
        api.listRecaps(token, 10).catch(() => null),
      ]);
      if (reqId !== requestRef.current) return;

      setToday(todayRes);
      setUsedCache(false);
      if (Array.isArray(listRes)) setPast(listRes);
      if (todayRes?.cards?.length) saveLastRecap(todayRes);
    } catch {
      if (reqId !== requestRef.current) return;
      if (cached?.cards?.length) {
        setToday(cached);
        setUsedCache(true);
        setPast([]);
      } else {
        setError(true);
      }
    } finally {
      if (reqId === requestRef.current) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load, online]);

  useEffect(() => {
    let cancelled = false;
    getPushStatus()
      .then((status) => {
        if (cancelled) return;
        if (!status.supported) {
          setPushReady(true);
          return;
        }
        setPushReady(status.permission === 'granted' && status.subscribed);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const todayStr = todayIST();
  const cards = today?.cards || [];
  const hasCards = cards.length > 0;
  const showingCached = usedCache || (!online && hasCards);

  const todaySummary = useMemo(
    () => past.find((item) => item.date === (today?.date || todayStr)),
    [past, today, todayStr]
  );
  const completed = Boolean(todaySummary?.completed_at);
  const pastRecaps = useMemo(
    () => past.filter((item) => item.date !== todayStr && item.card_count > 0),
    [past, todayStr]
  );

  const safeTodayDate = today?.date || todayStr;
  const dateLabel = formatDate(safeTodayDate, language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const readingTime = normalizeReadTime(user?.read_time) || '08:00';

  const playTo = showingCached && today?.date ? `/story?date=${today.date}` : '/story';

  return (
    <div className="app-bg min-h-[100dvh] px-4 pb-12 pt-5">
      <div className="mx-auto w-full max-w-md">
        <header className="flex items-center justify-between gap-3">
          <Brand />
          <Link
            to="/settings"
            aria-label={t('settings')}
            className="icon-btn border border-white/10 bg-white/[0.06]"
          >
            <SettingsIcon className="h-5 w-5" aria-hidden="true" />
          </Link>
        </header>

        <main className="mt-7" aria-busy={loading}>
          {showingCached && hasCards && <OfflineBanner message={t('offline_banner')} />}

          {loading && !hasCards ? (
            <div aria-label={t('loading')} role="status">
              <div className="skeleton mb-3 h-4 w-44" />
              <GlassCard className="p-6">
                <div className="skeleton h-6 w-28" />
                <div className="skeleton mt-5 h-9 w-11/12" />
                <div className="skeleton mt-3 h-4 w-2/3" />
                <div className="skeleton mt-7 h-14 w-full rounded-2xl" />
              </GlassCard>
              <div className="surface mt-4 flex items-center gap-3 rounded-2xl px-4 py-4">
                <div className="skeleton h-5 w-5" />
                <div className="skeleton h-4 w-36" />
              </div>
              <p className="mt-8 text-sm text-text-soft">{t('loading')}</p>
            </div>
          ) : error ? (
            <GlassCard className="p-7 text-center" role="alert">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-danger/15 text-danger">
                <AlertTriangle className="h-7 w-7" aria-hidden="true" />
              </div>
              <h1 className="mt-4 font-display text-[20px] leading-snug text-white sm:text-[28px]">
                {t('home_error')}
              </h1>
              <button type="button" onClick={load} className="btn-primary mt-6 w-full">
                <RefreshCw className="h-5 w-5" aria-hidden="true" />
                <span>{t('retry')}</span>
              </button>
            </GlassCard>
          ) : hasCards ? (
            <>
              <p className="mb-3 text-sm font-medium text-text-soft">
                {t('home_title')} · {dateLabel}
              </p>

              <ImageStreamHero
                images={STREAM_IMAGES}
                cards={8}
                speed={24}
                axis={32}
                className="rounded-[32px] border border-white/10 bg-ink shadow-[0_28px_64px_-32px_rgba(0,0,0,0.8)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink/25 via-ink/30 to-ink/75"
                />
                <div className="relative z-10 px-4 pb-4 pt-16 sm:px-5 sm:pb-5 sm:pt-20">
                  <LiquidGlass contentClassName="p-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold leading-none text-accent-soft">
                        <span className="h-1.5 w-1.5 rounded-full bg-accent-soft" aria-hidden="true" />
                        {t('home_title')}
                      </span>
                      {completed && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-3 py-1.5 text-xs font-bold leading-none text-success">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {t('end_title')}
                        </span>
                      )}
                    </div>

                    <h1 className="mt-4 font-display text-[28px] leading-tight text-white">
                      {completed ? t('end_title') : t('home_ready_title')}
                    </h1>
                    <p className="mt-2 text-base text-text-soft">
                      {t('home_cards_count', { count: cards.length })}
                    </p>

                    <Link to={playTo} className="btn-primary mt-6 min-h-[56px] w-full text-lg">
                      {completed ? (
                        <RefreshCw className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                      )}
                      <span>{completed ? t('home_play_again') : t('home_play')}</span>
                    </Link>
                  </LiquidGlass>
                </div>
              </ImageStreamHero>

              <div className="surface mt-4 flex items-center gap-3 rounded-2xl py-2 pl-4 pr-2">
                <Clock3 className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs leading-tight text-text-soft">{t('home_reading_time')}</p>
                  <p className="text-base font-bold leading-snug text-white">{readingTime} IST</p>
                </div>
                <Link to="/settings" className="btn-secondary min-h-[44px] px-4 py-2 text-sm">
                  {t('home_change')}
                </Link>
              </div>

              {pastRecaps.length > 0 && (
                <section className="mt-8" aria-labelledby="past-recaps-heading">
                  <h2 id="past-recaps-heading" className="mb-3 font-display text-[20px] text-white">
                    {t('home_past')}
                  </h2>
                  <GlassCard className="overflow-hidden">
                    <ul className="divide-y divide-white/10">
                      {pastRecaps.map((item) => {
                        const readable = formatDate(item.date, language, {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                        });
                        return (
                          <li key={item.id}>
                            <Link
                              to={`/story?date=${encodeURIComponent(item.date)}`}
                              aria-label={t('home_open_past_aria', { date: readable })}
                              className="flex min-h-[60px] items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.06]"
                            >
                              <span
                                aria-hidden="true"
                                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-accent"
                              >
                                <CalendarDays className="h-5 w-5" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-base font-semibold text-white">
                                  {readable}
                                </span>
                                <span className="mt-0.5 flex items-center gap-1.5 text-sm text-text-soft">
                                  {item.completed_at && (
                                    <CheckCircle2
                                      className="h-3.5 w-3.5 text-success"
                                      aria-hidden="true"
                                    />
                                  )}
                                  {t('home_past_cards', { count: item.card_count })}
                                </span>
                              </span>
                              <ChevronRight className="h-5 w-5 shrink-0 text-text-soft" aria-hidden="true" />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </GlassCard>
                </section>
              )}
            </>
          ) : (
            <>
              <p className="mb-3 text-sm font-medium text-text-soft">
                {t('home_title')} · {dateLabel}
              </p>
              <LiquidGlass contentClassName="p-6 text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white/10 text-accent">
                  <Inbox className="h-7 w-7" aria-hidden="true" />
                </div>
                <h1 className="mt-4 font-display text-[28px] leading-tight text-white">
                  {t('home_no_news_title')}
                </h1>
                <p className="mt-2 text-base text-text-soft">{t('home_no_news_sub')}</p>

                <div className="surface-soft mt-6 flex items-center gap-3 rounded-2xl py-2 pl-4 pr-2 text-left">
                  <Clock3 className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs leading-tight text-text-soft">{t('home_reading_time')}</p>
                    <p className="text-base font-bold leading-snug text-white">{readingTime} IST</p>
                  </div>
                  <Link to="/settings" className="btn-secondary min-h-[44px] px-4 py-2 text-sm">
                    {t('home_change')}
                  </Link>
                </div>

                {!pushReady && (
                  <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber/30 bg-amber/10 px-4 py-3 text-left">
                    <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-amber" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-relaxed text-white">{t('notifications_off_hint')}</p>
                      <Link
                        to="/settings#notifications"
                        className="mt-1 inline-flex min-h-[44px] items-center text-sm font-bold text-amber underline-offset-4 hover:underline"
                      >
                        {t('settings')}
                      </Link>
                    </div>
                  </div>
                )}
              </LiquidGlass>

              {!showingCached && pastRecaps.length > 0 ? (
                <section className="mt-8" aria-labelledby="past-recaps-heading">
                  <h2 id="past-recaps-heading" className="mb-3 font-display text-[20px] text-white">
                    {t('home_past')}
                  </h2>
                  <GlassCard className="overflow-hidden">
                    <ul className="divide-y divide-white/10">
                      {pastRecaps.map((item) => {
                        const readable = formatDate(item.date, language, {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                        });
                        return (
                          <li key={item.id}>
                            <Link
                              to={`/story?date=${encodeURIComponent(item.date)}`}
                              aria-label={t('home_open_past_aria', { date: readable })}
                              className="flex min-h-[60px] items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.06]"
                            >
                              <span
                                aria-hidden="true"
                                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-accent"
                              >
                                <CalendarDays className="h-5 w-5" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-base font-semibold text-white">
                                  {readable}
                                </span>
                                <span className="text-sm text-text-soft">
                                  {t('home_past_cards', { count: item.card_count })}
                                </span>
                              </span>
                              <ChevronRight className="h-5 w-5 shrink-0 text-text-soft" aria-hidden="true" />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </GlassCard>
                </section>
              ) : (
                !showingCached && (
                  <p className="mt-6 text-center text-sm text-text-soft">{t('home_past_empty')}</p>
                )
              )}
            </>
          )}
        </main>

        <p className="mt-10 text-center text-xs leading-relaxed text-text-soft/70">{t('tagline')}</p>
      </div>
    </div>
  );
}
