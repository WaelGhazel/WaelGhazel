import site from '../data/site.json';

/** Google Analytics 4. Nothing is loaded, stored or sent to Google until the visitor accepts. */

type Consent = 'granted' | 'denied';

const ID = site.googleAnalytics;
const KEY = 'analytics-consent';
/** Only the published site counts: local previews never send anything to Google. */
const LIVE_HOST = 'waelghazel.github.io';

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

let active = false;
let started = false;

export const analyticsEnabled = ID !== '';

export function getConsent(): Consent | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'granted' || v === 'denied' ? v : null;
  } catch {
    return null;
  }
}

// gtag.js expects the `arguments` object itself in the queue, not an array.
function gtag(..._args: unknown[]) {
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
}

const setDisabled = (off: boolean) => {
  (window as unknown as Record<string, unknown>)[`ga-disable-${ID}`] = off;
};

/** Start measuring if the visitor has accepted. Page changes are counted by GA itself. */
export function startAnalytics() {
  if (!analyticsEnabled || getConsent() !== 'granted') return;
  activate();
}

function activate() {
  active = true;
  setDisabled(false);
  if (started) return;
  started = true;
  gtag('js', new Date());
  gtag('config', ID, {
    cookie_domain: 'none',
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  if (location.hostname !== LIVE_HOST) return;
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
  document.head.appendChild(s);
}

export function setConsent(value: Consent) {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // Storage blocked: the choice lasts for this visit only.
  }
  if (value === 'granted') return activate();
  active = false;
  setDisabled(true);
  for (const c of document.cookie.split('; ')) {
    const name = c.split('=')[0];
    if (name.startsWith('_ga')) document.cookie = `${name}=; Max-Age=0; path=/`;
  }
}

/** Count an action (CV download, paper click...). Does nothing without consent. */
export function track(event: string) {
  // GA event names: letters, digits and underscores, 40 characters at most.
  if (active) gtag('event', event.replace(/\W/g, '_').slice(0, 40));
}
