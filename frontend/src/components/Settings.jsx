import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LanguageContext } from '../App';

export default function Settings({ user, setUser }) {
  const { language, setLanguage } = useContext(LanguageContext);
  const navigate = useNavigate();
  const [readTime, setReadTime] = useState(user?.read_time || '22:00');
  const [lang, setLang] = useState(language || 'en');

  const t = (en, kn) => (lang === 'kn' ? kn : en);

  useEffect(() => {
    setLang(language || 'en');
  }, [language]);

  const handleSave = async () => {
    try {
      const token = user?.token || localStorage.getItem('niyam_token');
      const res = await fetch(`${API_BASE}/api/v1/users/me`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ read_time: readTime, language: lang }),
      });
      if (res.ok) {
        const data = await res.json();
        const updatedUser = { ...user, ...data };
        setUser(updatedUser);
        localStorage.setItem('niyam_user', JSON.stringify(updatedUser));
        setLanguage(lang);
        alert(lang === 'en' ? 'Settings saved!' : 'ಸettaingar conserve!'.replace('settaingar', 'ಸettaingar'));
      }
    } catch (err) {
      console.error('Failed to save settings', err);
    }
  };

  const handleDelete = async () => {
    if (!confirm(t('Delete all your data? This cannot be undone.', 'ನಿಮ್ಮ ಎಲ್ಲಾ ಡೇಟಾವನ್ನು ಅಳಿಸಬೇಕಾ? ಇದನ್ನು ರದ್ದು ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ.'))) {
      return;
    }
    try {
      const token = user?.token || localStorage.getItem('niyam_token');
      await fetch(`${API_BASE}/api/v1/users/me`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      localStorage.removeItem('niyam_user');
      localStorage.removeItem('niyam_language');
      setUser(null);
      navigate('/');
    } catch (err) {
      console.error('Failed to delete user', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1030] p-4">
      <header className="mb-8">
        <button onClick={() => navigate('/home')} className="text-text-soft text-sm hover:text-white">← Back</button>
        <h1 className="text-2xl font-bold mt-2">{t('Settings', 'ಸettaingar') + 's'}</h1>
      </header>

      <div className="glass rounded-3xl p-8 max-w-lg mx-auto">
        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-4">{t('Language', 'ಭಾಷೆ')}</h2>
          <div className="flex gap-4">
            <button
              onClick={() => setLang('en')}
              className={`flex-1 glass rounded-xl py-3 border-2 text-center ${lang === 'en' ? 'border-accent bg-white/10' : 'border-glass-border'}`}
            >
              English
            </button>
            <button
              onClick={() => setLang('kn')}
              className={`flex-1 glass rounded-xl py-3 border-2 text-center ${lang === 'kn' ? 'border-accent bg-white/10' : 'border-glass-border'}`}
            >
              ಕನ್ನಡ
            </button>
          </div>
        </div>

        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-4">{t('Reading time (IST)', 'ಓದುವ ಸಮಯ (IST)')}</h2>
          <input
            type="time"
            value={readTime}
            onChange={(e) => setReadTime(e.target.value)}
            className="w-full glass rounded-xl px-4 py-3 text-white border border-glass-border"
          />
        </div>

        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-4">{t('Profile', 'ಪ್ರೊಫೈಲ್')}</h2>
          <p className="text-text-soft text-sm">{user?.profile || t('Not set', 'ಸెట్ ಮಾಡಿಲ್ಲ')}</p>
        </div>

        <button onClick={handleSave} className="w-full glass rounded-xl px-6 py-3 bg-accent text-[#0B1030] font-bold hover:opacity-90 mb-6">
          {t('Save changes', 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ')}
        </button>

        <button onClick={handleDelete} className="w-full glass rounded-xl px-6 py-3 text-[#FFA3A3] font-bold hover:bg-red-500/10 border border-[#FFA3A3]/30">
          {t('Delete my data', 'ನನ್ನ ಡೇಟಾವನ್ನು ಅಳಿಸಿ')}
        </button>
      </div>
    </div>
  );
}

const API_BASE = import.meta.env.VITE_API_BASE || '';
