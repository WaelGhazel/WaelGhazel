import { useEffect, useState } from 'react';
import { useLang } from '../lib/lang';
import { analyticsEnabled, getConsent, setConsent, startAnalytics } from '../lib/analytics';

const OPEN_EVENT = 'open-cookie-settings';

/** Footer button to change the choice later. */
export function CookieSettings() {
  const { c } = useLang();
  if (!analyticsEnabled) return null;
  return (
    <button
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      className="no-print min-h-11 text-sm font-medium text-white/80 underline hover:text-white"
    >
      {c.ui.cookies.settings}
    </button>
  );
}

/** Asks before Google Analytics is loaded. Shown until the visitor chooses. */
export function CookieBanner() {
  const { c } = useLang();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!analyticsEnabled) return;
    startAnalytics();
    setOpen(getConsent() === null);
    const show = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, []);

  if (!open) return null;
  const choose = (value: 'granted' | 'denied') => {
    setConsent(value);
    setOpen(false);
  };
  const button = 'min-h-11 flex-1 rounded-xl border border-white/20 px-4 text-sm font-bold transition-colors hover:bg-white/10';
  return (
    <section
      aria-label={c.ui.cookies.label}
      className="no-print fixed bottom-4 left-4 right-4 z-30 rounded-2xl border border-white/10 bg-surface p-5 text-white shadow-2xl sm:left-auto sm:w-96"
    >
      <p className="text-sm leading-relaxed text-white/80">
        {c.ui.cookies.text}{' '}
        <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer" className="underline hover:text-white">
          {c.ui.cookies.more}
        </a>
      </p>
      <div className="mt-4 flex gap-3">
        <button onClick={() => choose('denied')} className={button}>
          {c.ui.cookies.decline}
        </button>
        <button onClick={() => choose('granted')} className={button}>
          {c.ui.cookies.accept}
        </button>
      </div>
    </section>
  );
}
