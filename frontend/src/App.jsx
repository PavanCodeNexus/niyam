import React, { useState, useEffect, createContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';

// Components
import Onboarding from './components/Onboarding';
import Home from './components/Home';
import Story from './components/Story';
import Detail from './components/Detail';
import EndScreen from './components/EndScreen';
import Settings from './components/Settings';

// Shared language context
export const LanguageContext = createContext({ language: 'en', setLanguage: () => {} });

export default function App() {
  const [language, setLanguage] = useState('en');
  const [user, setUser] = useState(null);

  // Load user from localStorage on startup
  useEffect(() => {
    const saved = localStorage.getItem('niyam_user');
    if (saved) {
      try {
        setUser(JSON.parse(saved));
      } catch {}
    }
    const savedLang = localStorage.getItem('niyam_language');
    if (savedLang) setLanguage(savedLang);
  }, []);

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      <BrowserRouter>
        <div className="min-h-screen bg-[#0B1030] text-white">
          <Routes>
            <Route path="/" element={<Home user={user} setUser={setUser} />} />
            <Route path="/onboarding" element={<Onboarding setUser={setUser} />} />
            <Route path="/story" element={<Story user={user} />} />
            <Route path="/story/:cardIndex" element={<Story user={user} />} />
            <Route path="/detail/:cardId" element={<Detail />} />
            <Route path="/end" element={<EndScreen />} />
            <Route path="/settings" element={<Settings user={user} setUser={setUser} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </LanguageContext.Provider>
  );
}
