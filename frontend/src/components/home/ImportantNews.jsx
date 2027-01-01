import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Newspaper } from 'lucide-react';

import { useApp } from '../../App';
import WrappedStageBadge from './WrappedStageBadge';

function InterestLabel({ card, t }) {
  const isAlert = card.interest === 'alerts';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-bold leading-none ${
        isAlert
          ? 'border-[#FFC857]/50 bg-[#FFC857]/15 text-[#FFC857]'
          : 'border-white/20 bg-white/10 text-white'
      }`}
    >
      {t(`interest_${card.interest}`)}
    </span>
  );
}

// Extra published cards below today's recap. Solid ink surface (no blur) to
// keep Home within the blur budget; rows are 44px+ links to the Detail screen.
export default function ImportantNews({ cards }) {
  const { t } = useApp();
  if (!cards?.length) return null;

  return (
    <section className="mt-8" aria-labelledby="important-news-heading">
      <h2 id="important-news-heading" className="mb-3 font-display text-[22px] font-bold text-white">
        {t('home_important')}
      </h2>
      <div className="wrapped-info overflow-hidden">
        <ul className="divide-y divide-white/10">
          {cards.map((card) => {
            const sourceName = (card.sources || []).find(
              (source) => source?.name && source.name !== 'Source'
            )?.name;
            return (
              <li key={card.id}>
                <Link
                  to={`/detail/${encodeURIComponent(card.id)}`}
                  aria-label={t('home_open_important_aria', { headline: card.headline })}
                  className="flex min-h-[76px] items-center gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.06]"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      {card.interest === 'rules' && <WrappedStageBadge stage={card.stage} />}
                      <InterestLabel card={card} t={t} />
                    </span>
                    <span className="mt-2 block text-base font-bold leading-snug text-white">
                      {card.headline}
                    </span>
                    {sourceName && (
                      <span className="mt-1 flex items-center gap-1.5 text-xs leading-snug text-[#C9CEF0]">
                        <Newspaper
                          className="h-3.5 w-3.5 shrink-0 text-[#5EF2C8]"
                          aria-hidden="true"
                        />
                        <span className="min-w-0 break-words">{sourceName}</span>
                      </span>
                    )}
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
