import React, { useId } from 'react';

// Liquid Glass, ported from @suraj-xd's component on 21st.dev
// (https://21st.dev/@suraj-xd/components/liquid-glass) into Niyam.
//
// This repo is a Vite + JSX + Tailwind app (not TypeScript/shadcn), so the
// component lives in src/components/ui/ and is adapted rather than pasted raw:
// - No new dependencies; the single component is JSX + CSS classes.
// - The surface uses the wrapped theme tokens in docs/UIUX.md: ink/navy tint
//   (#121214, #12172B), white edge (#FFFFFF) and lime/mint highlight
//   (#E6FF55, #5EF2C8) instead of the original 25% white fill, so white text
//   keeps 4.5:1+ contrast on every interest gradient.
// - One backdrop-blurred layer per surface, so the "max two blurred layers"
//   rule still holds and .glass is never nested.
// - The SVG filter gets a unique id per instance, so multiple cards can coexist.
// - 200 ms ease-out motion; reduced-motion disables the interactive scale.
// - The demo-only dock, remote icon URLs and stock photos are intentionally left out.

function LiquidGlassFilter({ filterId }) {
  return (
    <svg
      className="pointer-events-none absolute h-0 w-0 overflow-hidden"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter
          id={filterId}
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          filterUnits="objectBoundingBox"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.001 0.005"
            numOctaves="1"
            seed="17"
            result="turbulence"
          />
          <feComponentTransfer in="turbulence" result="mapped">
            <feFuncR type="gamma" amplitude="1" exponent="10" offset="0.5" />
            <feFuncG type="gamma" amplitude="0" exponent="1" offset="0" />
            <feFuncB type="gamma" amplitude="0" exponent="1" offset="0.5" />
          </feComponentTransfer>
          <feGaussianBlur in="turbulence" stdDeviation="3" result="softMap" />
          <feSpecularLighting
            in="softMap"
            surfaceScale="5"
            specularConstant="1"
            specularExponent="100"
            lightingColor="white"
            result="specLight"
          >
            <fePointLight x="-200" y="-200" z="300" />
          </feSpecularLighting>
          <feComposite
            in="specLight"
            operator="arithmetic"
            k1="0"
            k2="1"
            k3="1"
            k4="0"
            result="litImage"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="softMap"
            scale="200"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}

export default function LiquidGlass({
  children,
  className = '',
  contentClassName = '',
  style = {},
  href,
  target = '_blank',
  interactive = false,
  ...rest
}) {
  const rawId = useId();
  const filterId = `lg-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const card = (
    <div
      className={`lg-root relative isolate overflow-hidden rounded-[24px] text-white ${
        interactive
          ? 'liquid-glass-interactive cursor-pointer transition-transform duration-200 ease-out hover:scale-[1.01] active:scale-[0.985]'
          : ''
      } ${className}`}
      style={style}
      {...rest}
    >
      <LiquidGlassFilter filterId={filterId} />

      {/* Refraction: the surface's single backdrop-blurred layer. */}
      <div
        aria-hidden="true"
        className="lg-distort pointer-events-none absolute inset-0 z-0 rounded-[24px]"
        style={{ filter: `url(#${filterId})`, isolation: 'isolate' }}
      />

      {/* Tint: UIUX.md glass fill + hairline border keep text readable. */}
      <div
        aria-hidden="true"
        className="lg-tint pointer-events-none absolute inset-0 z-10 rounded-[24px]"
      />

      {/* Specular edge from the original component, softened with wrapped white/lime. */}
      <div
        aria-hidden="true"
        className="lg-specular pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[24px]"
        style={{
          background:
            'linear-gradient(135deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0) 34%, rgba(255, 255, 255, 0) 70%, rgba(230, 255, 85, 0.16))',
        }}
      />

      <div className={`relative z-30 ${contentClassName}`}>{children}</div>
    </div>
  );

  if (href) {
    return (
      <a href={href} target={target} rel="noopener noreferrer" className="block rounded-[24px]">
        {card}
      </a>
    );
  }
  return card;
}
