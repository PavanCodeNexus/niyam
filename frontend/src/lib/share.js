// Share helper: use the native share sheet when available, otherwise copy text.

export async function shareOrCopy({ title = 'Niyam', text }) {
  if (!text) return 'failed';
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ title, text });
      return 'shared';
    }
  } catch (err) {
    // User cancelled the share sheet — not an error we should report.
    if (err && (err.name === 'AbortError' || err.name === 'NotAllowedError')) return 'cancelled';
  }

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return 'copied';
    }
  } catch {
    // Fall through to the legacy copy path.
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok ? 'copied' : 'failed';
  } catch {
    return 'failed';
  }
}
