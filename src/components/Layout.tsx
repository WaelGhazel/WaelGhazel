import { useEffect, useRef, useState, type ComponentType, type MouseEvent, type ReactNode } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import {
  Github,
  Linkedin,
  Phone,
  Globe,
  Mail,
  Menu,
  X,
  Home,
  User,
  Briefcase,
  FlaskConical,
  Layers,
  Zap,
  GraduationCap,
  Award,
} from 'lucide-react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { LangProvider } from '../lib/lang';
import { CONTENT, SITE, asset, localPath, otherLangPath, track, type Lang } from '../lib/content';
import { getMeta } from '../lib/seo';
import { BackToTop } from './ui';
import { CvButton } from './CvButton';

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

/** Scroll to a section of the current page, or return false when it isn't on this page. */
export function scrollToSection(id: string): boolean {
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: 'smooth' });
  history.replaceState(null, '', `#${id}`);
  return true;
}

export default function Layout({ lang }: { lang: Lang }) {
  const c = CONTENT[lang];
  const location = useLocation();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');
  const firstRender = useRef(true);

  const homePath = localPath(lang, '/');
  const isHome = location.pathname === homePath || location.pathname === homePath.replace(/\/$/, '');
  const pageSection = location.pathname.includes('/research')
    ? 'research'
    : location.pathname.includes('/projects/')
      ? 'projects'
      : location.pathname.includes('/vault')
        ? 'vault'
        : null;

  // Title, language and analytics on every navigation; scroll to the hash target or the top.
  useEffect(() => {
    const meta = getMeta(location.pathname.endsWith('/') ? location.pathname : `${location.pathname}/`);
    document.title = meta.title;
    document.documentElement.lang = lang;
    if (!firstRender.current) window.goatcounter?.count({ path: location.pathname + location.search });
    firstRender.current = false;
    setIsMenuOpen(false);
    const id = location.hash.slice(1);
    if (id) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    else window.scrollTo(0, 0);
  }, [location.pathname, location.hash, lang]);

  // Scroll spy on the home page
  useEffect(() => {
    if (!isHome) return;
    const ids = Object.keys(c.sidebar.nav);
    const onScroll = () => {
      const pos = window.scrollY + 300;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && pos >= el.offsetTop && pos < el.offsetTop + el.offsetHeight) {
          setActiveSection(id);
          break;
        }
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isHome, c]);

  const goToSection = (e: MouseEvent, id: string) => {
    setIsMenuOpen(false);
    if (isHome || id === 'contact') {
      if (scrollToSection(id)) {
        e.preventDefault();
        setActiveSection(id);
      }
    }
  };

  const switchLang = () => navigate(otherLangPath(location.pathname) + location.hash);

  const socialLinks = [
    { href: SITE.github, label: 'GitHub', icon: Github, event: 'contact_github' },
    { href: SITE.linkedin, label: 'LinkedIn', icon: Linkedin, event: 'contact_linkedin' },
    { href: c.contact.whatsapp, label: 'WhatsApp', icon: Phone, event: 'contact_whatsapp' },
  ];

  const navItems = Object.entries(c.sidebar.nav).map(([id, label]) => ({
    id,
    label,
    to: id === 'research' ? localPath(lang, '/research/') : `${homePath}#${id}`,
    active: isHome ? activeSection === id : pageSection === id,
  }));

  const cvLink = (className: string, children: ReactNode) => (
    <CvButton cv={lang} className={className}>
      {children}
    </CvButton>
  );

  return (
    <LangProvider value={lang}>
      <MotionConfig reducedMotion="user">
        <div className="relative min-h-screen">
          <div className="atmosphere no-print" />

          {/* Sidebar - desktop */}
          <aside className="no-print fixed left-0 top-0 hidden h-screen w-72 flex-col justify-between overflow-y-auto border-r border-border-glass bg-bg-dark/50 p-8 backdrop-blur-xl md:flex">
            <div>
              <Link to={homePath} className="mb-8 flex items-center gap-3">
                <img
                  src={asset('apple-touch-icon.png')}
                  alt="Wael Ghazel logo"
                  width={40}
                  height={40}
                  className="h-10 w-10 rounded-full object-cover shadow-[0_0_15px_rgba(231,74,59,0.3)]"
                />
                <span className="font-display text-xl font-bold tracking-tight">Wael Ghazel</span>
              </Link>
              <nav className="space-y-1" aria-label="Main">
                {navItems.map(item => {
                  const Icon = navIcons[item.id];
                  return (
                    <Link
                      key={item.id}
                      to={item.to}
                      onClick={e => item.id !== 'research' && goToSection(e, item.id)}
                      aria-current={item.active ? 'true' : undefined}
                      className={`nav-link-modern w-full ${item.active ? 'active' : ''}`}
                    >
                      <Icon size={18} />
                      <span className="font-medium">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-4 pt-6">
              {cvLink(
                'flex w-full items-center justify-center gap-2 rounded-xl bg-accent-solid py-3 text-xs font-bold uppercase tracking-widest text-white transition-all hover:shadow-[0_0_20px_rgba(231,74,59,0.4)]',
                c.ui.downloadCv,
              )}
              <button
                onClick={switchLang}
                aria-label={c.ui.switchLang}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-border-glass py-3 text-xs font-bold uppercase tracking-widest text-text-dim transition-all hover:bg-white/5 hover:text-white"
              >
                <Globe size={14} /> {lang === 'en' ? 'FR' : 'EN'}
              </button>
              <div className="flex justify-center gap-2">
                {socialLinks.map(({ href, label, icon: Icon, event }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    onClick={() => track(event)}
                    className="flex h-11 w-11 items-center justify-center text-text-dim transition-colors hover:text-accent"
                  >
                    <Icon size={20} />
                  </a>
                ))}
              </div>
            </div>
          </aside>

          {/* Header - mobile */}
          <header className="no-print fixed top-0 z-50 flex w-full items-center justify-between border-b border-border-glass bg-bg-dark/80 px-6 py-3 backdrop-blur-md md:hidden">
            <Link to={homePath} className="flex items-center gap-2">
              <img src={asset('apple-touch-icon.png')} alt="Wael Ghazel logo" width={32} height={32} className="h-8 w-8 rounded-full object-cover" />
              <span className="font-display font-bold">Wael Ghazel</span>
            </Link>
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label={isMenuOpen ? c.ui.closeMenu : c.ui.menu}
              aria-expanded={isMenuOpen}
              className="flex h-11 w-11 items-center justify-center text-white"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </header>

          {/* Menu - mobile */}
          <AnimatePresence>
            {isMenuOpen && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-bg-dark p-8 pt-24 md:hidden"
              >
                <nav className="space-y-3" aria-label="Main">
                  {navItems.map(item => (
                    <Link
                      key={item.id}
                      to={item.to}
                      onClick={e => item.id !== 'research' && goToSection(e, item.id)}
                      className="block text-2xl font-bold text-text-dim hover:text-white"
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
                {cvLink(
                  'btn-primary mt-8 flex items-center justify-center gap-2',
                  c.ui.downloadCv,
                )}
                <div className="mt-auto flex items-center justify-between border-t border-border-glass pt-8">
                  <button onClick={switchLang} className="min-h-11 font-bold text-accent">
                    {lang === 'en' ? 'FRANÇAIS' : 'ENGLISH'}
                  </button>
                  <div className="flex gap-2">
                    {socialLinks.map(({ href, label, icon: Icon, event }) => (
                      <a
                        key={label}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={label}
                        onClick={() => track(event)}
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

          <main className="flex-1 md:ml-72">
            <Outlet />

            {/* Contact - on every page */}
            <section id="contact" className="rounded-t-[3rem] bg-accent-solid px-6 py-24 text-white sm:px-8 md:px-20">
              <div className="max-w-4xl">
                <h2 className="mb-12 text-5xl font-black leading-tight md:text-7xl">{c.contact.title}</h2>
                <div className="grid grid-cols-1 gap-16 md:grid-cols-2">
                  <div className="space-y-8">
                    <div>
                      <span className="mb-4 block text-xs font-bold uppercase tracking-widest text-white/95">{c.contact.emailLabel}</span>
                      <a href={`mailto:${c.contact.email}`} onClick={() => track('contact_email')} className="break-all text-xl font-bold hover:underline">
                        {c.contact.email}
                      </a>
                    </div>
                    <div>
                      <span className="mb-4 block text-xs font-bold uppercase tracking-widest text-white/95">{c.contact.phoneLabel}</span>
                      <a href={c.contact.phoneHref} onClick={() => track('contact_phone')} className="text-xl font-bold hover:underline">
                        {c.contact.phone}
                      </a>
                    </div>
                    <div className="no-print flex flex-col gap-3 sm:flex-row">
                      <CvButton
                        cv="en"
                        className="flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-accent-solid transition-all hover:scale-105"
                      >
                        {c.contact.cvEn}
                      </CvButton>
                      <CvButton
                        cv="fr"
                        className="flex items-center justify-center gap-2 rounded-full border border-white px-6 py-3 text-sm font-bold transition-all hover:bg-white hover:text-accent-solid"
                      >
                        {c.contact.cvFr}
                      </CvButton>
                    </div>
                  </div>
                  <div className="flex flex-col justify-end gap-6">
                    <div className="no-print flex gap-6">
                      {socialLinks.map(({ href, label, icon: Icon, event }) => (
                        <a
                          key={label}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={label}
                          onClick={() => track(event)}
                          className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 transition-all hover:bg-white hover:text-accent"
                        >
                          <Icon size={24} />
                        </a>
                      ))}
                    </div>
                    <p className="text-sm font-medium text-white/80">
                      © <span suppressHydrationWarning>{new Date().getFullYear()}</span> {SITE.fullName}. <br />
                      {c.ui.rights}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </main>
          <BackToTop />
        </div>
      </MotionConfig>
    </LangProvider>
  );
}
