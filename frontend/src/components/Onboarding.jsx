import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Clock3, Loader2, AlertCircle } from 'lucide-react';

import { useApp } from '../App';
import { api } from '../lib/api';
import { INTEREST_IDS } from '../lib/i18n';
import { INTERESTS, PROFILES } from '../lib/interests';
import Brand from './Brand';
import GlassCard from './GlassCard';

const TOTAL_STEPS = 4;
const DEFAULT_TIME = '08:00';

function validTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value || '');
}

export default function Onboarding() {
  const { t, language, changeLanguage, applyUser } = useApp();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [interests, setInterests] = useState([]);
  const [profile, setProfile] = useState('');
  const [readTime, setReadTime] = useState(DEFAULT_TIME);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const canContinue =
    step === 0
      ? language === 'en' || language === 'kn'
      : step === 1
        ? interests.length > 0
        : step === 2
          ? Boolean(profile)
          : validTime(readTime);

  const toggleInterest = (id) => {
    setInterests((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const goBack = () => {
    if (busy || step === 0) return;
    setError('');
    setDirection(-1);
    setStep((s) => Math.max(0, s - 1));
  };

  const finish = async () => {
    if (!canContinue || busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await api.createUser({
        language,
        interests,
        profile,
        read_time: readTime,
      });
      applyUser({
        token: res.token,
        id: res.user_id,
        language,
        interests,
        profile,
        read_time: readTime,
      });
      navigate('/', { replace: true });
    } catch {
      setBusy(false);
      setError(t('onb_error'));
    }
  };

  const goNext = () => {
    if (!canContinue || busy) return;
    if (step === TOTAL_STEPS - 1) {
      finish();
      return;
    }
    setDirection(1);
    setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1));
  };

  const slideVariants = reduceMotion
    ? {
        enter: { opacity: 0 },
        center: { opacity: 1 },
        exit: { opacity: 0 },
      }
    : {
        enter: (dir) => ({ opacity: 0, x: dir > 0 ? 22 : -22 }),
        center: { opacity: 1, x: 0 },
        exit: (dir) => ({ opacity: 0, x: dir > 0 ? -22 : 22 }),
      };

  return (
    <div className="app-bg flex min-h-[100dvh] flex-col items-center px-4 pb-8 pt-5">
      <div className="flex w-full max-w-md flex-1 flex-col">
        <header className="flex items-center justify-between gap-3">
          <Brand size="sm" />
          <span className="text-sm font-medium text-text-soft" aria-live="polite">
            {t('onb_step', { current: step + 1, total: TOTAL_STEPS })}
          </span>
        </header>

        <div className="mt-5 flex gap-1.5" aria-hidden="true">
          {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                idx <= step ? 'bg-[#FFC857]' : 'bg-white/15'
              }`}
            />
          ))}
        </div>

        <main className="mt-6 flex flex-1 flex-col justify-center">
          <GlassCard className="flex min-h-[460px] flex-col p-6 sm:p-7">
            <AnimatePresence mode="wait" custom={direction} initial={false}>
              <motion.div
                key={step}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: reduceMotion ? 0.15 : 0.22, ease: 'easeOut' }}
                className="flex flex-1 flex-col"
              >
                {step === 0 && (
                  <section aria-labelledby="onb-title">
                    <h1 id="onb-title" className="font-display text-[28px] leading-tight text-white">
                      {t('onb_language_title')}
                    </h1>
                    <p className="mt-2 text-base text-text-soft">{t('onb_language_sub')}</p>
                    <div className="mt-7 grid gap-3" role="group" aria-labelledby="onb-title">
                      {[
                        { code: 'en', label: 'English', glyph: 'A' },
                        { code: 'kn', label: 'ಕನ್ನಡ', glyph: 'ಅ' },
                      ].map((opt) => {
                        const selected = language === opt.code;
                        return (
                          <button
                            key={opt.code}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => changeLanguage(opt.code)}
                            className={`surface flex min-h-[68px] w-full items-center gap-4 rounded-2xl px-4 py-3 text-left transition-colors ${
                              selected ? 'border-[#FFC857] bg-[#FFC857]/10' : 'hover:bg-white/10'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl font-display text-xl font-bold ${
                                selected ? 'bg-[#FFC857] text-[#0B1030]' : 'bg-white/10 text-white'
                              }`}
                            >
                              {opt.glyph}
                            </span>
                            <span className="flex-1 text-xl font-semibold text-white">{opt.label}</span>
                            {selected && (
                              <Check className="h-5 w-5 shrink-0 text-[#FFC857]" aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {step === 1 && (
                  <section aria-labelledby="onb-title">
                    <h1 id="onb-title" className="font-display text-[28px] leading-tight text-white">
                      {t('onb_interests_title')}
                    </h1>
                    <p className="mt-2 text-base text-text-soft">{t('onb_interests_sub')}</p>
                    <div className="mt-6 flex flex-wrap gap-2.5" role="group" aria-labelledby="onb-title">
                      {INTERESTS.map(({ id, Icon }) => {
                        const selected = interests.includes(id);
                        return (
                          <button
                            key={id}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => toggleInterest(id)}
                            className="chip flex-1 basis-[42%] flex-row gap-2 px-3 py-3 text-base"
                          >
                            <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                            <span>{t(`interest_${id}`)}</span>
                            {selected && <Check className="h-4 w-4 shrink-0 text-[#FFC857]" aria-hidden="true" />}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-4 text-sm text-text-soft" aria-live="polite">
                      {interests.length === 0 ? t('onb_interests_hint') : `${interests.length} / ${INTEREST_IDS.length}`}
                    </p>
                  </section>
                )}

                {step === 2 && (
                  <section aria-labelledby="onb-title">
                    <h1 id="onb-title" className="font-display text-[28px] leading-tight text-white">
                      {t('onb_profile_title')}
                    </h1>
                    <p className="mt-2 text-base text-text-soft">{t('onb_profile_sub')}</p>
                    <div className="mt-6 grid gap-3" role="group" aria-labelledby="onb-title">
                      {PROFILES.map(({ id: profileId, Icon }) => {
                        const selected = profile === profileId;
                        return (
                          <button
                            key={profileId}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setProfile(profileId)}
                            className={`surface flex min-h-[68px] w-full items-center gap-3.5 rounded-2xl px-4 py-3 text-left transition-colors ${
                              selected ? 'border-[#FFC857] bg-[#FFC857]/10' : 'hover:bg-white/10'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
                                selected ? 'bg-[#FFC857] text-[#0B1030]' : 'bg-white/10 text-white'
                              }`}
                            >
                              <Icon className="h-5 w-5" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-base font-bold leading-snug text-white">
                                {t(`profile_${profileId}`)}
                              </span>
                              <span className="mt-0.5 block text-sm leading-snug text-text-soft">
                                {t(`profile_${profileId}_desc`)}
                              </span>
                            </span>
                            {selected && (
                              <Check className="h-5 w-5 shrink-0 text-[#FFC857]" aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {step === 3 && (
                  <section aria-labelledby="onb-title">
                    <h1 id="onb-title" className="font-display text-[28px] leading-tight text-white">
                      {t('onb_time_title')}
                    </h1>
                    <p className="mt-2 text-base text-text-soft">{t('onb_time_sub')}</p>
                    <div className="mt-7">
                      <label htmlFor="onb-time" className="mb-2 block text-sm font-semibold text-text-soft">
                        {t('settings_time')}
                      </label>
                      <input
                        id="onb-time"
                        type="time"
                        required
                        value={readTime}
                        onChange={(e) => setReadTime(e.target.value)}
                        className="field text-center font-display text-[28px] font-bold tracking-wide"
                      />
                      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={t('settings_time')}>
                        {['07:00', '08:00', '13:00', '20:00'].map((time) => (
                          <button
                            key={time}
                            type="button"
                            aria-pressed={readTime === time}
                            onClick={() => setReadTime(time)}
                            className="chip min-h-[44px] flex-1 px-3 py-2 text-sm"
                          >
                            {time}
                          </button>
                        ))}
                      </div>
                      <p className="mt-4 flex items-start gap-2 text-sm text-text-soft">
                        <Clock3 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{t('onb_time_note')}</span>
                      </p>
                    </div>
                  </section>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="mt-7">
              {error && (
                <p
                  role="alert"
                  className="mb-3 flex items-start gap-2 rounded-2xl border border-[#FFA3A3]/40 bg-[#FFA3A3]/10 px-3.5 py-2.5 text-sm text-[#FFD1D1]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </p>
              )}
              <div className="flex items-center gap-3">
                {step > 0 && (
                  <button
                    type="button"
                    onClick={goBack}
                    disabled={busy}
                    className="btn-secondary min-w-[52px] px-4"
                    aria-label={t('back')}
                  >
                    <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={goNext}
                  disabled={!canContinue || busy}
                  className="btn-primary flex-1"
                >
                  {busy ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                      <span>{t('onb_saving')}</span>
                    </>
                  ) : step === TOTAL_STEPS - 1 ? (
                    <>
                      <span>{t('onb_finish')}</span>
                      <Check className="h-5 w-5" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      <span>{t('next')}</span>
                      <ArrowRight className="h-5 w-5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </GlassCard>
          <p className="mt-4 text-center text-xs text-text-soft/80">{t('tagline')}</p>
        </main>
      </div>
    </div>
  );
}
