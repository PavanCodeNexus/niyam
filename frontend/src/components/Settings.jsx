import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BellRing,
  Check,
  CheckCircle2,
  Loader2,
  Trash2,
} from 'lucide-react';

import { useApp } from '../App';
import { api } from '../lib/api';
import { normalizeReadTime } from '../lib/dates';
import { INTERESTS, PROFILES } from '../lib/interests';
import { enablePush, getPushStatus } from '../lib/push';
import { clearRecapCache } from '../lib/recapCache';
import { getStoredUser } from '../lib/storage';
import GlassCard from './GlassCard';

function validTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value || '');
}

function sameSet(a, b) {
  const left = [...new Set(a || [])].sort();
  const right = [...new Set(b || [])].sort();
  return left.length === right.length && left.every((value, idx) => value === right[idx]);
}

function useFlash() {
  const [on, setOn] = useState(false);
  const timer = useRef(null);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    []
  );
  const flash = useCallback(() => {
    setOn(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOn(false), 2500);
  }, []);
  return [on, flash];
}

export default function Settings() {
  const { user, applyUser, logout, language, changeLanguage, t } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const token = user?.token;

  const userRef = useRef(user);
  userRef.current = user;

  const [readTimeInput, setReadTimeInput] = useState(
    () => normalizeReadTime(user?.read_time) || '08:00'
  );
  const [interests, setInterests] = useState(() => user?.interests || []);
  const [profile, setProfile] = useState(() => user?.profile || '');

  const [languageSaving, setLanguageSaving] = useState(false);
  const [langError, setLangError] = useState('');

  const [timeSaving, setTimeSaving] = useState(false);
  const [timeError, setTimeError] = useState('');
  const [timeSaved, flashTimeSaved] = useFlash();

  const [interestsSaving, setInterestsSaving] = useState(false);
  const [interestsError, setInterestsError] = useState('');
  const [interestsSaved, flashInterestsSaved] = useFlash();

  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSaved, flashProfileSaved] = useFlash();

  const [pushStatus, setPushStatus] = useState(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushError, setPushError] = useState('');

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const cancelRef = useRef(null);

  const mergeServer = useCallback(
    (res) => {
      const current = getStoredUser() || userRef.current || {};
      applyUser({
        ...current,
        ...res,
        token: current.token || token,
        read_time: normalizeReadTime(res.read_time ?? current.read_time) || '08:00',
        interests: res.interests ?? current.interests ?? [],
      });
    },
    [applyUser, token]
  );

  // Pull the freshest values once (App also refreshes on load; this keeps Settings self-contained).
  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;
    api
      .getMe(token)
      .then((me) => {
        if (cancelled) return;
        const before = userRef.current || {};
        const normalize = (list) => [...new Set(list || [])].sort();
        applyUser({
          ...(getStoredUser() || before),
          ...me,
          token,
          read_time: normalizeReadTime(me.read_time) || '08:00',
        });
        setReadTimeInput((prev) =>
          prev === (normalizeReadTime(before.read_time) || '08:00')
            ? normalizeReadTime(me.read_time) || '08:00'
            : prev
        );
        setInterests((prev) =>
          JSON.stringify(normalize(prev)) === JSON.stringify(normalize(before.interests))
            ? me.interests || []
            : prev
        );
        setProfile((prev) => (prev === (before.profile || '') ? me.profile || '' : prev));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token, applyUser]);

  useEffect(() => {
    let cancelled = false;
    getPushStatus()
      .then((status) => {
        if (!cancelled) setPushStatus(status);
      })
      .catch(() => {
        if (!cancelled) {
          setPushStatus({ supported: false, permission: 'unsupported', subscribed: false, configured: false });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Deep-link from Home's "Turn on notifications" hint.
  useEffect(() => {
    if (location.hash !== '#notifications') return undefined;
    const timer = setTimeout(() => {
      document.getElementById('notifications')?.scrollIntoView({ block: 'start' });
    }, 120);
    return () => clearTimeout(timer);
  }, [location.hash]);

  useEffect(() => {
    if (!deleteOpen) return undefined;
    const timer = setTimeout(() => cancelRef.current?.focus(), 0);
    const onKey = (e) => {
      if (e.key === 'Escape' && !deleting) setDeleteOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [deleteOpen, deleting]);

  const savedTime = normalizeReadTime(user?.read_time) || '08:00';
  const timeDirty = readTimeInput !== savedTime;
  const interestsDirty = !sameSet(interests, user?.interests || []);

  const handleLanguage = async (next) => {
    if (next === language || languageSaving) return;
    const prev = language;
    setLangError('');
    changeLanguage(next);
    setLanguageSaving(true);
    try {
      const res = await api.updateMe(token, { language: next });
      mergeServer(res);
    } catch {
      changeLanguage(prev);
      setLangError('settings_save_error');
    } finally {
      setLanguageSaving(false);
    }
  };

  const handleSaveTime = async () => {
    if (!validTime(readTimeInput) || timeSaving) return;
    setTimeError('');
    setTimeSaving(true);
    try {
      const res = await api.updateMe(token, { read_time: readTimeInput });
      mergeServer(res);
      setReadTimeInput(normalizeReadTime(res.read_time) || readTimeInput);
      flashTimeSaved();
    } catch {
      setTimeError('settings_save_error');
    } finally {
      setTimeSaving(false);
    }
  };

  const toggleInterest = (id) => {
    setInterests((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleSaveInterests = async () => {
    if (interestsSaving || interests.length === 0 || !interestsDirty) return;
    setInterestsError('');
    setInterestsSaving(true);
    try {
      const res = await api.updateMe(token, { interests });
      mergeServer(res);
      setInterests(res.interests || interests);
      flashInterestsSaved();
    } catch {
      setInterestsError('settings_save_error');
    } finally {
      setInterestsSaving(false);
    }
  };

  const handleProfile = async (next) => {
    if (profileSaving || next === profile) return;
    const prev = profile;
    setProfileError('');
    setProfile(next);
    setProfileSaving(true);
    try {
      const res = await api.updateMe(token, { profile: next });
      mergeServer(res);
      flashProfileSaved();
    } catch {
      setProfile(prev);
      setProfileError('settings_save_error');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleEnablePush = async () => {
    if (pushBusy) return;
    setPushError('');
    setPushBusy(true);
    try {
      await enablePush(token);
      const status = await getPushStatus();
      setPushStatus(status);
    } catch (err) {
      const status = await getPushStatus().catch(() => null);
      if (status) setPushStatus(status);
      const code = err?.message || '';
      if (code === 'not_configured') setPushError('settings_notifications_not_configured');
      else if (code === 'denied') setPushError('settings_notifications_blocked');
      else if (code === 'unsupported') setPushError('settings_notifications_unsupported');
      else setPushError('settings_notifications_enable_error');
    } finally {
      setPushBusy(false);
    }
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleteError('');
    setDeleting(true);
    try {
      await api.deleteMe(token);
    } catch (err) {
      if (err?.status !== 404) {
        setDeleteError('settings_delete_error');
        setDeleting(false);
        return;
      }
    }
    clearRecapCache();
    try {
      navigator.serviceWorker?.controller?.postMessage({ type: 'CLEAR_DATA' });
    } catch {
      // Service worker may not be active; local storage is still cleared below.
    }
    logout();
    navigate('/onboarding', { replace: true });
  };

  const pushOn = Boolean(
    pushStatus?.supported && pushStatus.permission === 'granted' && pushStatus.subscribed
  );
  const pushDisabled = Boolean(
    !pushStatus ||
      pushBusy ||
      !pushStatus.supported ||
      pushStatus.permission === 'denied' ||
      !pushStatus.configured
  );
  let pushHelpKey = '';
  if (pushStatus) {
    if (!pushStatus.supported) pushHelpKey = 'settings_notifications_unsupported';
    else if (pushStatus.permission === 'denied') pushHelpKey = 'settings_notifications_blocked';
    else if (!pushStatus.configured) pushHelpKey = 'settings_notifications_not_configured';
    else pushHelpKey = 'settings_notifications_ready_hint';
  }

  const renderError = (key) =>
    key ? (
      <p role="alert" className="mt-2.5 flex items-start gap-1.5 text-sm text-[#FFA3A3]">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{t(key)}</span>
      </p>
    ) : null;

  const renderSaved = (on) =>
    on ? (
      <span role="status" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#7EE2A8]">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        {t('saved')}
      </span>
    ) : null;

  return (
    <div className="app-bg min-h-[100dvh] px-4 pb-12 pt-4">
      <div className="mx-auto w-full max-w-md">
        <header className="flex items-center gap-2">
          <Link
            to="/"
            aria-label={t('back')}
            className="icon-btn border border-white/10 bg-white/[0.06]"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
          <h1 className="font-display text-[28px] leading-tight text-white">{t('settings_title')}</h1>
        </header>

        <main className="mt-4">
          <GlassCard className="divide-y divide-white/10">
            {/* Language */}
            <section className="p-5 sm:p-6" aria-labelledby="set-language">
              <h2 id="set-language" className="font-display text-[20px] leading-snug text-white">
                {t('settings_language')}
              </h2>
              <div
                className="mt-3 grid grid-cols-2 gap-2.5"
                role="group"
                aria-labelledby="set-language"
                aria-busy={languageSaving}
              >
                {['en', 'kn'].map((code) => (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={language === code}
                    disabled={languageSaving}
                    onClick={() => handleLanguage(code)}
                    className="chip text-base"
                  >
                    {code === 'en' ? 'English' : 'ಕನ್ನಡ'}
                  </button>
                ))}
              </div>
              {renderError(langError)}
            </section>

            {/* Reading time */}
            <section className="p-5 sm:p-6" aria-labelledby="set-time">
              <h2 id="set-time" className="font-display text-[20px] leading-snug text-white">
                {t('settings_time')}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-text-soft">{t('settings_time_hint')}</p>
              <div className="mt-3 flex items-stretch gap-2.5">
                <label htmlFor="set-time-input" className="sr-only">
                  {t('settings_time')}
                </label>
                <input
                  id="set-time-input"
                  type="time"
                  required
                  value={readTimeInput}
                  onChange={(e) => setReadTimeInput(e.target.value)}
                  className="field min-w-0 flex-1 text-lg font-semibold"
                />
                <button
                  type="button"
                  onClick={handleSaveTime}
                  disabled={!timeDirty || timeSaving || !validTime(readTimeInput)}
                  className="btn-primary min-w-[88px] px-4 text-sm"
                >
                  {timeSaving ? (
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  ) : (
                    t('save_short')
                  )}
                </button>
              </div>
              <div className="mt-2 min-h-[20px]">{renderSaved(timeSaved)}</div>
              {renderError(timeError)}
            </section>

            {/* Interests */}
            <section className="p-5 sm:p-6" aria-labelledby="set-interests">
              <h2 id="set-interests" className="font-display text-[20px] leading-snug text-white">
                {t('settings_interests')}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-text-soft">
                {t('settings_interests_hint')}
              </p>
              <div
                className="mt-3 flex flex-wrap gap-2.5"
                role="group"
                aria-labelledby="set-interests"
              >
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
              {interests.length === 0 && (
                <p role="alert" className="mt-2.5 text-sm text-[#FFA3A3]">
                  {t('onb_interests_hint')}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleSaveInterests}
                  disabled={!interestsDirty || interestsSaving || interests.length === 0}
                  className="btn-primary px-5 text-sm"
                >
                  {interestsSaving ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                      <span>{t('saving')}</span>
                    </>
                  ) : (
                    t('save')
                  )}
                </button>
                {renderSaved(interestsSaved)}
              </div>
              {renderError(interestsError)}
            </section>

            {/* Profile */}
            <section className="p-5 sm:p-6" aria-labelledby="set-profile">
              <h2 id="set-profile" className="font-display text-[20px] leading-snug text-white">
                {t('settings_profile')}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-text-soft">
                {t('settings_profile_hint')}
              </p>
              <div className="mt-3 grid gap-2.5" role="group" aria-labelledby="set-profile">
                {PROFILES.map(({ id: profileId, Icon }) => {
                  const selected = profile === profileId;
                  return (
                    <button
                      key={profileId}
                      type="button"
                      aria-pressed={selected}
                      disabled={profileSaving}
                      onClick={() => handleProfile(profileId)}
                      className={`surface flex min-h-[60px] w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors ${
                        selected ? 'border-[#FFC857] bg-[#FFC857]/10' : 'hover:bg-white/10'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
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
                      {selected && <Check className="h-5 w-5 shrink-0 text-[#FFC857]" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 min-h-[20px]">{renderSaved(profileSaved)}</div>
              {renderError(profileError)}
            </section>

            {/* Notifications */}
            <section id="notifications" className="scroll-mt-4 p-5 sm:p-6" aria-labelledby="set-notifications">
              <h2 id="set-notifications" className="font-display text-[20px] leading-snug text-white">
                {t('settings_notifications')}
              </h2>

              {pushStatus === null ? (
                <div className="skeleton mt-3 h-12 w-full rounded-2xl" aria-hidden="true" />
              ) : pushOn ? (
                <p className="mt-3 flex items-start gap-2.5 rounded-2xl border border-[#7EE2A8]/30 bg-[#7EE2A8]/10 px-4 py-3.5 text-sm font-medium text-white">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#7EE2A8]" aria-hidden="true" />
                  <span>{t('settings_notifications_on')}</span>
                </p>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleEnablePush}
                    disabled={pushDisabled}
                    className="btn-secondary mt-3 w-full"
                  >
                    {pushBusy ? (
                      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    ) : (
                      <BellRing className="h-5 w-5" aria-hidden="true" />
                    )}
                    <span>{t('settings_notifications_off')}</span>
                  </button>
                  {pushHelpKey && (
                    <p className="mt-2.5 text-sm leading-relaxed text-text-soft">{t(pushHelpKey)}</p>
                  )}
                </>
              )}
              {renderError(pushError)}
            </section>

            {/* Delete data */}
            <section className="p-5 sm:p-6" aria-labelledby="set-delete">
              <h2 id="set-delete" className="font-display text-[20px] leading-snug text-white">
                {t('settings_delete')}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-text-soft">{t('settings_delete_body')}</p>
              <button
                type="button"
                onClick={() => {
                  setDeleteError('');
                  setDeleteOpen(true);
                }}
                className="btn-danger mt-4 w-full"
              >
                <Trash2 className="h-5 w-5" aria-hidden="true" />
                <span>{t('settings_delete')}</span>
              </button>
            </section>
          </GlassCard>

          <p className="mt-6 text-center text-xs leading-relaxed text-text-soft/70">{t('tagline')}</p>
        </main>
      </div>

      {deleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050818]/80 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !deleting) setDeleteOpen(false);
          }}
        >
          <GlassCard
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            aria-describedby="delete-body"
            className="w-full max-w-sm p-6"
          >
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#FFA3A3]/15 text-[#FFA3A3]">
              <Trash2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 id="delete-title" className="mt-4 text-center font-display text-[20px] leading-snug text-white">
              {t('settings_delete_title')}
            </h2>
            <p id="delete-body" className="mt-2 text-center text-sm leading-relaxed text-text-soft">
              {t('settings_delete_body')}
            </p>
            {renderError(deleteError)}
            <div className="mt-5 grid gap-2.5">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => setDeleteOpen(false)}
                disabled={deleting}
                className="btn-secondary w-full"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="btn-danger w-full"
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    <span>{t('settings_deleting')}</span>
                  </>
                ) : (
                  <span>{t('settings_delete_confirm')}</span>
                )}
              </button>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
