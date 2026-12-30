import React, { useEffect, useRef } from 'react';
import { useApp } from '../App';

// Shown only when neither the native share sheet nor clipboard copy is available
// (for example an insecure origin or a locked-down browser). The text stays
// selectable so sharing never dead-ends.
export default function ShareFallback({ text }) {
  const { t } = useApp();
  const areaRef = useRef(null);

  useEffect(() => {
    if (!text) return;
    const area = areaRef.current;
    if (!area) return;
    area.focus({ preventScroll: true });
    try {
      area.select();
    } catch {
      // Selection is a convenience; the text is still selectable by hand.
    }
  }, [text]);

  if (!text) return null;

  return (
    <div className="mt-3 w-full text-left">
      <p role="status" aria-live="polite" className="text-sm text-text-soft">
        {t('share_failed_hint')}
      </p>
      <textarea
        ref={areaRef}
        readOnly
        rows={4}
        value={text}
        aria-label={t('share_fallback_label')}
        onFocus={(e) => e.currentTarget.select()}
        className="field mt-2 w-full resize-none text-sm"
      />
    </div>
  );
}
