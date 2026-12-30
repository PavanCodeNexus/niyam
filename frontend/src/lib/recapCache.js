// Short-lived in-memory recap cache so returning from Detail to Story is instant.
// Keyed by card date + language + profile so preference changes always refetch.

const entries = new Map();
const TTL_MS = 60 * 1000;

export function recapCacheKey(dateKey, language, profile) {
  return `${dateKey || 'today'}:${language || 'en'}:${profile || 'none'}`;
}

export function getCachedRecap(key) {
  const entry = entries.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > TTL_MS) {
    entries.delete(key);
    return null;
  }
  return entry.recap;
}

export function setCachedRecap(key, recap) {
  if (!recap?.id || !Array.isArray(recap.cards) || recap.cards.length === 0) return;
  entries.set(key, { recap, at: Date.now() });
}

export function clearRecapCache() {
  entries.clear();
}
