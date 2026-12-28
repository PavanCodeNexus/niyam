import React, { useState, useContext, useNavigate } from 'react';
import { LanguageContext } from '../App';

const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ' },
];

const INTERESTS = [
  { id: 'rules', label: 'Rules', labelKn: 'ನಿಯಮಗಳು' },
  { id: 'politics', label: 'Politics', labelKn: 'ರಾಜಕೀಯ' },
  { id: 'sports', label: 'Sports', labelKn: 'ಕ್ರೀಡೆ' },
  { id: 'tech', label: 'Tech', labelKn: 'ಟೆಕ್' },
  { id: 'entertainment', label: 'Entertainment', labelKn: 'ಮನರಂಜನೆ' },
];

const PROFILES = [
  { id: 'rider', label: 'Two-wheeler Rider', labelKn: 'ಎರಡು ಚಕ್ರ ಸವಾರಿ'},
  { id: 'student', label: 'Student', labelKn: 'ವಿದ್ಯಾರ್ಥಿ'},
  { id: 'rural', label: 'Rural User', labelKn: 'ಗ್ರಾಮೀಣ'},
];

export default function Onboarding({ setUser }) {
  const { language, setLanguage } = useContext(LanguageContext);
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [interests, setInterests] = useState([]);
  const [profile, setProfile] = useState(null);
  const [readTime, setReadTime] = useState('22:00');

  const t = (en, kn) => (language === 'kn' ? kn : en);

  const handleSave = async () => {
    const payload = {
      language,
      interests,
      profile,
      read_time: readTime,
    };

    try {
      const res = await fetch(`${API_BASE}/api/v1/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      const user = { ...payload, id: data.user_id, token: data.token };
      localStorage.setItem('niyam_user', JSON.stringify(user));
      localStorage.setItem('niyam_language', language);
      setUser(user);
      navigate('/story');
    } catch (err) {
      console.error('Onboarding failed', err);
    }
  };

  const interestLabels = language === 'kn' ? INTERESTS.map(i => ({...i, label: i.labelKn})) : INTERESTS;
  const profileLabels = language === 'kn' ? PROFILES.map(p => ({...p, label: p.labelKn})) : PROFILES;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#2B1E7A] to-[#0E5E6F] p-4">
      <div className="max-w-md mx-auto glass rounded-3xl p-8 backdrop-blur-sm border border-white/20 shadow-2xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Niyam</h1>
          <p className="text-text-soft">{t('Get rule updates that affect you.', 'ನೀವು ಪರಿಣಾಮಿತವಾದ ನಿಯಮಗಳocene ಪಡೆಯಿರಿ.')}</p>
        </div>

        {/* Step 1: Language */}
        {step === 0 && (
          <div className="space-y-6 animate-fade-in">
            <h2 className="text-xl font-semibold">{t('Choose language', 'ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ')}</h2>
            <div className="grid grid-cols-2 gap-4">
              {LANGUAGES.map(lang => (
                <button
                  key={lang.code}
                  onClick={() => { setLanguage(lang.code); setStep(1); }}
                  className={`glass rounded-2xl p-6 text-center border-2 ${language === lang.code ? 'border-accent bg-white/10' : 'border-glass-border'}`}
                >
                  <div className="text-lg font-medium">{lang.native}</div>
                  <div className="text-text-soft text-sm">{lang.name}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Interests */}
        {step === 1 && (
          <div className="space-y-6 animate-fade-in">
            <h2 className="text-xl font-semibold">{t('Select interests', 'ಆಸಕ್ತಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ')}</h2>
            <p className="text-text-soft text-sm">{t('Pick topics you care about', 'ನೀಗೆ ಇಷ್ಟವുള്ള ವಿಷಯಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ')}</p>
            <div className="grid grid-cols-2 gap-3">
              {interestLabels.map(interest => (
                <button
                  key={interest.id}
                  onClick={() => {
                    setInterests(prev => prev.includes(interest.id)
                      ? prev.filter(i => i !== interest.id)
                      : [...prev, interest.id]);
                  }}
                  className={`glass rounded-xl p-4 text-center border-2 capitalize text-sm font-medium transition-all ${interests.includes(interest.id) ? 'border-accent bg-white/10' : 'border-glass-border hover:bg-white/5'}`}
                >
                  {interest.label}
                </button>
              ))}
            </div>
            <div className="flex justify-between">
              <button onClick={() => setStep(0)} className="text-text-soft hover:text-white">{t('Back', 'ಹಿನ್ನಡೆ')}</button>
              <button
                onClick={() => setStep(2)}
                disabled={interests.length === 0}
                className="glass rounded-xl px-6 py-3 bg-accent text-[#0B1030] font-bold hover:opacity-90 disabled:opacity-50"
              >
                {t('Next', 'ಮುಂದೆ')}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Profile */}
        {step === 2 && (
          <div className="space-y-6 animate-fade-in">
            <h2 className="text-xl font-semibold">{t('Who are you?', 'ನೀವು ಯಾರು?')}</h2>
            <p className="text-text-soft text-sm">{t('This helps us show rules that affect you', 'ಇದು ನಿಮಗೆ ಪ್ರಭಾವ ಬೀರುವ ನಿಯಮಗಳನ್ನು ತೋರಿಸಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ')}</p>
            <div className="space-y-3">
              {profileLabels.map(p => (
                <button
                  key={p.id}
                  onClick={() => setProfile(p.id)}
                  className={`glass rounded-xl p-4 text-left border-2 capitalize text-sm font-medium transition-all ${profile === p.id ? 'border-accent bg-white/10' : 'border-glass-border hover:bg-white/5'}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex justify-between">
              <button onClick={() => setStep(1)} className="text-text-soft hover:text-white">{t('Back', 'ಹಿನ್ನಡೆ')}</button>
              <button
                onClick={() => setStep(3)}
                disabled={!profile}
                className="glass rounded-xl px-6 py-3 bg-accent text-[#0B1030] font-bold hover:opacity-90 disabled:opacity-50"
              >
                {t('Next', 'ಮುಂದೆ')}
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Time */}
        {step === 3 && (
          <div className="space-y-6 animate-fade-in">
            <h2 className="text-xl font-semibold">{t('Choose reading time', 'ಓದುವ ಸಮಯ ಆಯ್ಕೆಮಾಡಿ')}</h2>
            <p className="text-text-soft text-sm">{t("We'll send your recap at this time (IST)", 'ಇಸ್ಟ್ ಸಮಯದಲ್ಲಿ ನಿಮ್ಮ ರeceuಪ್ ಕಳುಹಿಸುತ್ತೇವೆ')}</p>
            <div className="flex items-center gap-4">
              <input
                type="time"
                value={readTime}
                onChange={(e) => setReadTime(e.target.value)}
                className="flex-1 glass rounded-xl px-4 py-3 text-white border border-glass-border"
              />
            </div>
            <div className="flex justify-between">
              <button onClick={() => setStep(2)} className="text-text-soft hover:text-white">{t('Back', 'ಹಿನ್ನಡೆ')}</button>
              <button
                onClick={handleSave}
                className="glass rounded-xl px-6 py-3 bg-accent text-[#0B1030] font-bold hover:opacity-90"
              >
                {t('Finish & Get Recap', 'ಅಂತಿಮಗೊಳಿಸಿ ಮತ್ತು ರécuಪ್ ಪಡೆಯಿರಿ')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const API_BASE = import.meta.env.VITE_API_BASE || '';
