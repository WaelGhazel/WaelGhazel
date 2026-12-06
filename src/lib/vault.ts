/**
 * Browser side of the private area. Documents live in a Cloudflare Worker (vault-worker/):
 * a passcode unlocks one or more groups and returns a short-lived token per passcode; each
 * document is fetched with that token. Nothing private ships with the static site.
 */
import { SITE } from './content';

export const GROUPS = ['cv', 'academic', 'letters'] as const;
export type Group = (typeof GROUPS)[number];

export type VaultItem = {
  title: string | { en: string; fr: string };
  file: string;
  kind: 'pdf';
  /** Stable id for items the site links to directly, e.g. "cv-en". */
  id?: string;
  name?: string;
};
export type VaultSection = { title: { en: string; fr: string }; order: number; group: Group; items: VaultItem[] };
export type VaultManifest = { sections: VaultSection[] };

/** What this tab has unlocked so far: the token that opens each group, and their sections. */
export type VaultSession = { keys: Partial<Record<Group, string>>; manifest: VaultManifest };

export const itemTitle = (item: VaultItem, lang: 'en' | 'fr') => (typeof item.title === 'string' ? item.title : item.title[lang]);

const API = (import.meta.env.VITE_VAULT_API as string | undefined) || SITE.vaultApi;

// Unlocked state lives only in memory for this tab: gone on reload, never stored.
let session: VaultSession | null = null;
export const getSession = () => session;
export const clearSession = () => {
  session = null;
};

export class VaultNotReady extends Error {}
export class WrongPasscode extends Error {}
export class TooManyAttempts extends Error {}

async function call(path: string, init?: RequestInit) {
  if (!API) throw new VaultNotReady();
  try {
    return await fetch(`${API}${path}`, { ...init, cache: 'no-store' });
  } catch {
    throw new VaultNotReady();
  }
}

/** Check a passcode; the groups it opens are added to the session (a second passcode adds more). */
export async function unlockVault(passcode: string): Promise<{ session: VaultSession; opened: Group[] }> {
  const res = await call('/api/unlock', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  if (res.status === 401) throw new WrongPasscode();
  if (res.status === 429) throw new TooManyAttempts();
  if (!res.ok) throw new VaultNotReady();
  const data = (await res.json()) as { token: string; groups: Group[]; sections: VaultSection[] };

  const next: VaultSession = session
    ? { keys: { ...session.keys }, manifest: { sections: [...session.manifest.sections] } }
    : { keys: {}, manifest: { sections: [] } };
  const opened = data.groups.filter(g => !next.keys[g]);
  for (const g of data.groups) next.keys[g] = data.token;
  next.manifest.sections.push(...data.sections.filter(s => opened.includes(s.group)));
  next.manifest.sections.sort((a, b) => a.order - b.order);
  session = next;
  return { session, opened };
}

/** Fetch one document of an unlocked group. */
export async function decryptItem(s: VaultSession, item: VaultItem): Promise<ArrayBuffer> {
  const section = s.manifest.sections.find(sec => sec.items.includes(item));
  const token = section && s.keys[section.group];
  if (!token) throw new Error('Locked');
  const res = await call(`/api/doc/${item.file}`, { headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 403) {
    // Revoked or expired meanwhile: forget this group.
    if (section) delete s.keys[section.group];
    throw new WrongPasscode();
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.arrayBuffer();
}

/** Fetch the item with this id (e.g. "cv-fr") and save it through the browser's download. */
export async function downloadItem(s: VaultSession, id: string, fallbackId?: string) {
  const items = s.manifest.sections.flatMap(sec => sec.items);
  const item = items.find(i => i.id === id) ?? items.find(i => i.id === fallbackId);
  if (!item) throw new VaultNotReady();
  const data = await decryptItem(s, item);
  const url = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = item.name || `${item.id}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export type AccessRequest = { name: string; email: string; org: string; message: string; groups: Group[]; lang: 'en' | 'fr'; website?: string };

/** Send an access request; it appears in the admin page for approval. */
export async function requestAccess(r: AccessRequest) {
  const res = await call('/api/request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(r),
  });
  if (res.status === 429) throw new TooManyAttempts();
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}
