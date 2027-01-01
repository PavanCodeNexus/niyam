import React, { useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { useApp } from '../App';
import { LiquidNavbar, NimbusIcons } from './ui/liquid-glass-navbar';

function activeTab(pathname) {
  if (pathname.startsWith('/story') || pathname === '/end') return 1;
  if (pathname.startsWith('/settings')) return 2;
  return 0;
}

// Persistent primary navigation for Home, Recap (Story) and Settings.
// Mounted once in App so the liquid active drop animates between tabs instead
// of remounting on each screen. Solid electric-blue strip + ink pills keeps
// Home's no-blur budget intact.
export default function AppNavbar() {
  const { user, t, language } = useApp();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const active = activeTab(pathname);

  const items = useMemo(
    () => [
      { label: t('home'), href: '/', icon: NimbusIcons.home, fx: 'glow' },
      { label: t('nav_recap'), href: '/story', icon: NimbusIcons.recap, fx: 'spin' },
      { label: t('settings'), href: '/settings', icon: NimbusIcons.settings, fx: 'wave' },
    ],
    [t]
  );

  if (!user) return null;

  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-[#2B3BFF] px-4 pb-2 pt-4">
      <div className="mx-auto flex w-full max-w-md items-center justify-between gap-2">
        <Link
          to="/"
          aria-label={t('app_name')}
          className="flex min-h-[56px] min-w-[44px] shrink-0 items-center gap-2 rounded-full border border-white/[0.14] bg-[#121214] pl-2 pr-3 shadow-[0_14px_32px_rgba(18,18,20,0.28)] transition-colors hover:bg-[#1a1b22]"
        >
          <span
            aria-hidden="true"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#E6FF55] font-display text-base font-extrabold leading-none text-[#121214]"
          >
            {language === 'kn' ? 'ನಿ' : 'N'}
          </span>
          <span className="font-display text-base font-bold tracking-tight text-white">
            {t('app_name')}
          </span>
        </Link>
        <LiquidNavbar
          items={items}
          active={active}
          tone="dark"
          ariaLabel={t('nav_aria')}
          onNavigate={(href, index) => {
            if (index === active) {
              // Tapping Recap while already in the recap flow restarts today's
              // recap from the first card (including from the End screen).
              if (index === 1 && (pathname !== '/story' || search)) navigate('/story');
              return;
            }
            navigate(href);
          }}
          className="niyam-liquid-nav"
        />
      </div>
    </header>
  );
}
