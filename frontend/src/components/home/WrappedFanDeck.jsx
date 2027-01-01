import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ChevronRight, Newspaper, Play } from 'lucide-react';

import { useApp } from '../../App';
import WrappedStageBadge from './WrappedStageBadge';

function CardHeader({ card, t }) {
  const isAlert = card.interest === 'alerts';
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Only rule cards have a lifecycle stage badge; reports/news/alerts show their label only. */}
      {card.interest === 'rules' && <WrappedStageBadge stage={card.stage} />}
      <span
        className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-bold leading-none ${
          isAlert
            ? 'border-[#FFC857]/50 bg-[#FFC857]/15 text-[#FFC857]'
            : 'border-white/20 bg-white/10 text-white'
        }`}
      >
        {t(`interest_${card.interest}`)}
      </span>
    </div>
  );
}

function CardBody({ card, t, isFront = false }) {
  const sourceName = (card.sources || []).find(
    (source) => source?.name && source.name !== 'Source'
  )?.name;
  // Show "Affects you" only with a computed yes AND a supporting reason from the API.
  const showAffects = isFront && card.affects_you === 'yes' && Boolean(card.reason);

  return (
    <div className="min-w-0">
      <CardHeader card={card} t={t} />
      <h2 className="wrapped-card-headline mt-4 font-display text-[24px] font-bold leading-tight text-white">
        {card.headline}
      </h2>
      {isFront && (sourceName || showAffects) && (
        <div className="mt-4 space-y-3">
          {sourceName && (
            <p className="flex items-start gap-1.5 text-xs leading-snug text-[#C9CEF0]">
              <Newspaper
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5EF2C8]"
                aria-hidden="true"
              />
              <span className="min-w-0">
                {t('story_source')}:{' '}
                <span className="font-bold text-white">{sourceName}</span>
              </span>
            </p>
          )}
          {showAffects && (
            <div className="flex items-start gap-2">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[#5EF2C8]"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-xs font-extrabold leading-tight text-[#5EF2C8]">
                  {t('story_affects_yes')}
                </p>
                <p className="mt-0.5 text-sm leading-snug text-white">{card.reason}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Fanned stack of up to 3 story cards. The whole stack is one keyboard-accessible
// link that opens the current/latest recap (same destination as the main pill button).
export default function WrappedFanDeck({ cards, to, latest = false }) {
  const { t } = useApp();
  const visible = (cards || []).slice(0, 3);
  if (!visible.length) return null;

  const [front, backOne, backTwo] = visible;

  return (
    <div className="wrapped-deck">
      <Link
        to={to}
        className="wrapped-deck-link"
        aria-label={t(latest ? 'home_deck_aria_latest' : 'home_deck_aria', {
          headline: front.headline,
        })}
      >
        {backTwo && (
          <div aria-hidden="true" className="wrapped-deck-card wrapped-deck-back wrapped-deck-back--2 p-5">
            <CardBody card={backTwo} t={t} />
          </div>
        )}
        {backOne && (
          <div aria-hidden="true" className="wrapped-deck-card wrapped-deck-back wrapped-deck-back--1 p-5">
            <CardBody card={backOne} t={t} />
          </div>
        )}

        <div className="wrapped-deck-card wrapped-deck-front wrapped-glass p-5 sm:p-6">
          <CardBody card={front} t={t} isFront />
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/15 pt-4">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
              <span
                aria-hidden="true"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#E6FF55] text-[#121214]"
              >
                <Play className="h-4 w-4 fill-current" />
              </span>
              {t(latest ? 'home_deck_tap_latest' : 'home_deck_tap')}
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-[#C9CEF0]" aria-hidden="true" />
          </div>
        </div>
      </Link>
    </div>
  );
}
