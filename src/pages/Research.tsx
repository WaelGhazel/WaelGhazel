import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, BookOpen, Check, Mic, Quote } from 'lucide-react';
import { useLang } from '../lib/lang';
import { localPath, track } from '../lib/content';

/** The CDVE paper: title, authors, venue, DOI and a button that copies the BibTeX entry. */
export function PublicationCard({ showBibtex = false }: { showBibtex?: boolean }) {
  const { c } = useLang();
  const p = c.research.publication;
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard?.writeText(p.bibtex).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <article className="glass-card border-accent/30">
      <span className="badge">{p.label}</span>
      <h3 className="mt-4 text-2xl font-bold leading-snug">{p.title}</h3>
      <p className="mt-3 text-text-dim">
        {p.authors.map((name, i) => (
          <span key={i}>
            {i > 0 && ', '}
            {i === p.selfIndex ? <strong className="font-bold text-white">{name}</strong> : name}
          </span>
        ))}
      </p>
      <p className="mt-2 font-medium text-accent">{p.venue}</p>
      <p className="mt-2 text-sm text-text-dim">{p.presented}</p>
      <div className="no-print mt-6 flex flex-wrap gap-3">
        <a
          href={`https://doi.org/${p.doi}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('paper_doi')}
          className="btn-primary inline-flex items-center gap-2"
        >
          <BookOpen size={16} /> {p.doiLabel}: {p.doi}
        </a>
        <button
          onClick={copy}
          className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 font-bold transition-all hover:border-accent hover:text-accent"
        >
          {copied ? <Check size={16} /> : <Quote size={16} />}
          <span aria-live="polite">{copied ? p.copiedLabel : p.citeLabel}</span>
        </button>
      </div>
      {showBibtex && (
        <pre className="mt-6 overflow-x-auto rounded-xl border border-border-glass bg-bg-dark p-4 text-xs leading-relaxed text-text-dim">
          <code>{p.bibtex}</code>
        </pre>
      )}
    </article>
  );
}

export default function Research() {
  const { lang, c } = useLang();
  const r = c.research;
  const researchProjects = c.projects.items.filter(p => p.slug === 'ae-rae' || p.slug === 'multi-agent-security');

  return (
    <div className="px-6 pb-24 pt-28 sm:px-8 md:px-20 md:pt-24">
      <h1 className="text-5xl font-black md:text-7xl">{r.title}</h1>
      <p className="mt-6 max-w-3xl text-lg leading-relaxed text-text-dim">{r.phd.topic}</p>

      <div className="mt-16 space-y-6">
        <PublicationCard showBibtex />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="glass-card">
            <span className="badge">{r.phd.label}</span>
            <h2 className="mt-4 text-xl font-bold">{r.phd.degree}</h2>
            <p className="mt-1 font-medium text-accent">{r.phd.institution}</p>
            <p className="mt-1 text-xs font-bold uppercase tracking-widest text-text-dim">{r.phd.date}</p>
            <p className="mt-4 leading-relaxed text-text-dim">{r.phd.topic}</p>
          </div>
          <div className="glass-card">
            <span className="badge">{c.ui.talks}</span>
            <p className="mt-4 flex gap-3 leading-relaxed text-text-dim">
              <Mic size={18} className="mt-1 shrink-0 text-accent" />
              <span>
                <strong className="text-white">{r.publication.title}</strong>
                <br />
                {c.ui.talkText}
              </span>
            </p>
          </div>
        </div>

        <div className="glass-card">
          <span className="badge">{r.ongoing.label}</span>
          <p className="mt-4 leading-relaxed text-text-dim">{r.ongoing.text}</p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {researchProjects.map(p => (
            <Link
              key={p.slug}
              to={localPath(lang, `/projects/${p.slug}/`)}
              onClick={() => track(`project_open_${p.slug}`)}
              className="glass-card group flex items-center justify-between gap-4"
            >
              <span>
                <span className="badge">{p.type}</span>
                <span className="mt-3 block text-lg font-bold">{p.title}</span>
              </span>
              <ArrowRight className="shrink-0 text-text-dim transition-colors group-hover:text-accent" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
