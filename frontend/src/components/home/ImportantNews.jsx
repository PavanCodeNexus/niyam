import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Newspaper } from 'lucide-react';

import { useApp } from '../../App';
import WrappedStageBadge from './WrappedStageBadge';

const CATEGORY_KEYS = [
  'all',
  'politics',
  'entertainment',
  'sports',
  'tech',
  'world',
  'karnataka',
  'bengaluru',
  'ai',
];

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

function CardRow({ card, t }) {
  const sourceName = (card.sources || []).find(
    (source) => source?.name && source.name !== 'Source'
  )?.name;
  return (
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
  );
}

const TabButton = React.forwardRef(({ cat, label, active, setActive }, ref) => {
  const isActive = active === cat;
  return (
    <button
      ref={ref}
      role="tab"
      aria-selected={isActive}
      aria-controls={`important-panel-${cat}`}
      id={`important-tab-${cat}`}
      tabIndex={isActive ? 0 : -1}
      onClick={() => setActive(cat)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setActive(cat);
        }
      }}
      className={`min-h-[44px] px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
        isActive
          ? 'bg-white/10 text-white border border-white/20 shadow-[0_2px_0_rgba(230,255,85,0.35)]'
          : 'text-[#C9CEF0]/70 hover:text-white hover:bg-white/5 border border-transparent'
      }`}
    >
      {label}
    </button>
  );
});

function EmptyState({ category, t }) {
  return (
    <div className="wrapped-info py-6 text-center">
      <p className="text-sm leading-relaxed text-[#C9CEF0]">
        {category === 'all'
          ? t('home_category_empty_all')
          : t('home_category_empty', { category: t(`home_category_${category}`) })}
      </p>
    </div>
  );
}

// Extra published cards below today's recap. Solid ink surface (no blur) to
// keep Home within the blur budget; the All tab is the personalised feed and
// each category tab shows up to 5 newest published cards in that category.
// Rows are 44px+ links to the Detail screen.
export default function ImportantNews({ cards, byCategory }) {
  const { t } = useApp();
  const tabRefs = useRef({});
  const [active, setActive] = useState('all');

  const byCat = useMemo(() => byCategory || {}, [byCategory]);
  const cardsFor = useMemo(
    () =>
      CATEGORY_KEYS.reduce((acc, key) => {
        acc[key] = key === 'all' ? (cards || []) : (byCat[key] || []);
        return acc;
      }, {}),
    [cards, byCat]
  );
  const currentCards = cardsFor[active];

  const hasAny = useMemo(
    () =>
      CATEGORY_KEYS.some((key) => cardsFor[key].length > 0),
    [cardsFor]
  );
  if (!hasAny) return null;

  // Move tab focus with arrow keys and activate the focused tab.
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const keys = CATEGORY_KEYS;
      const idx = keys.indexOf(active);
      const next =
        e.key === 'ArrowRight' ? keys[(idx + 1) % keys.length] : keys[(idx - 1 + keys.length) % keys.length];
      const el = tabRefs.current[next];
      if (el) {
        el.focus();
        setActive(next);
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [active]);

  return (
    <section className="mt-8" aria-labelledby="important-news-heading">
      <h2 id="important-news-heading" className="mb-3 font-display text-[22px] font-bold text-white">
        {t('home_important')}
      </h2>
      <div className="wrapped-info overflow-hidden">
        <div
          role="tablist"
          aria-label={t('home_important')}
          className="flex gap-2 overflow-x-auto px-4 py-3 [&::-webkit-scrollbar]:hidden"
        >
          {CATEGORY_KEYS.map((cat) => (
            <TabButton
              key={cat}
              cat={cat}
              label={t(`home_category_${cat}`)}
              active={active}
              setActive={setActive}
              ref={(el) => {
                tabRefs.current[cat] = el;
              }}
            />
          ))}
        </div>
        <div
          role="tabpanel"
          id={`important-panel-${active}`}
          aria-labelledby={`important-tab-${active}`}
          className="mt-4"
        >
          {currentCards.length ? (
            <ul className="divide-y divide-white/10">
              {currentCards.map((card) => (
                <li key={card.id}>
                  <CardRow card={card} t={t} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState category={active} t={t} />
          )}
        </div>
      </div>
    </section>
  );
}
