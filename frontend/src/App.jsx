import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';

import { api } from './lib/api';
import { getT } from './lib/i18n';
import {
  getStoredUser,
  saveStoredUser,
  clearStoredUser,
  getStoredLanguage,
  saveStoredLanguage,
  clearLocalData,
} from './lib/storage';

import AppNavbar from './components/AppNavbar';
import Onboarding from './components/Onboarding';
import Home from './components/Home';
import Story from './components/Story';
import Detail from './components/Detail';
import EndScreen from './components/EndScreen';
import Settings from './components/Settings';

export const AppContext = createContext(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppContext');
  return ctx;
}

function detectDefaultLanguage() {
  const stored = getStoredLanguage();
  if (stored === 'en' || stored === 'kn') return stored;
  if (typeof navigator !== 'undefined' && /^kn\b/i.test(navigator.language || '')) return 'kn';
  return 'en';
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppRoutes() {
  const { user } = useApp();
  const { pathname } = useLocation();
  const gate = (element) => (user ? element : <Navigate to="/onboarding" replace />);
  const showNav =
    Boolean(user) &&
    (pathname === '/' ||
      pathname === '/story' ||
      pathname.startsWith('/story/') ||
      pathname === '/end' ||
      pathname === '/settings');

  return (
    <>
      {showNav && <AppNavbar />}
      <Routes>
        <Route path="/onboarding" element={user ? <Navigate to="/" replace /> : <Onboarding />} />
        <Route path="/" element={gate(<Home />)} />
        <Route path="/story" element={gate(<Story />)} />
        <Route path="/story/:cardIndex" element={gate(<Story />)} />
        <Route path="/detail/:cardId" element={gate(<Detail />)} />
        <Route path="/end" element={gate(<EndScreen />)} />
        <Route path="/settings" element={gate(<Settings />)} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default function App() {
  const [user, setUser] = useState(() => getStoredUser());
  const [language, setLanguageState] = useState(() => {
    const stored = getStoredUser();
    return stored?.language === 'kn' || stored?.language === 'en' ? stored.language : detectDefaultLanguage();
  });
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));

  const t = useMemo(() => getT(language), [language]);

  // Sync the document language so Kannada line-height + screen reader labels follow.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Refresh the saved user once on load (picks up interests / read_time / language changes).
  useEffect(() => {
    const saved = getStoredUser();
    if (!saved?.token) return;
    let cancelled = false;
    api
      .getMe(saved.token)
      .then((me) => {
        if (cancelled) return;
        const merged = {
          ...saved,
          ...me,
          token: saved.token,
          interests: me.interests || saved.interests || [],
          read_time: (me.read_time || saved.read_time || '08:00').slice(0, 5),
        };
        saveStoredUser(merged);
        setUser(merged);
        if (merged.language === 'en' || merged.language === 'kn') {
          setLanguageState(merged.language);
          saveStoredLanguage(merged.language);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        // Only a rejected token logs the user out; offline keeps the cached profile.
        if (err?.status === 401) {
          clearLocalData();
          setUser(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const applyUser = useCallback((nextUser) => {
    if (!nextUser) {
      clearStoredUser();
      setUser(null);
      return;
    }
    saveStoredUser(nextUser);
    setUser(nextUser);
    if (nextUser.language === 'en' || nextUser.language === 'kn') {
      setLanguageState(nextUser.language);
      saveStoredLanguage(nextUser.language);
    }
  }, []);

  const changeLanguage = useCallback(
    (nextLang) => {
      if (nextLang !== 'en' && nextLang !== 'kn') return;
      setLanguageState(nextLang);
      saveStoredLanguage(nextLang);
      setUser((prev) => {
        if (!prev) return prev;
        const next = { ...prev, language: nextLang };
        saveStoredUser(next);
        return next;
      });
    },
    []
  );

  const logout = useCallback(() => {
    clearLocalData();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, applyUser, changeLanguage, logout, language, t, online }),
    [user, applyUser, changeLanguage, logout, language, t, online]
  );

  return (
    <AppContext.Provider value={value}>
      <BrowserRouter>
        <ScrollToTop />
        <div className="min-h-[100dvh] bg-[#2B3BFF] text-white">
          <AppRoutes />
        </div>
      </BrowserRouter>
    </AppContext.Provider>
  );
}
