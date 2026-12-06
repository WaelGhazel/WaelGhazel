import { Link, useParams } from 'react-router';
import { ArrowLeft, ArrowRight, BookOpen, ExternalLink, Github } from 'lucide-react';
import { useLang } from '../lib/lang';
import { localPath, track } from '../lib/content';
import { FlowDiagram } from '../components/ui';
import { projectIcons } from './Home';
import NotFound from './NotFound';

export default function Project() {
  const { slug } = useParams();
  const { lang, c } = useLang();
  const items = c.projects.items;
  const index = items.findIndex(p => p.slug === slug);
  if (index === -1) return <NotFound />;

  const p = items[index];
  const next = items[(index + 1) % items.length];
  const Icon = projectIcons[p.icon];
  const links = [
    p.paper && { href: p.paper, label: c.ui.seePublication, icon: BookOpen, event: 'paper_doi' },
    p.link && { href: p.link, label: c.ui.viewCode, icon: Github, event: `project_github_${p.slug}` },
  ].filter(Boolean) as { href: string; label: string; icon: typeof BookOpen; event: string }[];

  return (
    <article className="px-6 pb-24 pt-28 sm:px-8 md:px-20 md:pt-24">
      <Link
        to={`${localPath(lang, '/')}#projects`}
        className="no-print inline-flex min-h-11 items-center gap-2 text-xs font-bold uppercase tracking-widest text-text-dim hover:text-accent"
      >
        <ArrowLeft size={14} /> {c.ui.allProjects}
      </Link>

      <header className="mt-8 flex flex-col gap-6 md:flex-row md:items-start">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-accent/10 text-accent">
          {Icon && <Icon size={30} />}
        </div>
        <div>
          <h1 className="text-4xl font-black leading-tight md:text-6xl">{p.title}</h1>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="badge">{p.type}</span>
            <span className="badge">{p.year}</span>
          </div>
        </div>
      </header>

      <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-12 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-12">
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest text-accent">{c.ui.context}</h2>
            <p className="mt-3 text-lg leading-relaxed text-text-dim">{p.context}</p>
          </section>
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest text-accent">{c.ui.problem}</h2>
            <p className="mt-3 text-lg leading-relaxed text-text-dim">{p.problem}</p>
          </section>
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest text-accent">{c.ui.howItWorks}</h2>
            <div className="mt-4">
              <FlowDiagram steps={p.flow} />
            </div>
          </section>
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest text-accent">{c.ui.built}</h2>
            <ul className="mt-4 space-y-3 text-lg leading-relaxed text-text-dim">
              {p.built.map((b, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  {b}
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest text-accent">{c.ui.role}</h2>
            <p className="mt-3 text-lg leading-relaxed text-text-dim">{p.role}</p>
          </section>
        </div>

        <aside className="space-y-8 xl:sticky xl:top-8 xl:self-start">
          <div className="glass-card">
            <h2 className="text-xs font-bold uppercase tracking-widest text-text-dim">{c.ui.stack}</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {p.tech.map((t, i) => (
                <span key={i} className="rounded-md bg-white/5 px-2.5 py-1 text-xs font-medium">
                  {t}
                </span>
              ))}
            </div>
            {links.length > 0 && (
              <>
                <h2 className="mt-8 text-xs font-bold uppercase tracking-widest text-text-dim">{c.ui.links}</h2>
                <div className="mt-3 space-y-1">
                  {links.map(l => (
                    <a
                      key={l.href}
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => track(l.event)}
                      className="flex min-h-11 items-center gap-2 font-bold hover:text-accent"
                    >
                      <l.icon size={16} /> {l.label} <ExternalLink size={12} className="text-text-dim" />
                    </a>
                  ))}
                </div>
              </>
            )}
          </div>
        </aside>
      </div>

      <Link
        to={localPath(lang, `/projects/${next.slug}/`)}
        onClick={() => track(`project_open_${next.slug}`)}
        className="no-print glass-card group mt-20 flex items-center justify-between gap-6"
      >
        <span>
          <span className="text-xs font-bold uppercase tracking-widest text-text-dim">{c.ui.nextProject}</span>
          <span className="mt-2 block text-2xl font-bold">{next.title}</span>
        </span>
        <ArrowRight size={28} className="shrink-0 text-text-dim transition-colors group-hover:text-accent" />
      </Link>
    </article>
  );
}
