/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, type ComponentType } from 'react';
import {
  Github,
  Linkedin,
  Phone,
  Globe,
  Download,
  Mail,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  Menu,
  X,
  ExternalLink,
  Home,
  User,
  Briefcase,
  FlaskConical,
  Layers,
  Zap,
  GraduationCap,
  Award,
  FileSearch,
  LayoutDashboard,
  Database,
  Network,
  BookOpen,
  ShieldCheck,
  UserSearch,
  Quote,
  Check,
} from 'lucide-react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import enData from './data/en.json';
import frData from './data/fr.json';

type Content = typeof enData;

const LINKEDIN = 'https://www.linkedin.com/in/wael-ghazel/';
const GITHUB = 'https://github.com/WaelGhazel';

/** Build a URL for a file in /public, with exactly one slash after the base path. */
const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;

type Period = { start: string; end: string };

/** Month index (year * 12 + month) for "YYYY-MM", or for the current month when empty. */
function monthIndex(ym: string): number {
  if (!ym) {
    const now = new Date();
    return now.getFullYear() * 12 + now.getMonth();
  }
  const [y, m] = ym.split('-').map(Number);
  return y * 12 + (m - 1);
}

/** Total experience across all jobs (both months counted), rounded down to the half year, e.g. "3.5+". */
function totalExperience(periods: Period[]): string {
  const months = periods.reduce((sum, p) => sum + monthIndex(p.end) - monthIndex(p.start) + 1, 0);
  return `${Math.floor(months / 6) / 2}+`;
}

