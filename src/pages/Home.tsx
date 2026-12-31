import { useState, type ComponentType } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  ChevronRight,
  ChevronDown,
  ExternalLink,
  Award,
  FileSearch,
  LayoutDashboard,
  Database,
  Network,
  ShieldCheck,
  UserSearch,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useLang } from '../lib/lang';
import { asset, formatPeriod, localPath, totalExperience, track } from '../lib/content';
import { SectionHeading } from '../components/ui';
import { scrollToSection } from '../components/Layout';
import { PublicationCard } from './Research';
import { CvButton } from '../components/CvButton';

export const projectIcons: Record<string, ComponentType<{ size?: number; className?: string }>> = {
  doc: FileSearch,
  shield: ShieldCheck,
  cv: UserSearch,
  bi: LayoutDashboard,
  dw: Database,
  agents: Network,
};

export default function Home() {
  const { lang, c } = useLang();
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const years = totalExperience(c.experience.items);

  return (
    <>
      {/* Hero */}
      <section id="hero" className="relative flex min-h-screen flex-col justify-center overflow-hidden px-6 pb-16 pt-24 sm:px-8 md:px-20 md:pt-0">
        <div className="no-print absolute inset-0 z-0">
          <picture>
            <source srcSet={asset('hero-bg.webp')} type="image/webp" />
            <img
              src={asset('hero-bg.jpg')}
              alt=""
              width={1280}
              height={720}
              fetchPriority="high"
              className="h-full w-full object-cover object-right opacity-40 md:object-center"
            />
          </picture>
          <div className="absolute inset-0 bg-gradient-to-r from-bg-dark via-bg-dark/80 to-transparent" />
        </div>

        <motion.div initial={{ y: 12 }} animate={{ y: 0 }} transition={{ duration: 0.3 }} className="relative z-10">
          <span className="badge mb-6 inline-block">{c.ui.badge}</span>
          <h1 className="text-6xl font-black leading-[0.9] md:text-8xl lg:text-[9vw]">
            {c.hero.name.split(' ')[0]} <br />
            <span className="bg-gradient-to-r from-accent to-orange-400 bg-clip-text text-transparent">
              {c.hero.name.split(' ').slice(1).join(' ')}
            </span>
          </h1>
          <div className="mt-10 max-w-3xl">
            <p className="font-display text-2xl font-medium text-white md:text-3xl">{c.hero.title}</p>
            <p className="mt-5 text-lg leading-relaxed text-text-dim">{c.hero.subtitle}</p>
            <p className="mt-4 text-sm font-medium text-text-dim">{c.hero.logistics}</p>
            <div className="no-print mt-8 flex flex-wrap gap-4">
              <CvButton cv={lang} className="btn-primary flex items-center gap-2">
                {c.ui.downloadCv}
              </CvButton>
              <a
                href="#contact"
                onClick={e => scrollToSection('contact') && e.preventDefault()}
                className="flex items-center gap-2 rounded-full border border-white/20 px-8 py-3 font-bold transition-all hover:border-accent hover:text-accent"
              >
                {c.ui.contactMe} <ArrowRight size={18} />
              </a>
            </div>
          </div>

          <dl aria-label="Key numbers" className="mt-14 grid max-w-3xl grid-cols-3 divide-x divide-white/10 border-t border-white/10 pt-6">
            {c.stats.map((stat, idx) => (
              <div key={idx} className={`flex flex-col ${idx === 0 ? 'pr-4' : 'px-4 md:px-6'}`}>
                <dt className="order-2 mt-1 text-xs font-medium leading-snug text-text-dim md:text-sm">{stat.label}</dt>
                <dd className="order-1 font-display text-3xl font-black text-accent md:text-4xl" suppressHydrationWarning>
                  {stat.kind === 'years' ? years : stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </motion.div>
      </section>

      {/* About */}
      <section id="about" className="px-6 py-24 sm:px-8 md:px-20">
        <SectionHeading id="about">{c.about.title}</SectionHeading>
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[280px_1fr] lg:gap-14">
          <div className="group relative w-full max-w-[280px] self-start">
            <div className="no-print absolute -inset-1 rounded-2xl bg-gradient-to-r from-accent to-orange-400 opacity-20 blur-md transition duration-500 group-hover:opacity-40"></div>
            <picture>
              <source srcSet={asset('wael-ghazel.webp')} type="image/webp" />
              <img
                src={asset('wael-ghazel.jpg')}
                alt={c.about.portraitAlt}
                width={280}
                height={280}
                loading="lazy"
                className="relative block aspect-square w-full rounded-2xl object-cover shadow-2xl"
              />
            </picture>
          </div>
          <div className="space-y-8">
            <p className="max-w-3xl text-lg leading-relaxed text-text-dim">{c.about.text}</p>
            <dl className="grid grid-cols-1 overflow-hidden rounded-2xl border border-border-glass bg-surface sm:grid-cols-2">
              {c.about.tiles.map((item, idx) => (
                <div
                  key={idx}
                  className={`border-border-glass px-6 py-5 ${idx > 0 ? 'border-t' : ''} ${idx === 1 ? 'sm:border-t-0' : ''} ${
                    idx % 2 === 1 ? 'sm:border-l' : ''
                  }`}
                >
                  <dt className="text-[11px] font-bold uppercase tracking-widest text-text-dim">{item.label}</dt>
                  <dd className="mt-1.5 font-semibold">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Experience */}
      <section id="experience" className="bg-surface/30 px-6 py-24 sm:px-8 md:px-20">
        <SectionHeading id="experience">{c.experience.title}</SectionHeading>
        <div className="space-y-12">
          {c.experience.items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-2 md:grid-cols-[180px_1fr] md:gap-8">
              <span className="pt-1 text-xs font-bold uppercase tracking-widest text-text-dim" suppressHydrationWarning>
                {formatPeriod(item, lang, c.experience.present)}
              </span>
              <div className="relative border-l border-border-glass pl-8">
                <div className="absolute -left-[5px] top-2 h-2 w-2 rounded-full bg-accent" />
                <h3 className="text-xl font-bold">{item.title}</h3>
                <p className="mt-1 font-medium text-accent">{item.company}</p>
                <ul className="mt-4 space-y-2 leading-relaxed text-text-dim">
                  {item.highlights.map((b, i) => (
                    <li key={i} className="flex gap-3">
                      <ChevronRight size={14} className="mt-1.5 shrink-0 text-accent" />
                      {b}
                    </li>
                  ))}
                </ul>
                {item.clientLine && <p className="mt-4 text-sm italic text-text-dim">{item.clientLine}</p>}
                <button
                  onClick={() => setExpanded(prev => ({ ...prev, [idx]: !prev[idx] }))}
                  aria-expanded={!!expanded[idx]}
                  className="no-print mt-4 flex min-h-11 items-center gap-1 text-xs font-bold uppercase tracking-widest text-accent hover:underline"
                >
                  {expanded[idx] ? c.ui.showLess : c.ui.showAll}
                  <ChevronDown size={14} className={`transition-transform ${expanded[idx] ? 'rotate-180' : ''}`} />
                </button>
                {expanded[idx] && (
                  <ul className="mt-2 space-y-2 text-sm leading-relaxed text-text-dim">
                    {item.bullets.map((b, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-text-dim" />
                        {b}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Research (summary) */}
      <section id="research" className="px-6 py-24 sm:px-8 md:px-20">
        <SectionHeading id="research">{c.research.title}</SectionHeading>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="lg:col-span-2">
            <PublicationCard />
          </div>
          <div className="glass-card">
            <span className="badge">{c.research.phd.label}</span>
            <h3 className="mt-4 text-xl font-bold">{c.research.phd.degree}</h3>
            <p className="mt-1 font-medium text-accent">{c.research.phd.institution}</p>
            <p className="mt-1 text-xs font-bold uppercase tracking-widest text-text-dim">{c.research.phd.date}</p>
            <p className="mt-4 leading-relaxed text-text-dim">{c.research.phd.topic}</p>
          </div>
          <div className="glass-card flex flex-col">
            <span className="badge w-fit">{c.research.ongoing.label}</span>
            <p className="mt-4 leading-relaxed text-text-dim">{c.research.ongoing.text}</p>
            <Link
              to={localPath(lang, '/research/')}
              className="mt-auto flex min-h-11 items-center gap-2 pt-6 text-xs font-bold uppercase tracking-widest hover:text-accent"
            >
              {c.ui.fullResearch} <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* Projects */}
      <section id="projects" className="bg-surface/30 px-6 py-24 sm:px-8 md:px-20">
        <SectionHeading id="projects">{c.projects.title}</SectionHeading>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {c.projects.items.map(project => {
            const Icon = projectIcons[project.icon];
            return (
              <article key={project.slug} className="glass-card group relative flex flex-col p-7 transition-transform duration-200 hover:-translate-y-1">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent transition-colors group-hover:bg-accent group-hover:text-white">
                    {Icon && <Icon size={22} />}
                  </div>
                  <span className="badge">{project.type}</span>
                </div>
                <h3 className="mt-6 text-xl font-bold leading-snug">
                  <Link
                    to={localPath(lang, `/projects/${project.slug}/`)}
                    onClick={() => track(`project_open_${project.slug}`)}
                    className="after:absolute after:inset-0 after:rounded-2xl"
                  >
                    {project.title}
                  </Link>
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-text-dim">{project.description}</p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {project.tech.map((t, i) => (
                    <span key={i} className="rounded-md bg-white/5 px-2.5 py-1 text-xs font-medium text-text-dim">
                      {t}
                    </span>
                  ))}
                </div>
                <div className="mt-auto pt-6">
                  <span className="flex items-center gap-2 border-t border-border-glass pt-5 text-xs font-bold uppercase tracking-widest text-white transition-colors group-hover:text-accent">
                    {c.ui.readCaseStudy} <ArrowRight size={14} />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Skills */}
      <section id="skills" className="px-6 py-24 sm:px-8 md:px-20">
        <SectionHeading id="skills">{c.skills.title}</SectionHeading>
        <div className="mb-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-text-dim">
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm border border-accent/30 bg-accent/15" /> {c.skills.legendPro}
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm border border-white/15" /> {c.skills.legendResearch}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {c.skills.groups.map((group, idx) => (
            <div key={idx} className="glass-card flex flex-col">
              <h3 className="text-lg font-bold">{group.name}</h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {group.pro.map((tag, i) => (
                  <span key={`p${i}`} className="rounded-md border border-accent/30 bg-accent/15 px-2.5 py-1 text-xs font-medium text-white">
                    {tag}
                  </span>
                ))}
                {group.research.map((tag, i) => (
                  <span key={`r${i}`} className="rounded-md border border-white/15 px-2.5 py-1 text-xs font-medium text-text-dim">
                    {tag}
                  </span>
                ))}
              </div>
              {group.usedIn && (
                <p className="mt-auto pt-5 text-xs text-text-dim">
                  <span className="font-bold uppercase tracking-widest text-accent">{c.ui.usedIn}:</span> {group.usedIn}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Education */}
      <section id="education" className="bg-surface/30 px-6 py-24 sm:px-8 md:px-20">
        <SectionHeading id="education">{c.education.title}</SectionHeading>
        <div className="space-y-10">
          {c.education.items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-2 md:grid-cols-[180px_1fr] md:gap-8">
              <span className="pt-1 text-xs font-bold uppercase tracking-widest text-text-dim">{item.date}</span>
              <div className="relative border-l border-border-glass pl-8">
                <div className="absolute -left-[5px] top-2 h-2 w-2 rounded-full bg-accent" />
                <h3 className="text-xl font-bold">{item.degree}</h3>
                <p className="mt-1 font-medium text-accent">{item.institution}</p>
                <p className="mt-3 text-sm leading-relaxed text-text-dim">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Certifications */}
      <section id="certifications" className="px-6 py-24 sm:px-8 md:px-20">
        <SectionHeading id="certifications">{c.certifications.title}</SectionHeading>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {c.certifications.items.map((cert, idx) => (
            <div key={idx} className="glass-card group flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent transition-all group-hover:bg-accent group-hover:text-white">
                <Award size={20} />
              </div>
              <div className="flex-1">
                <h3 className="mb-1 text-lg font-bold leading-tight">{cert.title}</h3>
                <p className="text-sm font-medium text-accent">{cert.issuer}</p>
                <div className="mt-4 flex items-center justify-between">
                  <p className="text-xs text-text-dim">{cert.date}</p>
                  {cert.link && (
                    <a
                      href={cert.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-11 items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-accent hover:underline"
                    >
                      {c.ui.verify} <ExternalLink size={10} />
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
