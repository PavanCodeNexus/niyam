// Local persistence: anonymous user identity, last recap (offline), fetched cards.

const USER_KEY = 'niyam_user';
const LANG_KEY = 'niyam_language';
const LAST_RECAP_KEY = 'niyam_last_recap';
const CARD_CACHE_KEY = 'niyam_card_cache';
const MAX_CARD_CACHE = 20;

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage may be full or blocked (private mode); the app still works online.
  }
}

export function getStoredUser() {
  return readJSON(USER_KEY, null);
}

export function saveStoredUser(user) {
  writeJSON(USER_KEY, user);
}

export function clearStoredUser() {
  try {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem('niyam_token');
  } catch {}
}

export function getStoredLanguage() {
  try {
    return localStorage.getItem(LANG_KEY);
  } catch {
    return null;
  }
}

export function saveStoredLanguage(language) {
  try {
    localStorage.setItem(LANG_KEY, language);
  } catch {}
}

export function getToken() {
  const user = getStoredUser();
  if (user?.token) return user.token;
  try {
    return localStorage.getItem('niyam_token');
  } catch {
    return null;
  }
}

/** Last recap that had cards, for offline reading. Never overwritten by an older date. */
export function getLastRecap() {
  return readJSON(LAST_RECAP_KEY, null);
}

export function saveLastRecap(recap) {
  if (!recap || !recap.id || !Array.isArray(recap.cards) || recap.cards.length === 0) return;
  const cached = getLastRecap();
  if (cached?.date && recap.date && cached.date > recap.date) return;
  writeJSON(LAST_RECAP_KEY, recap);
}

export function getCachedCard(cardId) {
  const cache = readJSON(CARD_CACHE_KEY, {});
  return cache[cardId] || null;
}

export function cacheCard(card) {
  if (!card?.id) return;
  const cache = readJSON(CARD_CACHE_KEY, {});
  cache[card.id] = card;
  const ids = Object.keys(cache);
  if (ids.length > MAX_CARD_CACHE) {
    ids
      .sort((a, b) => String(cache[a]._cachedAt || '').localeCompare(String(cache[b]._cachedAt || '')))
      .slice(0, ids.length - MAX_CARD_CACHE)
      .forEach((id) => delete cache[id]);
  }
  cache[card.id] = { ...card, _cachedAt: new Date().toISOString() };
  writeJSON(CARD_CACHE_KEY, cache);
}

export function clearLocalData() {
  clearStoredUser();
  try {
    localStorage.removeItem(LANG_KEY);
    localStorage.removeItem(LAST_RECAP_KEY);
    localStorage.removeItem(CARD_CACHE_KEY);
  } catch {}
}
