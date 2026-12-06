import { useId, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { useLang } from '../lib/lang';
import { track } from '../lib/content';
import { requestAccess, TooManyAttempts, type Group } from '../lib/vault';

const field = 'min-h-12 w-full rounded-xl border border-white/15 bg-bg-dark px-4 text-white outline-none focus:border-accent';

/**
 * Access request: name, email, organization, which groups, message. It lands in the admin page,
 * where Wael grants (a passcode is created) or refuses it.
 */
export function RequestForm({ groups, preselected = groups }: { groups: readonly Group[]; preselected?: readonly Group[] }) {
  const { lang, c } = useLang();
  const r = c.ui.request;
  const id = useId();
  const [form, setForm] = useState({ name: '', email: '', org: '', message: '', website: '' });
  const [chosen, setChosen] = useState<Group[]>([...preselected]);
  const [status, setStatus] = useState<'idle' | 'busy' | 'sent' | 'error' | 'tooMany' | 'pickOne'>('idle');

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (chosen.length === 0) return setStatus('pickOne');
    setStatus('busy');
    try {
      await requestAccess({ ...form, groups: chosen, lang });
      track(`vault_request_${chosen.join('_')}`);
      setStatus('sent');
    } catch (err) {
      setStatus(err instanceof TooManyAttempts ? 'tooMany' : 'error');
    }
  };

  if (status === 'sent') {
    return (
      <p role="status" className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-4 leading-relaxed">
        <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-accent" /> {r.sent}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="text-sm leading-relaxed text-text-dim">{r.intro}</p>
      <div>
        <label htmlFor={`${id}-name`} className="mb-1 block text-xs font-bold uppercase tracking-widest text-text-dim">{r.name}</label>
        <input id={`${id}-name`} required maxLength={80} autoComplete="name" value={form.name} onChange={set('name')} className={field} />
      </div>
      <div>
        <label htmlFor={`${id}-email`} className="mb-1 block text-xs font-bold uppercase tracking-widest text-text-dim">{r.email}</label>
        <input id={`${id}-email`} type="email" required maxLength={120} autoComplete="email" value={form.email} onChange={set('email')} className={field} />
      </div>
      <div>
        <label htmlFor={`${id}-org`} className="mb-1 block text-xs font-bold uppercase tracking-widest text-text-dim">{r.org}</label>
        <input id={`${id}-org`} maxLength={120} autoComplete="organization" value={form.org} onChange={set('org')} className={field} />
      </div>
      {groups.length > 1 && (
        <fieldset>
          <legend className="mb-1 text-xs font-bold uppercase tracking-widest text-text-dim">{r.groups}</legend>
          {groups.map(g => (
            <label key={g} className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                checked={chosen.includes(g)}
                onChange={e => setChosen(e.target.checked ? [...chosen, g] : chosen.filter(x => x !== g))}
                className="h-5 w-5 accent-[var(--color-accent)]"
              />
              {c.ui.vault.groups[g]}
            </label>
          ))}
        </fieldset>
      )}
      <div>
        <label htmlFor={`${id}-msg`} className="mb-1 block text-xs font-bold uppercase tracking-widest text-text-dim">{r.message}</label>
        <textarea id={`${id}-msg`} rows={3} maxLength={1000} value={form.message} onChange={set('message')} className={`${field} py-3`} />
      </div>
      {/* Honeypot: hidden from people, filled by bots */}
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={set('website')} className="hidden" />
      <button type="submit" disabled={status === 'busy'} className="btn-primary flex w-full items-center justify-center gap-2 disabled:opacity-70">
        {status === 'busy' ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
        {status === 'busy' ? r.sending : r.send}
      </button>
      <p role="status" className="min-h-6 text-sm font-medium text-accent">
        {status === 'error' ? r.error : status === 'tooMany' ? c.ui.vault.tooMany : status === 'pickOne' ? r.pickOne : ''}
      </p>
    </form>
  );
}
