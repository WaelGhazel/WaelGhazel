import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ChevronDown, KeyRound, Loader2, LockOpen, Mail, X } from 'lucide-react';
import { useLang } from '../lib/lang';
import { track, type Lang } from '../lib/content';
import { downloadItem, getSession, TooManyAttempts, unlockVault, WrongPasscode, type VaultSession } from '../lib/vault';
import { RequestForm } from './RequestForm';

/**
 * "Download CV" button with a key: the CV is encrypted in the Vault, so the first click asks
 * for a passcode. Once unlocked (here or in the Private area), later clicks download directly.
 */
export function CvButton({ cv, className, children }: { cv: Lang; className: string; children: ReactNode }) {
  const { c } = useLang();
  const v = c.ui.vault;
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [passcode, setPasscode] = useState('');
  const [status, setStatus] = useState<'idle' | 'busy' | 'wrong' | 'notReady' | 'noAccess' | 'tooMany'>('idle');

  const save = async (s: VaultSession) => {
    await downloadItem(s, `cv-${cv}`, 'cv-en');
    track(`cv_download_${cv}`);
  };

  const onClick = async () => {
    const s = getSession();
    if (s?.keys.cv) {
      try {
        await save(s);
        return;
      } catch {
        // fall through to the dialog
      }
    }
    setStatus('idle');
    dialog.current?.showModal();
    input.current?.focus();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) return;
    setStatus('busy');
    try {
      const { session } = await unlockVault(passcode);
      track('vault_unlocked_cv_button');
      if (!session.keys.cv) {
        setPasscode('');
        setStatus('noAccess');
        return;
      }
      await save(session);
      setPasscode('');
      setStatus('idle');
      dialog.current?.close();
    } catch (err) {
      setStatus(err instanceof WrongPasscode ? 'wrong' : err instanceof TooManyAttempts ? 'tooMany' : 'notReady');
    }
  };

  // Close on a click on the backdrop.
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const onBackdrop = (e: MouseEvent) => e.target === d && d.close();
    d.addEventListener('click', onBackdrop);
    return () => d.removeEventListener('click', onBackdrop);
  }, []);


  return (
    <>
      <button type="button" onClick={onClick} className={className}>
        <KeyRound size={16} aria-hidden="true" className="shrink-0" />
        {children}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`cv-title-${cv}`}
        className="m-auto w-[min(92vw,30rem)] rounded-2xl border border-white/10 bg-surface p-0 text-white backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      >
        <div className="relative p-8">
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label={c.ui.cv.close}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-text-dim hover:bg-white/5 hover:text-white"
          >
            <X size={18} />
          </button>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10 text-accent">
            <KeyRound size={22} />
          </div>
          <h2 id={`cv-title-${cv}`} className="mt-5 text-2xl font-bold">
            {c.ui.cv.title}
          </h2>
          <p className="mt-3 leading-relaxed text-text-dim">{c.ui.cv.intro}</p>
          <form onSubmit={submit} className="mt-6 space-y-3">
            <label htmlFor={`cv-pass-${cv}`} className="block text-xs font-bold uppercase tracking-widest text-text-dim">
              {v.passcode}
            </label>
            <input
              ref={input}
              id={`cv-pass-${cv}`}
              type="password"
              autoComplete="off"
              value={passcode}
              onChange={e => {
                setPasscode(e.target.value);
                if (status !== 'busy') setStatus('idle');
              }}
              aria-invalid={status === 'wrong'}
              aria-describedby={`cv-status-${cv}`}
              className="min-h-12 w-full rounded-xl border border-white/15 bg-bg-dark px-4 text-white outline-none focus:border-accent"
            />
            <button type="submit" disabled={status === 'busy'} className="btn-primary flex w-full items-center justify-center gap-2 disabled:opacity-70">
              {status === 'busy' ? <Loader2 size={18} className="animate-spin" /> : <LockOpen size={18} />}
              {status === 'busy' ? v.unlocking : c.ui.cv.unlock}
            </button>
            <p id={`cv-status-${cv}`} role="status" className="min-h-6 text-sm font-medium text-accent">
              {status === 'wrong' ? v.wrong : status === 'tooMany' ? v.tooMany : status === 'notReady' ? v.notReady : status === 'noAccess' ? c.ui.cv.noAccess : ''}
            </p>
          </form>
          <details className="group rounded-xl border border-white/10 bg-white/[0.03] open:pb-4">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 font-bold hover:text-accent">
              <Mail size={16} className="shrink-0" /> {c.ui.cv.request}
              <ChevronDown size={16} className="ml-auto shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <div className="px-4 pt-2">
              <RequestForm groups={['cv']} />
            </div>
          </details>
        </div>
      </dialog>
    </>
  );
}
