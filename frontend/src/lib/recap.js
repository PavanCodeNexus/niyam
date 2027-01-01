import { api } from './api';

/**
 * Resolve the recap to show for the current day.
 * Uses today's recap when available; otherwise falls back to the newest saved
 * recap that still has published cards, so yesterday's recap stays readable
 * until a new recap is generated.
 */
export async function resolveCurrentRecap(
  token,
  { dateParam = '', today, summaries, limit = 30 } = {}
) {
  if (!token) return { recap: null, isFallback: false };

  if (dateParam) {
    return { recap: await api.getRecapByDate(token, dateParam), isFallback: false };
  }

  const todayRecap = today === undefined ? await api.getTodayRecap(token) : today;
  if (todayRecap?.cards?.length) return { recap: todayRecap, isFallback: false };

  const saved = Array.isArray(summaries)
    ? summaries
    : await api.listRecaps(token, limit).catch(() => []);

  for (const summary of saved || []) {
    if (!summary?.date || !summary.card_count) continue;
    if (todayRecap?.date && summary.date === todayRecap.date) continue;
    try {
      const older = await api.getRecapByDate(token, summary.date);
      if (older?.cards?.length) return { recap: older, isFallback: true };
    } catch {
      // The saved row may no longer hydrate to published cards; try the next one.
    }
  }

  return { recap: todayRecap, isFallback: false };
}
