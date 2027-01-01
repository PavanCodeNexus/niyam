import React, { useId, useMemo } from 'react';
import clsx from 'clsx';

// Image Stream Hero, ported from @ruixen.ui's component on 21st.dev
// (https://21st.dev/@ruixen.ui/components/image-stream-hero) into Niyam.
//
// This repo is a Vite + JSX + Tailwind app (not TypeScript/shadcn), so the
// component lives in src/components/ui/ and is adapted rather than pasted raw:
// - No new dependencies (reuses the existing clsx) and no shadcn migration.
// - Local wrapped-toned recap tiles under /stream/ replace the demo CDN photos,
//   so the corridor works offline and never hotlinks third-party images.
// - The corridor is decorative (aria-hidden), so screen readers skip it.
// - Reduced motion pauses the corridor mid-flight instead of flattening it.
//
// Geometry of the corridor (from the original component). Every length is
// `cqw` — a percentage of the container's width — so the corridor keeps its
// proportions at any size.
//
// 1. Depth is authored as apparent size, geometrically: each card is a constant
//    ratio bigger than the one behind it, all the way out. This keeps the ribbon
//    solid near the exit.
// 2. The rails open hard in the first stretch and then hold (`fan` > 1), so the
//    ribbon leaves the centre as a flat band, bends once, then runs diagonally.
// 3. Neither end of the loop is ever on screen. `railBirth` is negative so a
//    newborn card starts across the axis and sweeps back through the centre.

const PATH = {
  perspective: 30,
  cardWidth: 18,
  cardHeight: 25,
  cardRadius: 0.4,
  birthHeight: 2.6,
  exitHeight: 46,
  railBirth: -11,
  railExit: 44,
  fan: 3.3,
  turnBirth: 6,
  turnExit: 28,
  stops: 24,
};

/** Sample the path once so the CSS keyframes trace the real curve. */
function keyframes(dir, name, p) {
  const steps = [];
  for (let s = 0; s <= p.stops; s++) {
    const u = s / p.stops;
    const scale = (p.birthHeight / p.cardHeight) * Math.pow(p.exitHeight / p.birthHeight, u);
    const z = p.perspective * (1 - 1 / scale);
    const rail = p.railExit - (p.railExit - p.railBirth) * Math.pow(1 - u, p.fan);
    const turn = p.turnBirth + (p.turnExit - p.turnBirth) * u;
    steps.push(
      `${(u * 100).toFixed(2)}%{transform:translate3d(${(dir * rail).toFixed(2)}cqw,0,${z.toFixed(
        2
      )}cqw) rotateY(${(-dir * turn).toFixed(2)}deg)}`
    );
  }
  return `@keyframes ${name}{${steps.join('')}}`;
}

export default function ImageStreamHero({
  images = [],
  cards = 9,
  speed = 18,
  axis = 55,
  path,
  children,
  className = '',
  style,
  ...rest
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const right = `ish-r-${id}`;
  const left = `ish-l-${id}`;
  const card = `ish-c-${id}`;
  const cardCount = Math.max(1, cards);

  const p = useMemo(() => ({ ...PATH, ...path }), [path]);

  const css = useMemo(
    () =>
      `${keyframes(1, right, p)}${keyframes(-1, left, p)}` +
      // Pausing (not removing) keeps the corridor whole: each card is dropped
      // mid-flight by its negative delay, so it freezes as a finished still.
      // The global reduced-motion rule in index.css uses !important, so the
      // paused corridor restores its duration/iteration here with !important.
      `@media (prefers-reduced-motion: reduce) { .${card} { animation-duration: ${speed}s !important; animation-iteration-count: infinite !important; animation-play-state: paused !important; } }`,
    [right, left, card, p, speed]
  );

  return (
    <div
      className={clsx('relative overflow-hidden', className)}
      {...rest}
      style={{ containerType: 'inline-size', ...style }}
    >
      <style>{css}</style>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          perspective: `${p.perspective}cqw`,
          perspectiveOrigin: `50% ${axis}%`,
        }}
      >
        <div className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }}>
          {[right, left].map((name) =>
            Array.from({ length: cardCount }, (_, i) => {
              // Both rails walk the same sequence, so the left side mirrors
              // the right at every depth.
              const img = images.length ? images[i % images.length] : null;
              return (
                <div
                  key={`${name}-${i}`}
                  className={clsx(card, 'absolute overflow-hidden')}
                  style={{
                    left: '50%',
                    top: `${axis}%`,
                    width: `${p.cardWidth}cqw`,
                    height: `${p.cardHeight}cqw`,
                    marginLeft: `${-p.cardWidth / 2}cqw`,
                    marginTop: `${-p.cardHeight / 2}cqw`,
                    borderRadius: `${p.cardRadius}cqw`,
                    animation: `${name} ${speed}s linear infinite`,
                    // Negative delay drops each card mid-flight, so the
                    // corridor is already full on the first frame.
                    animationDelay: `${-(i * speed) / cardCount}s`,
                    backfaceVisibility: 'hidden',
                  }}
                >
                  {img ? (
                    <img
                      src={img.src}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                      draggable={false}
                    />
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </div>

      {children}
    </div>
  );
}
