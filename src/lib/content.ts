import enData from '../data/en.json';
import frData from '../data/fr.json';
import site from '../data/site.json';

export type Lang = 'en' | 'fr';
export type Content = typeof enData;
export type Project = Content['projects']['items'][number];

export const CONTENT: Record<Lang, Content> = { en: enData, fr: frData as Content };
export const SITE = site;
export const SITE_URL = 'https://waelghazel.github.io/WaelGhazel';
export const BASENAME = '/WaelGhazel';

/** URL of a file in /public, with exactly one slash after the base path. */
export const asset = (path: string) => `${BASENAME}/${path.replace(/^\/+/, '')}`;

/** Router path for a page in a language: localPath('fr', '/research/') -> '/fr/research/'. */
export const localPath = (lang: Lang, path: string) => (lang === 'fr' ? `/fr${path}` : path);

/** Path of the same page in the other language. */
export function otherLangPath(pathname: string): string {
  if (pathname === '/fr' || pathname.startsWith('/fr/')) return pathname.slice(3) || '/';
  return `/fr${pathname}`;
}

export const langFromPath = (pathname: string): Lang =>
  pathname === '/fr' || pathname.startsWith('/fr/') ? 'fr' : 'en';


type Period = { start: string; end: string };

/** Month index for "YYYY-MM", or for the current month when empty. */
function monthIndex(ym: string): number {
  if (!ym) {
    const now = new Date();
    return now.getFullYear() * 12 + now.getMonth();
  }
  const [y, m] = ym.split('-').map(Number);
  return y * 12 + (m - 1);
}

/** Total experience across all jobs (both months counted), rounded down to the half year, e.g. "3.5+". */
export function totalExperience(periods: Period[]): string {
  const months = periods.reduce((sum, p) => sum + monthIndex(p.end) - monthIndex(p.start) + 1, 0);
  return `${Math.floor(months / 6) / 2}+`;
}

/** "Jun 2023 – Present" / "Juin 2023 – aujourd’hui", built from the stored months. */
export function formatPeriod(p: Period, lang: Lang, present: string): string {
  const fmt = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', {
      month: 'short',
      year: 'numeric',
    });
  };
  const text = `${fmt(p.start)} – ${p.end ? fmt(p.end) : present}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

declare global {
  interface Window {
    goatcounter?: { count: (vars: { path: string; title?: string; event?: boolean }) => void };
  }
}

/** Send a GoatCounter event when analytics is configured; does nothing otherwise. */
export function track(event: string) {
  if (typeof window !== 'undefined') window.goatcounter?.count({ path: event, title: event, event: true });
}
