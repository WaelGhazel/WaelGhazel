import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronDown, Download, FileText, Loader2, Lock, LockOpen, Mail } from 'lucide-react';
import { useLang } from '../lib/lang';
import { track } from '../lib/content';
import { RequestForm } from '../components/RequestForm';
import {
  clearSession,
  decryptItem,
  getSession,
  GROUPS,
  itemTitle,
  TooManyAttempts,
  unlockVault,
  VaultNotReady,
  WrongPasscode,
  type Group,
  type VaultItem,
  type VaultSession,
} from '../lib/vault';

/** Collapsible access-request form. */
function RequestBox({ groups, title }: { groups: readonly Group[]; title: string }) {
  return (
    <details className="group rounded-xl border border-white/10 bg-white/[0.03] open:pb-4">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 font-bold hover:text-accent">
        <Mail size={16} className="shrink-0" /> {title}
        <ChevronDown size={16} className="ml-auto shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="px-4 pt-2">
        <RequestForm groups={groups} />
      </div>
    </details>
  );
}


export default function Vault() {
  const { lang, c } = useLang();
  const v = c.ui.vault;
  const [passcode, setPasscode] = useState('');
  const [status, setStatus] = useState<'idle' | 'busy' | 'wrong' | 'notReady' | 'nothingNew' | 'tooMany'>('idle');
  const [vault, setVault] = useState<VaultSession | null>(null);
  // Already unlocked in this tab (e.g. through the CV button): open directly.
  useEffect(() => {
    const s = getSession();
    if (s) setVault(s);
  }, []);
  const [current, setCurrent] = useState<VaultItem | null>(null);
  const [view, setView] = useState<{ kind: 'pdf'; url: string } | { kind: 'error' } | null>(null);
  const urls = useRef<string[]>([]);

  // Add noindex for this page (the prerendered HTML already carries it).
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  const release = () => {
    urls.current.forEach(u => URL.revokeObjectURL(u));
    urls.current = [];
    setVault(null);
    setCurrent(null);
    setView(null);
    setPasscode('');
    setStatus('idle');
  };
  const lock = () => {
    clearSession();
    release();
  };
  // Leaving the page frees the documents but keeps the session for the CV button.
  useEffect(() => release, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) return;
    setStatus('busy');
    try {
      const { session, opened } = await unlockVault(passcode);
      track(`vault_unlocked_${session.manifest.sections.map(x => x.group).filter((g, i, a) => a.indexOf(g) === i).join('_')}`);
      setPasscode('');
      setStatus(opened.length === 0 ? 'nothingNew' : 'idle');
      setVault(session);
    } catch (err) {
      setStatus(err instanceof TooManyAttempts ? 'tooMany' : err instanceof WrongPasscode ? 'wrong' : err instanceof VaultNotReady ? 'notReady' : 'notReady');
    }
  };

  const open = async (item: VaultItem) => {
    if (!vault) return;
    setCurrent(item);
    setView(null);
    try {
      const data = await decryptItem(vault, item);
      const url = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
      urls.current.push(url);
      setView({ kind: 'pdf', url });
    } catch {
      setView({ kind: 'error' });
    }
  };

  const passcodeForm = (
          <form onSubmit={submit} className="space-y-3">
            <label htmlFor="passcode" className="block text-xs font-bold uppercase tracking-widest text-text-dim">
              {v.passcode}
            </label>
            <div className="flex flex-col gap-3">
              <input
                id="passcode"
                type="password"
                autoComplete="off"
                value={passcode}
                onChange={e => {
                  setPasscode(e.target.value);
                  if (status !== 'busy') setStatus('idle');
                }}
                aria-invalid={status === 'wrong'}
                aria-describedby="vault-status"
                className="min-h-12 flex-1 rounded-xl border border-white/15 bg-bg-dark px-4 text-white outline-none focus:border-accent"
              />
              <button type="submit" disabled={status === 'busy'} className="btn-primary flex items-center justify-center gap-2 disabled:opacity-70">
                {status === 'busy' ? <Loader2 size={18} className="animate-spin" /> : <LockOpen size={18} />}
                {status === 'busy' ? v.unlocking : v.unlock}
              </button>
            </div>
            <p id="vault-status" role="status" className="min-h-6 text-sm font-medium text-accent">
              {status === 'wrong' ? v.wrong : status === 'notReady' ? v.notReady : status === 'nothingNew' ? v.nothingNew : status === 'tooMany' ? v.tooMany : ''}
            </p>
          </form>
  );

  if (!vault) {
    return (
      <div className="flex min-h-[80vh] items-center px-6 pt-24 sm:px-8 md:px-20">
        <div className="glass-card w-full max-w-xl p-8 md:p-10">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
            <Lock size={26} />
          </div>
          <h1 className="mt-6 text-4xl font-black">{v.title}</h1>
          <p className="mt-4 leading-relaxed text-text-dim">{v.intro}</p>
          <div className="mt-8">{passcodeForm}</div>
          <div className="mt-2">
            <RequestBox groups={GROUPS} title={c.ui.request.title} />
          </div>
        </div>
      </div>
    );
  }

  const missing = GROUPS.filter(g => !vault.keys[g]);

  return (
    <div className="px-6 pb-24 pt-28 sm:px-8 md:px-20 md:pt-24">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-black md:text-5xl">{v.title}</h1>
        <button onClick={lock} className="flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-6 font-bold hover:border-accent hover:text-accent">
          <Lock size={16} /> {v.lock}
        </button>
      </div>
      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[280px_1fr]">
        <nav className="space-y-6" aria-label={v.title}>
          {vault.manifest.sections.map((s, i) => (
            <div key={i}>
              <h2 className="text-xs font-bold uppercase tracking-widest text-text-dim">{s.title[lang]}</h2>
              <ul className="mt-2 space-y-1">
                {s.items.map(item => (
                  <li key={item.file}>
                    <button
                      onClick={() => open(item)}
                      aria-current={current?.file === item.file ? 'true' : undefined}
                      className={`nav-link-modern w-full text-left ${current?.file === item.file ? 'active' : ''}`}
                    >
                      <FileText size={16} className="shrink-0" /> <span>{itemTitle(item, lang)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {missing.length > 0 && (
            <div className="space-y-3 border-t border-border-glass pt-6">
              <h2 className="text-xs font-bold uppercase tracking-widest text-text-dim">{v.moreTitle}</h2>
              <ul className="space-y-1 text-sm text-text-dim">
                {missing.map(g => (
                  <li key={g}>· {v.groups[g]}</li>
                ))}
              </ul>
              <RequestBox groups={missing} title={c.ui.request.title} />
              <h3 className="pt-2 text-sm font-bold">{v.addPasscode}</h3>
              {passcodeForm}
            </div>
          )}
        </nav>
        <div className="glass-card min-h-[60vh]">
          {!current && <p className="text-text-dim">{v.openDoc}</p>}
          {current && !view && <Loader2 className="animate-spin text-accent" />}
          {current && view?.kind === 'error' && <p className="text-accent">{v.loadError}</p>}
          {current && view?.kind === 'pdf' && (
            <div className="flex h-full flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-bold">{itemTitle(current, lang)}</h2>
                <a href={view.url} download={current.name || `${itemTitle(current, lang)}.pdf`} className="btn-primary flex items-center gap-2">
                  <Download size={16} /> {v.download}
                </a>
              </div>
              <iframe src={view.url} title={itemTitle(current, lang)} className="h-[75vh] w-full rounded-xl border border-border-glass bg-white" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
