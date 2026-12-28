import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LanguageContext } from '../App';
import StageBadge from './StageBadge';
import RuleTrack from './RuleTrack';

const INTEREST_GRADIENTS = {
  rules: 'from-[#2B1E7A] to-[#0E5E6F]',
  politics: 'from-[#3B2259] to-[#1C2F63]',
  sports: 'from-[#0F5C3A] to-[#0B3050]',
  tech: 'from-[#123A8C] to-[#3A1670]',
  entertainment: 'from-[#7A1E5C] to-[#2C1558]',
};

export default function Story({ user }) {
  const { language } = useContext(LanguageContext);
  const navigate = useNavigate();
  const { cardIndex } = useParams();
  const [cards, setCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const t = (en, kn) => (language === 'kn' ? kn : en);

  useEffect(() => {
    fetchRecap();
  }, []);

  useEffect(() => {
    if (cardIndex) {
      setCurrentIndex(parseInt(cardIndex, 10));
    }
  }, [cardIndex]);

  const fetchRecap = async () => {
    try {
      const token = user?.token || localStorage.getItem('niyam_token');
      const res = await fetch(`${API_BASE}/api/v1/recaps/today`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setCards(data.cards || []);
        if (cardIndex) setCurrentIndex(parseInt(cardIndex, 10));
      }
    } catch (err) {
      console.error('Failed to fetch story', err);
    }
  };

  const card = cards[currentIndex];
  if (!card) {
    navigate('/end');
    return null;
  }

  const handleNext = () => {
    if (currentIndex < cards.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      navigate('/end');
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleTap = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    if (clickX > rect.width / 2) {
      handleNext();
    } else {
      handlePrev();
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1030] p-4">
      <header className="flex items-center justify-between mb-6">
        <button onClick={handlePrev} className="glass rounded-xl px-4 py-2 text-sm hover:bg-white/10 disabled:opacity-30" disabled={currentIndex === 0}>
          ← {t('Back', 'ಹಿನ್ನಡೆ')}
        </button>
        <span className="text-text-soft text-sm">
          {currentIndex + 1} / {cards.length}
        </span>
        <button onClick={() => navigate('/home')} className="text-text-soft text-sm hover:text-white">✕</button>
      </header>

      <div className="relative h-[60vh]">
        <div
          className={`relative rounded-3xl p-8 overflow-hidden transition-all duration-300 min-h-full ${
            currentIndex % 2 === 0 ? 'animate-fade-in' : 'animate-fade-in'
          }`}
          onClick={handleTap}
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* Interest gradient */}
          <div className={`absolute inset-0 rounded-3xl ${INTEREST_GRADIENTS[card.interest] || 'from-gray-500 to-gray-700'} opacity-30`} />

          <div className="relative z-10 flex flex-col gap-6">
            {/* Top: stage badge + close */}
            <div className="flex items-start justify-between">
              <StageBadge stage={card.stage} />
              <RuleTrack currentStage={card.stage} />
            </div>

            {/* Headline */}
            <h2 className="text-3xl font-bold text-white mb-4 kannada">{card.headline}</h2>

            {/* Affects you line */}
            <div className="flex items-center gap-3 mb-6 p-4 bg-white/10 rounded-xl border border-white/10">
              <span className="text-[#FFC857] font-semibold text-sm">Affects you:</span>
              <span className="text-text-soft text-sm">{card.affects_you}</span>
              {card.reason && <span className="text-text-soft text-sm ml-2">— {card.reason}</span>}
            </div>

            {/* Progress dots */}
            <div className="flex gap-2">
              {cards.map((_, idx) => (
                <div
                  key={idx}
                  className={`w-8 h-1.5 rounded-full transition-all ${idx === currentIndex ? 'bg-[#FFC857] w-16' : 'bg-white/20 w-8'}`}
                />
              ))}
            </div>

            {/* Action buttons */}
            <div className="mt-8 flex justify-end gap-4">
              <button className="text-xs text-[#FFC857] underline hover:text-white" onClick={(e) => { e.stopPropagation(); navigate(`/detail/${card.id}`); }}>
                {t('Read more', 'ಹೆಚ್ಚು ಓದಿ')}
              </button>
              <button className="text-xs text-text-soft hover:text-white" onClick={(e) => { e.stopPropagation(); }}>
                {t('Share', 'ಹಂಚಿಕೆ')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Gesture hints */}
      <div className="mt-6 flex justify-between text-text-soft text-xs">
        <span>{t('Tap right → next', 'ಬಲಕ್ಕೆ ಕ್ಲಿಕ್ = ಮುಂದಿನ')}
        <span>{t('Hold to pause', 'ದಮನಿಸಲು ಹಿಡಿಟよし')}</span>
      </div>
    </div>
  );
}

const API_BASE = import.meta.env.VITE_API_BASE || '';
