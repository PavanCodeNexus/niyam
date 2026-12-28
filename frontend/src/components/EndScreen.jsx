import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { LanguageContext } from '../App';

export default function EndScreen() {
  const { language } = useContext(LanguageContext);
  const navigate = useNavigate();

  const t = (en, kn) => (language === 'kn' ? kn : en);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#2B1E7A] to-[#0E5E6F] p-4 flex flex-col items-center justify-center text-center">
      <div className="glass rounded-3xl p-10 max-w-md">
        <div className="text-6xl mb-6">✅</div>
        <h1 className="text-3xl font-bold mb-4">{t("You're updated", 'ನೀವು ಅಪ್‌ಡೇಟ್')}</h1>
        <p className="text-text-soft mb-8">{t('You caught up on today\'s rule changes.', 'ನೀವು ಇಂದಿನ ನಿಯಮ ಬದಲಾವಣೆಗಳನ್ನು ಅರेखಿಸಿದೀರு.')}</p>

        <div className="mb-8 p-4 bg-white/10 rounded-xl border border-white/10">
          <div className="flex items-center justify-between mb-3">
            <span className="text-text-soft text-sm">{t('Streak', 'ಶ್ರೇಣಿ')}</span>
            <span className="text-[#FFC857] text-2xl font-bold">3</span>
          </div>
          <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
            <div className="bg-[#FFC857] h-full rounded-full w-[60%]" />
          </div>
        </div>

        <div className="space-y-3">
          <button onClick={() => navigate('/home')} className="glass rounded-xl px-8 py-3 border border-accent text-[#FFC857] font-bold hover:bg-white/10 w-full">
            {t('View recap again', 'ರécuಪ್ ಮತ್ತೊಮ್ಮೆ ನೋಡಿ')}
          </button>
          <button onClick={() => navigate('/settings')} className="glass rounded-xl px-8 py-3 text-white font-bold hover:bg-white/10 w-full">
            {t('Settings', 'ಸettaingar') + 's'}
          </button>
          <button className="text-xs text-text-soft mt-4 hover:text-white">{t('Share this recap', 'ಈ ರécuಪ್ ಅನ್ನು ಹಂಚಿಕೊಳ್ಳಿ')}</button>
        </div>
      </div>
    </div>
  );
}
