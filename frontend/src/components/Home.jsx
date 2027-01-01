import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BellRing,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Inbox,
  Play,
  RefreshCw,
} from 'lucide-react';

import { useApp } from '../App';
import { api } from '../lib/api';
import { formatDate, normalizeReadTime, todayIST } from '../lib/dates';
import { getPushStatus } from '../lib/push';
import { resolveCurrentRecap } from '../lib/recap';
import { getLastRecap, saveLastRecap } from '../lib/storage';
import OfflineBanner from './OfflineBanner';
import ImportantNews from './home/ImportantNews';
import WrappedFanDeck from './home/WrappedFanDeck';

function ReadingTimeBox({ readingTime, t }) {
  return (
    <div className="wrapped-info mt-4 flex items-center gap-3 py-3 pl-4 pr-2">
      <span
        aria-hidden="true"
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#5EF2C8]/15 text-[#5EF2C8]"
      >
        <Clock3 className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium leading-tight text-[#C9CEF0]">{t('home_reading_time')}</p>
        <p className="text-base font-extrabold leading-snug text-white">{readingTime} IST</p>
      </div>
      <Link to="/settings" className="wrapped-pill-secondary">
        {t('home_change')}
      </Link>
    </div>
  );
}

function PushHint({ t }) {
  return (
    <div className="wrapped-info wrapped-info--amber mt-4 flex items-start gap-3 px-4 py-3.5">
      <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-[#FFC857]" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-relaxed text-white">{t('notifications_off_hint')}</p>
        <Link
          to="/settings#notifications"
          className="mt-1 inline-flex min-h-[44px] items-center text-sm font-bold text-[#FFC857] underline-offset-4 hover:underline"
        >
          {t('settings')}
        </Link>
      </div>
    </div>
  );
}

function PastRecaps({ items, language, t }) {
  if (!items.length) return null;
  return (
    <section className="mt-8" aria-labelledby="past-recaps-heading">
      <h2 id="past-recaps-heading" className="mb-3 font-display text-[22px] font-bold text-white">
        {t('home_past')}
      </h2>
      <div className="wrapped-glass overflow-hidden">
        <ul className="divide-y divide-white/10">
          {items.slice(0, 10).map((item) => {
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
                  className="flex min-h-[64px] items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.06]"
                >
                  <span
                    aria-hidden="true"
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#5EF2C8]/15 text-[#5EF2C8]"
                  >
                    <CalendarDays className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-base font-bold text-white">{readable}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-sm text-[#C9CEF0]">
                      {item.completed_at && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#5EF2C8]" aria-hidden="true" />
                      )}
                      {t('home_past_cards', { count: item.card_count })}
                    </span>
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[#C9CEF0]" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export default function Home() {
  const { user, t, language, online } = useApp();
  const token = user?.token;

  const [loading, setLoading] = useState(true);
  const [today, setToday] = useState(null);
  const [past, setPast] = useState([]);
  const [important, setImportant] = useState([]);
  const [importantCategories, setImportantCategories] = useState({});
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
      setImportant([]);
      setLoading(false);
      return;
    }

    // Offline: show the last saved recap straight away (if we have one).
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setImportant([]);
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
      const [todayRes, listRes, importantRes] = await Promise.all([
        api.getTodayRecap(token),
        api.listRecaps(token, 30).catch(() => null),
        api.getImportantCards(token).catch(() => null),
      ]);
      const { recap: currentRecap } = await resolveCurrentRecap(token, {
        today: todayRes,
        summaries: Array.isArray(listRes) ? listRes : undefined,
      });
      if (reqId !== requestRef.current) return;

      setToday(currentRecap);
      setUsedCache(false);
      if (Array.isArray(listRes)) setPast(listRes);
      const shownIds = new Set((currentRecap?.cards || []).map((card) => card.id));
      const importantFeed = importantRes || {};
      const importantCards = Array.isArray(importantFeed.cards) ? importantFeed.cards : [];
      setImportant(importantCards.filter((card) => !shownIds.has(card.id)));
      const rawCategories = importantFeed.by_category || {};
      const filteredCategories = {};
      for (const [cat, list] of Object.entries(rawCategories)) {
        filteredCategories[cat] = Array.isArray(list)
          ? list.filter((card) => !shownIds.has(card.id))
          : [];
      }
      setImportantCategories(filteredCategories);
      if (currentRecap?.cards?.length) saveLastRecap(currentRecap);
    } catch {
      if (reqId !== requestRef.current) return;
      setImportant([]);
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
  const showingEarlierRecap = hasCards && Boolean(today?.date) && today.date !== todayStr;

  const todaySummary = useMemo(
    () => past.find((item) => item.date === (today?.date || todayStr)),
    [past, today, todayStr]
  );
  const completed = Boolean(todaySummary?.completed_at);
  const shownRecapDate = hasCards ? today?.date || todayStr : todayStr;
  const pastRecaps = useMemo(
    () => past.filter((item) => item.date !== shownRecapDate && item.card_count > 0),
    [past, shownRecapDate]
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
    <div className="wrapped-home min-h-[100dvh] px-4 pb-12 pt-20">
      <div className="mx-auto w-full max-w-md">
        <main className="mt-5" aria-busy={loading}>
          {showingCached && hasCards && <OfflineBanner message={t('offline_banner')} />}

          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-white">
            {dateLabel}
          </p>
          <h1 className="wrapped-headline mt-2 font-display">
            {t('home_headline_prefix')}
            <span className="wrapped-headline-lime">{t('home_headline_highlight')}</span>
          </h1>

          {hasCards && !loading && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <p className="text-base font-semibold text-white">
                {t('home_cards_count', { count: cards.length })}
              </p>
              {completed && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5EF2C8] px-3 py-1.5 text-xs font-extrabold leading-none text-[#121214]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('end_title')}
                </span>
              )}
            </div>
          )}

          {loading && !hasCards ? (
            <div className="mt-6" role="status" aria-label={t('loading')}>
              <div className="wrapped-glass p-6">
                <div className="flex gap-2">
                  <div className="wrapped-skeleton h-7 w-24" />
                  <div className="wrapped-skeleton h-7 w-20" />
                </div>
                <div className="wrapped-skeleton mt-5 h-8 w-11/12 rounded-2xl" />
                <div className="wrapped-skeleton mt-3 h-8 w-3/4 rounded-2xl" />
                <div className="mt-8 flex items-center gap-3">
                  <div className="wrapped-skeleton h-9 w-9 rounded-full" />
                  <div className="wrapped-skeleton h-4 w-28" />
                </div>
              </div>
              <div className="wrapped-pill-skeleton mt-5 h-14 w-full" />
              <div className="wrapped-info mt-4 flex items-center gap-3 px-4 py-4">
                <div className="wrapped-skeleton h-9 w-9 rounded-full" />
                <div className="wrapped-skeleton h-4 w-32" />
              </div>
              <p className="mt-4 text-sm text-white">{t('loading')}</p>
            </div>
          ) : error ? (
            <div className="wrapped-glass mt-6 p-7 text-center" role="alert">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#FFC857]/15 text-[#FFC857]">
                <AlertTriangle className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-[24px] leading-snug text-white">
                {t('home_error')}
              </h2>
              <button type="button" onClick={load} className="wrapped-pill-btn mt-6">
                <RefreshCw className="h-5 w-5" aria-hidden="true" />
                <span>{t('retry')}</span>
              </button>
            </div>
          ) : hasCards ? (
            <>
              <div className="mt-6">
                <WrappedFanDeck cards={cards} to={playTo} latest={showingEarlierRecap} />
              </div>

              <Link to={playTo} className="wrapped-pill-btn mt-2">
                {completed ? (
                  <RefreshCw className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                )}
                <span>
                  {completed
                    ? t('home_play_again')
                    : showingEarlierRecap
                      ? t('home_play_latest')
                      : t('home_play')}
                </span>
              </Link>

              {!showingCached && <ImportantNews cards={important} byCategory={importantCategories} />}

              <ReadingTimeBox readingTime={readingTime} t={t} />
              {!pushReady && <PushHint t={t} />}
              <PastRecaps items={pastRecaps} language={language} t={t} />
            </>
          ) : (
            <>
              <div className="wrapped-glass mt-6 p-6 text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#5EF2C8]/15 text-[#5EF2C8]">
                  <Inbox className="h-7 w-7" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-display text-[24px] leading-snug text-white">
                  {t('home_no_news_title')}
                </h2>
                <p className="mt-2 text-base text-[#C9CEF0]">{t('home_no_news_sub')}</p>
              </div>

              {!showingCached && <ImportantNews cards={important} byCategory={importantCategories} />}

              <ReadingTimeBox readingTime={readingTime} t={t} />
              {!pushReady && <PushHint t={t} />}
              {!showingCached && pastRecaps.length > 0 ? (
                <PastRecaps items={pastRecaps} language={language} t={t} />
              ) : (
                !showingCached && (
                  <p className="mt-6 text-center text-sm text-white">{t('home_past_empty')}</p>
                )
              )}
            </>
          )}
        </main>

        <p className="mt-10 text-center text-xs leading-relaxed text-white">{t('tagline')}</p>
      </div>
    </div>
  );
}
