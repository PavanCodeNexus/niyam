import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import GlassCard from './GlassCard';
import StageBadge from './StageBadge';
import RuleTrack from './RuleTrack';

const INTEREST_GRADIENTS = {
  rules: 'from-[#2B1E7A] to-[#0E5E6F]',
  politics: 'from-[#3B2259] to-[#1C2F63]',
  sports: 'from-[#0F5C3A] to-[#0B3050]',
  tech: 'from-[#123A8C] to-[#3A1670]',
  entertainment: 'from-[#7A1E5C] to-[#2C1558]',
};

export default function Home({ user, setUser }) {
  const navigate = useNavigate();
  const [recap, setRecap] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecap();
  }, []);

  const fetchRecap = async () => {
    try {
      const token = user?.token || localStorage.getItem('niyam_token');
      const res = await fetch(`${API_BASE}/api/v1/recaps/today`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setRecap(data);
      }
    } catch (err) {
      console.error('Failed to fetch recap', err);
    } finally {
      setLoading(false);
    }
  };

  const t = (en, kn) => {
    const lang = localStorage.getItem('niyam_language') || 'en';
    return lang === 'kn' ? kn : en;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B1030] flex items-center justify-center">
        <div className="animate-pulse glass rounded-xl p-6">
          <div className="h-4 bg-white/20 rounded w-32 mb-4" />
          <div className="h-3 bg-white/20 rounded w-48" />
        </div>
      </div>
    );
  }

  const cards = recap?.cards || [];

  return (
    <div className="min-h-screen bg-[#0B1030] p-4">
      <header className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Niyam</h1>
        <p className="text-text-soft">{t("Today's recap", "ಇಂದಿನ ರécuಪ್")}</p>
      </header>

      {!recap || cards.length === 0 ? (
        <GlassCard className="text-center py-20">
          <div className="text-4xl mb-4">📭</div>
          <h3 className="text-xl font-semibold mb-2">{t('No new updates today.', 'ಇಂದಿನವರೆಗೆ ಹೊಸ ಅಪ್‌ಡೇಟ್ ಇಲ್ಲ.')}</p>
          <p className="text-text-soft">{t('Check back later for your daily rule recap.', 'ನಿಮ್ಮ ನಿತ್ಯದ ನಿಯಮ ರécuಪ್ ಗೆ ನಂತರ ಪರೀಕ್ಷಿಸಿ.')}</p>
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {cards.map((card, idx) => (
            <div
              key={card.id}
              className="cursor-pointer group relative"
              onClick={() => navigate(`/story/${idx}`)}
            >
              <div className="bg-gradient-to-br from-transparent to-white/5 rounded-2xl p-1">
                <GlassCard className="relative overflow-hidden">
                  {/* Interest gradient behind glass */}
                  <div className={`absolute inset-0 rounded-2xl ${INTEREST_GRADIENTS[card.interest] || 'from-gray-500 to-gray-700'} opacity-20`} />
                  
                  <div className="relative z-10 flex flex-col gap-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        <StageBadge stage={card.stage} />
                        <h3 className="text-xl font-bold text-white">{card.headline}</h3>
                        <p className="text-text-soft text-sm">{card.summary}</p>
                        <p className="text-xs text-[#FFC857] font-medium mt-2">
                          Affects you: {card.affects_you} {card.reason ? `- ${card.reason}` : ''}
                        </p>
                      </div>
                      <RuleTrack currentStage={card.stage} />
                    </div>
                    <div className="mt-4 flex justify-end gap-2">
                      <button className="text-xs text-[#FFC857] underline hover:text-white">Read more</button>
                      <button className="text-xs text-text-soft hover:text-white">Share</button>
                    </div>
                    {/* Progress dots */}
                    <div className="flex gap-1 mt-2">
                      {[0,1,2,3,4].map(dotIdx => (
                        <div
                          key={dotIdx}
                          className={`w-2 h-2 rounded-full ${dotIdx === idx ? 'bg-[#FFC857]' : 'bg-white/20'}`}
                        />
                      ))}
                    </div>
                  </div>
                </GlassCard>
              </div>
            </div>
          ))}
          <div className="text-center py-6">
            <button onClick={() => navigate('/end')} className="glass rounded-xl px-8 py-3 border border-accent text-[#FFC857] font-bold hover:bg-white/10">
              {t("You're updated", 'ನೀವು ಅಪ್‌ಡೇಟ್')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const API_BASE = import.meta.env.VITE_API_BASE || '';
