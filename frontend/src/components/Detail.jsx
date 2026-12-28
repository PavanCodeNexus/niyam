import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { LanguageContext } from '../App';
import StageBadge from './StageBadge';
import RuleTrack from './RuleTrack';

export default function Detail() {
  const { language, setLanguage } = useContext(LanguageContext);
  const navigate = useNavigate();
  const { cardId } = useParams();
  const [card, setCard] = useState(null);
  const [lang, setLang] = useState(language || 'en');

  useEffect(() => {
    fetchCard();
  }, [cardId]);

  const fetchCard = async () => {
    try {
      const token = localStorage.getItem('niyam_token');
      const res = await fetch(`${API_BASE}/api/v1/cards/${cardId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setCard(data);
        setLang(data.language || 'en');
      }
    } catch (err) {
      console.error('Failed to fetch card detail', err);
    }
  };

  if (!card) {
    return (
      <div className="min-h-screen bg-[#0B1030] flex items-center justify-center p-4">
        <div className="glass rounded-xl p-6">
          <p className="text-text-soft">Loading card...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B1030] p-4">
      <header className="flex items-center justify-between mb-6">
        <button onClick={() => navigate('/home')} className="text-text-soft text-sm hover:text-white">← Back</button>
        <button
          onClick={() => setLang(lang === 'en' ? 'kn' : 'en')}
          className="glass rounded-xl px-4 py-2 text-sm hover:bg-white/10"
        >
          {lang === 'en' ? 'ಕನ್ನಡ' : 'English'}
        </button>
      </header>

      <div className="glass rounded-3xl p-8 max-w-xl mx-auto">
        <div className="flex items-start justify-between mb-6">
          <div>
            <StageBadge stage={card.stage} />
            <h1 className="text-3xl font-bold text-white mb-2">{card.headline}</h1>
          </div>
          <RuleTrack currentStage={card.stage} />
        </div>

        <p className="text-lg text-text-soft mb-6 kannada">{card.summary}</p>

        {card.action && (
          <div className="mb-6 p-4 bg-white/10 rounded-xl border border-white/10">
            <p className="text-xs text-[#FFC857] font-semibold mb-2 uppercase tracking-wider">What to do</p>
            <p className="text-text-soft text-sm">{card.action}</p>
          </div>
        )}

        <div className="mb-6">
          <RuleTrack currentStage={card.stage} showBadge />
        </div>

        <div className="mb-6">
          <h3 className="text-sm font-semibold text-text-soft mb-3 uppercase tracking-wider">Sources</h3>
          {card.sources.map((src, idx) => (
            <div key={idx} className="flex items-center gap-3 mb-2">
              <span className="text-xs text-[#FFC857]">{idx + 1}.</span>
              <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-text-soft text-sm underline hover:text-white">
                {src.name}
              </a>
            </div>
          ))}
        </div>

        <div className="pt-6 border-t border-white/10">
          <button className="text-xs text-[#FFA3A3] underline hover:text-white flex items-center gap-2">
            ⚠ {lang === 'en' ? 'Report a mistake' : 'ತಪ್ಪನ್ನು ವರದಿ ಮಾಡಿ'}
          </button>
          <p className="text-xs text-text-soft mt-2">{lang === 'en' ? 'Simple explanation, not legal advice.' : 'ಸರಳ ವಿವರಣೆ, ಕಾನೂನು ಸಲಹೆಯಲ್ಲ.'}</p>
        </div>
      </div>
    </div>
  );
}

const API_BASE = import.meta.env.VITE_API_BASE || '';