/** "Jun 2023 – Present" / "Juin 2023 – aujourd’hui", built from the stored months. */
function formatPeriod(p: Period, lang: 'en' | 'fr', present: string): string {
  const fmt = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { month: 'short', year: 'numeric' });
  };
  const text = `${fmt(p.start)} – ${p.end ? fmt(p.end) : present}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const projectIcons: Record<string, ComponentType<{ size?: number; className?: string }>> = {
  doc: FileSearch,
  shield: ShieldCheck,
  cv: UserSearch,
  bi: LayoutDashboard,
  dw: Database,
  agents: Network,
};

const navIcons: Record<string, ComponentType<{ size?: number }>> = {
  hero: Home,
  about: User,
  experience: Briefcase,
  research: FlaskConical,
  projects: Layers,
  skills: Zap,
  education: GraduationCap,
  certifications: Award,
  contact: Mail,
};

export default function App() {
  const [lang, setLang] = useState<'en' | 'fr'>('en');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);

  const content: Content = lang === 'en' ? enData : frData;
  const sectionIds = Object.keys(content.sidebar.nav);
  const years = totalExperience(content.experience.items);
  const { publication } = content.research;

  const toggleLanguage = () => setLang(prev => (prev === 'en' ? 'fr' : 'en'));

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const scrollTo = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
      setIsMenuOpen(false);
      setActiveSection(id);
    }
  };

  // Simple scroll spy
  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 300;
      for (const section of sectionIds) {
        const element = document.getElementById(section);
        if (element && scrollPosition >= element.offsetTop && scrollPosition < element.offsetTop + element.offsetHeight) {
          setActiveSection(section);
          break;
        }
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [sectionIds.join()]);

  const socialLinks = [
    { href: GITHUB, label: 'GitHub', icon: Github },
    { href: LINKEDIN, label: 'LinkedIn', icon: Linkedin },
    { href: content.contact.whatsapp, label: 'WhatsApp', icon: Phone },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen">
        <div className="atmosphere" />

        {/* Sidebar Navigation - Desktop */}
        <aside className="fixed left-0 top-0 hidden h-screen w-72 flex-col justify-between overflow-y-auto border-r border-border-glass bg-bg-dark/50 p-8 backdrop-blur-xl md:flex">
          <div>
            <div className="flex items-center gap-3 mb-8">
              <img
                src={asset('apple-touch-icon.png')}
                alt="Wael Ghazel logo"
                className="h-10 w-10 rounded-full object-cover shadow-[0_0_15px_rgba(231,74,59,0.3)]"
              />
              <span className="font-display text-xl font-bold tracking-tight">Wael Ghazel</span>
            </div>

            <nav className="space-y-1">
              {Object.entries(content.sidebar.nav).map(([id, label]) => {
                const Icon = navIcons[id];
                return (
                  <button
                    key={id}
                    onClick={() => scrollTo(id)}
                    className={`nav-link-modern w-full ${activeSection === id ? 'active' : ''}`}
                  >
                    <Icon size={18} />
                    <span className="font-medium">{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-4 pt-6">
            <a
              href={asset(content.ui.cvFile)}
              download
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3 text-xs font-bold uppercase tracking-widest text-white transition-all hover:shadow-[0_0_20px_rgba(231,74,59,0.4)]"
            >
              <Download size={14} /> {content.ui.downloadCv}
            </a>
            <button
              onClick={toggleLanguage}
              aria-label={content.ui.switchLang}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-border-glass py-3 text-xs font-bold uppercase tracking-widest text-text-dim transition-all hover:bg-white/5 hover:text-white"
            >
              <Globe size={14} /> {lang === 'en' ? 'FR' : 'EN'}
            </button>
            <div className="flex justify-center gap-2">
              {socialLinks.map(({ href, label, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-11 w-11 items-center justify-center text-text-dim hover:text-accent transition-colors"
                >
                  <Icon size={20} />
                </a>
              ))}
            </div>
          </div>
        </aside>

        {/* Mobile Header */}
        <header className="fixed top-0 z-50 flex w-full items-center justify-between border-b border-border-glass bg-bg-dark/80 px-6 py-4 backdrop-blur-md md:hidden">
          <div className="flex items-center gap-2">
            <img src={asset('apple-touch-icon.png')} alt="Wael Ghazel logo" className="h-8 w-8 rounded-full object-cover" />
            <span className="font-display font-bold">Wael Ghazel</span>
          </div>
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label={isMenuOpen ? content.ui.closeMenu : content.ui.menu}
            className="flex h-11 w-11 items-center justify-center text-white"
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </header>

        {/* Mobile Menu Overlay */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-bg-dark p-8 pt-24 md:hidden"
            >
              <nav className="space-y-3">
                {Object.entries(content.sidebar.nav).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => scrollTo(key)}
                    className="block text-2xl font-bold text-text-dim hover:text-white"
                  >
                    {label}
                  </button>
                ))}
              </nav>
              <a href={asset(content.ui.cvFile)} download className="btn-primary mt-8 flex items-center justify-center gap-2">
                <Download size={18} /> {content.ui.downloadCv}
              </a>
              <div className="mt-auto flex items-center justify-between border-t border-border-glass pt-8">
                <button onClick={toggleLanguage} className="font-bold text-accent">
                  {lang === 'en' ? 'FRANÇAIS' : 'ENGLISH'}
                </button>
                <div className="flex gap-2">
                  {socialLinks.map(({ href, label, icon: Icon }) => (
                    <a
                      key={label}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={label}
                      className="flex h-11 w-11 items-center justify-center text-text-dim hover:text-white"
                    >
                      <Icon size={24} />
                    </a>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content Area */}
        <main className="flex-1 md:ml-72">
          {/* Hero Section */}
          <section id="hero" className="relative flex min-h-screen flex-col justify-center px-8 pt-24 pb-16 md:px-20 md:pt-0 overflow-hidden">
            <div className="absolute inset-0 z-0">
              <img
                src={asset('hero-bg.jpg')}
                alt=""
                className="h-full w-full object-cover object-right md:object-center opacity-40"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-bg-dark via-bg-dark/80 to-transparent" />
            </div>

            <motion.div
              initial={{ y: 12 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.3 }}
              className="relative z-10"
            >
              <span className="badge mb-6 inline-block">{content.ui.badge}</span>
              <h1 className="text-6xl font-black leading-[0.9] md:text-8xl lg:text-[9vw]">
                {content.hero.name.split(' ')[0]} <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-orange-400">
                  {content.hero.name.split(' ').slice(1).join(' ')}
                </span>
              </h1>
              <div className="mt-10 max-w-3xl">
                <p className="font-display text-2xl font-medium text-white md:text-3xl">{content.hero.title}</p>
                <p className="mt-5 text-lg text-text-dim leading-relaxed">{content.hero.subtitle}</p>
                <p className="mt-4 text-sm font-medium text-text-dim">{content.hero.logistics}</p>
                <div className="mt-8 flex flex-wrap gap-4">
                  <a href={asset(content.ui.cvFile)} download className="btn-primary flex items-center gap-2">
                    <Download size={18} /> {content.ui.downloadCv}
                  </a>
                  <button
                    onClick={() => scrollTo('contact')}
                    className="flex items-center gap-2 rounded-full border border-white/20 px-8 py-3 font-bold transition-all hover:border-accent hover:text-accent"
                  >
                    {content.ui.contactMe} <ArrowRight size={18} />
                  </button>
                </div>
              </div>

              {/* Key numbers */}
              <dl
                aria-label="Key numbers"
                className="mt-14 grid max-w-3xl grid-cols-3 divide-x divide-white/10 border-t border-white/10 pt-6"
              >
                {content.stats.map((stat, idx) => (
                  <div key={idx} className={`flex flex-col ${idx === 0 ? 'pr-4' : 'px-4 md:px-6'}`}>
                    <dt className="order-2 mt-1 text-xs font-medium leading-snug text-text-dim md:text-sm">{stat.label}</dt>
                    <dd className="order-1 font-display text-3xl font-black text-accent md:text-4xl">
                      {stat.kind === 'years' ? years : stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </motion.div>
          </section>

          {/* About Section */}
          <section id="about" className="px-8 py-24 md:px-20">
            <h2 className="section-heading">{content.about.title}</h2>
            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[280px_1fr] lg:gap-14">
              <div className="relative group w-full max-w-[280px] self-start">
                <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-accent to-orange-400 opacity-20 blur-md transition duration-500 group-hover:opacity-40"></div>
                <img
                  src={asset('profile.jpg')}
                  alt="Portrait of Wael Ghazel"
                  width={280}
                  height={280}
                  className="relative block aspect-square w-full rounded-2xl object-cover shadow-2xl"
                />
              </div>
              <div className="space-y-8">
                <p className="max-w-3xl text-lg leading-relaxed text-text-dim">{content.about.text}</p>
                <dl className="grid grid-cols-1 overflow-hidden rounded-2xl border border-border-glass bg-surface sm:grid-cols-2">
                  {content.about.tiles.map((item, idx) => (
                    <div
                      key={idx}
                      className={`px-6 py-5 border-border-glass ${idx > 0 ? 'border-t' : ''} ${
                        idx === 1 ? 'sm:border-t-0' : ''
                      } ${idx % 2 === 1 ? 'sm:border-l' : ''}`}
                    >
                      <dt className="text-[11px] font-bold uppercase tracking-widest text-text-dim">{item.label}</dt>
                      <dd className="mt-1.5 font-semibold">{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </section>

          {/* Experience Section */}
          <section id="experience" className="px-8 py-24 md:px-20 bg-surface/30">
            <h2 className="section-heading">{content.experience.title}</h2>
            <div className="space-y-12">
              {content.experience.items.map((item, idx) => (
                <div key={idx} className="relative pl-8 border-l border-border-glass">
                  <div className="absolute -left-[5px] top-2 h-2 w-2 rounded-full bg-accent" />
                  <span className="text-xs font-bold uppercase tracking-widest text-text-dim">
                    {formatPeriod(item, lang, content.experience.present)}
                  </span>
                  <h3 className="text-xl font-bold mt-2">{item.title}</h3>
                  <p className="text-accent font-medium mt-1">{item.company}</p>
                  <ul className="mt-4 space-y-2 text-text-dim leading-relaxed">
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
                    className="mt-4 flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-accent hover:underline"
                  >
                    {expanded[idx] ? content.ui.showLess : content.ui.showAll}
                    <ChevronDown size={14} className={`transition-transform ${expanded[idx] ? 'rotate-180' : ''}`} />
                  </button>
                  {expanded[idx] && (
                    <ul className="mt-4 space-y-2 text-sm text-text-dim leading-relaxed">
                      {item.bullets.map((b, i) => (
                        <li key={i} className="flex gap-3">
                          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-text-dim" />
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Research Section */}
          <section id="research" className="px-8 py-24 md:px-20">
            <h2 className="section-heading">{content.research.title}</h2>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="glass-card border-accent/30 lg:col-span-2">
                <span className="badge">{publication.label}</span>
                <h3 className="mt-4 text-2xl font-bold leading-snug">{publication.title}</h3>
                <p className="mt-3 text-text-dim">
                  {publication.authors.map((name, i) => (
                    <span key={i}>
                      {i > 0 && ', '}
                      {i === publication.selfIndex ? <strong className="font-bold text-white">{name}</strong> : name}
                    </span>
                  ))}
                </p>
                <p className="mt-2 font-medium text-accent">{publication.venue}</p>
                <p className="mt-2 text-sm text-text-dim">{publication.presented}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href={`https://doi.org/${publication.doi}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary inline-flex items-center gap-2"
                  >
                    <BookOpen size={16} /> {publication.doiLabel}: {publication.doi}
                  </a>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(publication.bibtex).then(() => {
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      });
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 font-bold transition-all hover:border-accent hover:text-accent"
                  >
                    {copied ? <Check size={16} /> : <Quote size={16} />}
                    {copied ? publication.copiedLabel : publication.citeLabel}
                  </button>
                </div>
              </div>
              <div className="glass-card">
                <span className="badge">{content.research.phd.label}</span>
                <h3 className="mt-4 text-xl font-bold">{content.research.phd.degree}</h3>
                <p className="mt-1 font-medium text-accent">{content.research.phd.institution}</p>
                <p className="mt-1 text-xs font-bold uppercase tracking-widest text-text-dim">{content.research.phd.date}</p>
                <p className="mt-4 text-text-dim leading-relaxed">{content.research.phd.topic}</p>
              </div>
              <div className="glass-card">
                <span className="badge">{content.research.ongoing.label}</span>
                <p className="mt-4 text-text-dim leading-relaxed">{content.research.ongoing.text}</p>
              </div>
            </div>
          </section>

          {/* Projects Section */}
          <section id="projects" className="px-8 py-24 md:px-20 bg-surface/30">
            <h2 className="section-heading">{content.projects.title}</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {content.projects.items.map((project, idx) => {
                const Icon = projectIcons[project.icon];
                const isExternal = project.link.startsWith('http');
                const linkLabel =
                  project.linkKind === 'github'
                    ? content.ui.viewCode
                    : project.linkKind === 'publication'
                      ? content.ui.seePublication
                      : content.ui.seeResearch;
                return (
                  <article
                    key={idx}
                    className="glass-card group flex flex-col p-7 transition-transform duration-200 hover:-translate-y-1"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent transition-colors group-hover:bg-accent group-hover:text-white">
                        {Icon && <Icon size={22} />}
                      </div>
                      <span className="badge">{project.type}</span>
                    </div>
                    <h3 className="mt-6 text-xl font-bold leading-snug">{project.title}</h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-text-dim">{project.description}</p>
                    <div className="mt-6 flex flex-wrap gap-2">
                      {project.tech.map((t, i) => (
                        <span key={i} className="rounded-md bg-white/5 px-2.5 py-1 text-xs font-medium text-text-dim">
                          {t}
                        </span>
                      ))}
                    </div>
                    <div className="mt-auto pt-6">
                      {project.link && (
                        <a
                          href={project.link}
                          {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                          onClick={
                            isExternal
                              ? undefined
                              : e => {
                                  e.preventDefault();
                                  scrollTo(project.link.slice(1));
                                }
                          }
                          className="flex items-center gap-2 border-t border-border-glass pt-5 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:text-accent"
                        >
                          {linkLabel} {isExternal ? <ExternalLink size={14} /> : <ArrowRight size={14} />}
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Skills Section */}
          <section id="skills" className="px-8 py-24 md:px-20">
            <h2 className="section-heading">{content.skills.title}</h2>
            <div className="mb-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-text-dim">
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm border border-accent/30 bg-accent/15" /> {content.skills.legendPro}
              </span>
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm border border-white/15" /> {content.skills.legendResearch}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {content.skills.groups.map((group, idx) => (
                <div key={idx} className="glass-card flex flex-col">
                  <h3 className="text-lg font-bold">{group.name}</h3>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {group.pro.map((tag, i) => (
                      <span
                        key={`p${i}`}
                        className="rounded-md border border-accent/30 bg-accent/15 px-2.5 py-1 text-xs font-medium text-white"
                      >
                        {tag}
                      </span>
                    ))}
                    {group.research.map((tag, i) => (
                      <span
                        key={`r${i}`}
                        className="rounded-md border border-white/15 px-2.5 py-1 text-xs font-medium text-text-dim"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  {group.usedIn && (
                    <p className="mt-auto pt-5 text-xs text-text-dim">
                      <span className="font-bold uppercase tracking-widest text-accent">{content.ui.usedIn}:</span> {group.usedIn}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Education Section */}
          <section id="education" className="px-8 py-24 md:px-20 bg-surface/30">
            <h2 className="section-heading">{content.education.title}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {content.education.items.map((item, idx) => (
                <div key={idx} className="glass-card">
                  <span className="text-xs font-bold uppercase tracking-widest text-text-dim">{item.date}</span>
                  <h3 className="text-xl font-bold mt-2">{item.degree}</h3>
                  <p className="text-accent font-medium mt-1">{item.institution}</p>
                  <p className="text-sm text-text-dim mt-4 leading-relaxed">{item.description}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Certifications Section */}
          <section id="certifications" className="px-8 py-24 md:px-20">
            <h2 className="section-heading">{content.certifications.title}</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {content.certifications.items.map((cert, idx) => (
                <div key={idx} className="glass-card group flex items-start gap-4">
                  <div className="h-10 w-10 shrink-0 rounded-lg bg-accent/10 flex items-center justify-center text-accent group-hover:bg-accent group-hover:text-white transition-all">
                    <Award size={20} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-lg leading-tight mb-1">{cert.title}</h3>
                    <p className="text-sm text-accent font-medium">{cert.issuer}</p>
                    <div className="flex items-center justify-between mt-4">
                      <p className="text-xs text-text-dim">{cert.date}</p>
                      {cert.link && (
                        <a
                          href={cert.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-bold uppercase tracking-widest text-accent hover:underline flex items-center gap-1"
                        >
                          {content.ui.verify} <ExternalLink size={10} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Contact Section */}
          <section id="contact" className="px-8 py-24 md:px-20 bg-accent text-white rounded-t-[3rem]">
            <div className="max-w-4xl">
              <h2 className="text-5xl md:text-7xl font-black leading-tight mb-12">{content.contact.title}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
                <div className="space-y-8">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-widest text-white/70 block mb-4">{content.contact.emailLabel}</span>
                    <a href={`mailto:${content.contact.email}`} className="text-xl font-bold break-all hover:underline">
                      {content.contact.email}
                    </a>
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-widest text-white/70 block mb-4">{content.contact.phoneLabel}</span>
                    <a href={content.contact.phoneHref} className="text-xl font-bold hover:underline">
                      {content.contact.phone}
                    </a>
                  </div>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <a
                      href={asset('CV/WaelGhazelEnglish.pdf')}
                      download
                      className="flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-accent transition-all hover:scale-105"
                    >
                      <Download size={16} /> {content.contact.cvEn}
                    </a>
                    <a
                      href={asset('CV/WaelGhazelFrançais.pdf')}
                      download
                      className="flex items-center justify-center gap-2 rounded-full border border-white px-6 py-3 text-sm font-bold transition-all hover:bg-white hover:text-accent"
                    >
                      <Download size={16} /> {content.contact.cvFr}
                    </a>
                  </div>
                </div>
                <div className="flex flex-col justify-end gap-6">
                  <div className="flex gap-6">
                    {socialLinks.map(({ href, label, icon: Icon }) => (
                      <a
                        key={label}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={label}
                        className="h-14 w-14 rounded-2xl bg-white/10 flex items-center justify-center hover:bg-white hover:text-accent transition-all"
                      >
                        <Icon size={24} />
                      </a>
                    ))}
                  </div>
                  <p className="text-white/70 text-sm font-medium">
                    © {new Date().getFullYear()} Mohammed Wael Ghazel. <br />
                    {content.ui.rights}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
    </MotionConfig>
  );
}
