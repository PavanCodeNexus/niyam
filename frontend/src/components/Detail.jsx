import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Flag,
  HelpCircle,
  History,
  Info,
  ListChecks,
  Loader2,
  RefreshCw,
  AlertTriangle,
  XCircle,
} from 'lucide-react';

import { useApp } from '../App';
import { api } from '../lib/api';
import { formatDate, formatDateTime } from '../lib/dates';
import { stageLabel } from '../lib/i18n';
import { interestGradient, RULE_STAGES } from '../lib/interests';
import { cacheCard, getCachedCard } from '../lib/storage';
import GlassCard from './GlassCard';
import LiquidGlass from './ui/LiquidGlass';
import OfflineBanner from './OfflineBanner';
import RuleTrack from './RuleTrack';
import StageBadge from './StageBadge';
import { SkeletonCard } from './States';

const AFFECTS_META = {
  yes: { key: 'story_affects_yes', Icon: CheckCircle2, color: 'text-success' },
  no: { key: 'story_affects_no', Icon: XCircle, color: 'text-text-soft' },
  maybe: { key: 'story_affects_maybe', Icon: HelpCircle, color: 'text-accent-soft' },
};

export default function Detail() {
  const { user, t, language, online } = useApp();
  const navigate = useNavigate();
  const { cardId } = useParams();
  const location = useLocation();
  const token = user?.token;

  const initialCached = useMemo(() => getCachedCard(cardId), [cardId]);
  const [card, setCard] = useState(() => initialCached);
  const [loading, setLoading] = useState(() => !initialCached);
  const [usedCache, setUsedCache] = useState(false);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportText, setReportText] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(false);
  const [reportError, setReportError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const cached = getCachedCard(cardId);
    if (cached) {
      setCard(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(false);

    if (!token || !cardId) {
      setLoading(false);
      return undefined;
    }

    api
      .getCard(token, cardId)
      .then((data) => {
        if (cancelled) return;
        setCard(data);
        setUsedCache(false);
        setError(false);
        cacheCard(data);
      })
      .catch(() => {
        if (cancelled) return;
        if (cached) {
          setUsedCache(true);
        } else {
          setError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [cardId, token, reloadKey]);

  const handleBack = useCallback(() => {
    if (location.state?.fromStory) {
      navigate(-1);
    } else {
      navigate('/');
    }
  }, [location.state, navigate]);

  const retry = () => setReloadKey((value) => value + 1);

  const submitReport = async (e) => {
    e.preventDefault();
    const reason = reportText.trim();
    if (!reason) {
      setReportError(t('detail_reason_required'));
      return;
    }
    if (!token || !card?.id || reporting) return;
    setReporting(true);
    setReportError('');
    try {
      await api.reportCard(token, card.id, reason);
      setReported(true);
      setReportOpen(false);
      setReportText('');
      setCard((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, stage: 'reported', status: 'pending_review' };
        cacheCard(updated);
        return updated;
      });
    } catch {
      setReportError(t('detail_report_error'));
    } finally {
      setReporting(false);
    }
  };

  const header = (
    <header className="flex items-center gap-2">
      <button
        type="button"
        onClick={handleBack}
        aria-label={t('back')}
        className="icon-btn border border-white/20 bg-white/10"
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      <h1 className="font-display text-[20px] text-white">{t('detail_title')}</h1>
    </header>
  );

  if (loading && !card) {
    return (
      <div className="app-bg min-h-[100dvh] px-4 pb-12 pt-4">
        <div className="mx-auto w-full max-w-md">
          {header}
          <div className="mt-5" role="status" aria-label={t('loading')}>
            <SkeletonCard lines={4} />
            <div className="mt-4">
              <SkeletonCard lines={3} />
            </div>
            <p className="mt-4 text-center text-sm text-white">{t('loading')}</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !card) {
    return (
      <div className="app-bg min-h-[100dvh] px-4 pb-12 pt-4">
        <div className="mx-auto w-full max-w-md">
          {header}
          <GlassCard className="mt-6 p-7 text-center" role="alert">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-danger/15 text-danger">
              <AlertTriangle className="h-7 w-7" aria-hidden="true" />
            </div>
            <p className="mt-4 font-display text-[20px] leading-snug text-white">{t('detail_error')}</p>
            <div className="mt-6 flex flex-col gap-3">
              <button type="button" onClick={retry} className="btn-primary w-full">
                <RefreshCw className="h-5 w-5" aria-hidden="true" />
                <span>{t('retry')}</span>
              </button>
              <button type="button" onClick={handleBack} className="btn-secondary w-full">
                {t('back')}
              </button>
            </div>
          </GlassCard>
        </div>
      </div>
    );
  }

  const affectsMeta = AFFECTS_META[card.affects] || AFFECTS_META.maybe;
  const AffectsIcon = affectsMeta.Icon;
  const showReason = language === 'en' && card.affects !== 'no' && Boolean(card.reason);
  const sources = card.sources || [];
  const history = card.history || [];
  const hasRuleTrack = card.interest === 'rules' && RULE_STAGES.includes(card.stage);

  return (
    <div className="app-bg min-h-[100dvh] px-4 pb-12 pt-4">
      <div className="mx-auto w-full max-w-md">
        {header}

        {(usedCache || (!online && card)) && (
          <div className="mt-4">
            <OfflineBanner message={t('offline_banner')} />
          </div>
        )}

        <main className="mt-4">
          <div className="rounded-[24px]" style={{ background: interestGradient(card.interest) }}>
            <LiquidGlass contentClassName="p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
                {card.interest === 'rules' && <StageBadge stage={card.stage} />}
                {card.interest === 'alerts' && (
                  <span className="inline-flex items-center rounded-full border border-[#FFC857]/50 bg-[#FFC857]/15 px-2.5 py-1 text-xs font-bold leading-none text-[#FFC857]">
                    {t('interest_alerts')}
                  </span>
                )}
                <span className="text-sm font-medium text-text-soft">
                  {t(`region_${card.region || 'central'}`)}
                </span>
              </div>

              <h2 className="mt-4 font-display text-[28px] leading-tight text-white">{card.headline}</h2>
              <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-white/90">
                {card.summary}
              </p>

              <div className="mt-4 flex items-start gap-2.5 border-t border-white/10 pt-4">
                <AffectsIcon
                  className={`mt-0.5 h-5 w-5 shrink-0 ${affectsMeta.color}`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-base font-bold leading-snug text-white">{t(affectsMeta.key)}</p>
                  {showReason && (
                    <p className="mt-0.5 text-sm leading-relaxed text-text-soft">{card.reason}</p>
                  )}
                </div>
              </div>
            </LiquidGlass>
          </div>

          <GlassCard className="mt-4 p-5 sm:p-6">
            {card.action && (
              <section aria-labelledby="detail-action-heading">
                <h3
                  id="detail-action-heading"
                  className="flex items-center gap-2 font-display text-[20px] leading-snug text-white"
                >
                  <ListChecks className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                  {t('detail_what_to_do')}
                </h3>
                <p className="mt-2.5 whitespace-pre-line text-base leading-relaxed text-white/90">
                  {card.action}
                </p>
              </section>
            )}

            {(hasRuleTrack || card.effective_date) && (
              <section
                aria-labelledby="detail-rule-heading"
                className={card.action ? 'mt-5 border-t border-white/10 pt-5' : ''}
              >
                <h3
                  id="detail-rule-heading"
                  className="font-display text-[20px] leading-snug text-white"
                >
                  {t('detail_rule_progress')}
                </h3>
                {hasRuleTrack && (
                  <div className="mt-3 rounded-2xl border border-white/10 bg-[#121214]/50 px-3 pb-2.5 pt-3">
                    <RuleTrack stage={card.stage} />
                  </div>
                )}
                {card.effective_date && (
                  <p className="mt-3 flex items-center gap-2 text-sm text-text-soft">
                    <CalendarDays className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <span>
                      {t('detail_effective')}:{' '}
                      <strong className="font-semibold text-white">
                        {formatDate(card.effective_date, language, {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </strong>
                    </span>
                  </p>
                )}
              </section>
            )}

            {sources.length > 0 && (
              <section
                aria-labelledby="detail-sources-heading"
                className={
                  card.action || hasRuleTrack || card.effective_date
                    ? 'mt-5 border-t border-white/10 pt-5'
                    : ''
                }
              >
                <h3
                  id="detail-sources-heading"
                  className="font-display text-[20px] leading-snug text-white"
                >
                  {t('detail_sources')}
                </h3>
                <ul className="mt-3 grid gap-2.5">
                  {sources.map((source, idx) => {
                    const label = source.name || source.url || t('detail_sources');
                    return (
                      <li key={`${source.url || label}-${idx}`} className="surface-soft rounded-2xl">
                        {source.url ? (
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${t('detail_source_aria')}: ${label}`}
                            className="flex min-h-[48px] items-center gap-2.5 px-3.5 py-2.5 text-sm text-white underline-offset-2 hover:underline"
                          >
                            <ExternalLink className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                            <span className="min-w-0 flex-1 break-words leading-snug">{label}</span>
                          </a>
                        ) : (
                          <p className="flex min-h-[48px] items-center gap-2.5 px-3.5 py-2.5 text-sm text-text-soft">
                            <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span className="min-w-0 flex-1 break-words leading-snug">{label}</span>
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {history.length > 0 && (
              <section
                aria-labelledby="detail-history-heading"
                className="mt-5 border-t border-white/10 pt-5"
              >
                <h3
                  id="detail-history-heading"
                  className="flex items-center gap-2 font-display text-[20px] leading-snug text-white"
                >
                  <History className="h-5 w-5 shrink-0 text-text-soft" aria-hidden="true" />
                  {t('detail_history')}
                </h3>
                <ol className="mt-3 grid gap-2">
                  {history.slice(0, 5).map((entry, idx) => {
                    const from = entry.old_stage ? stageLabel(entry.old_stage, language) : '—';
                    const to = entry.new_stage ? stageLabel(entry.new_stage, language) : '—';
                    return (
                      <li
                        key={entry.id || idx}
                        className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm"
                      >
                        <span className="font-medium text-white">
                          {from} → {to}
                        </span>
                        <span className="text-xs text-text-soft">
                          {formatDateTime(entry.changed_at, language)}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </section>
            )}

            <section
              aria-labelledby="detail-report-heading"
              className="mt-5 border-t border-white/10 pt-5"
            >
              <h3 id="detail-report-heading" className="sr-only">
                {t('detail_report')}
              </h3>

              {reported ? (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-2xl border border-success/30 bg-success/10 px-4 py-3.5 text-sm text-white"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
                  <span>{t('detail_report_done')}</span>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setReportOpen((open) => !open);
                      setReportError('');
                    }}
                    aria-expanded={reportOpen}
                    aria-controls="detail-report-form"
                    className="btn-secondary min-h-[44px] w-full px-4 py-2.5 text-sm"
                  >
                    <Flag className="h-4 w-4" aria-hidden="true" />
                    <span>{reportOpen ? t('cancel') : t('detail_report')}</span>
                  </button>

                  {reportOpen && (
                    <form id="detail-report-form" onSubmit={submitReport} className="mt-3">
                      <label htmlFor="detail-report-text" className="mb-1.5 block text-sm font-semibold text-text-soft">
                        {t('detail_report_prompt')}
                      </label>
                      <textarea
                        id="detail-report-text"
                        rows={3}
                        maxLength={500}
                        value={reportText}
                        onChange={(e) => setReportText(e.target.value)}
                        placeholder={t('detail_report_placeholder')}
                        className="field resize-y"
                        aria-invalid={Boolean(reportError) && !reportText.trim()}
                        aria-describedby={reportError ? 'detail-report-error' : undefined}
                      />
                      {reportError && (
                        <p
                          id="detail-report-error"
                          role="alert"
                          className="mt-2 flex items-center gap-1.5 text-sm text-danger"
                        >
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          {reportError}
                        </p>
                      )}
                      <button
                        type="submit"
                        disabled={reporting || !reportText.trim()}
                        className="btn-primary mt-3 w-full"
                      >
                        {reporting ? (
                          <>
                            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                            <span>{t('detail_report_sending')}</span>
                          </>
                        ) : (
                          <span>{t('detail_report_submit')}</span>
                        )}
                      </button>
                    </form>
                  )}
                </>
              )}
            </section>
          </GlassCard>

          <p className="mt-5 flex items-start justify-center gap-1.5 px-4 text-center text-sm leading-relaxed text-white">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('detail_disclaimer')}</span>
          </p>
        </main>
      </div>
    </div>
  );
}
