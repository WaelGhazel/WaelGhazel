import { useEffect, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Link as LinkIcon } from 'lucide-react';
import { useLang } from '../lib/lang';

/** Section title with a "#" anchor link that appears on hover, so any section can be shared directly. */
export function SectionHeading({ id, children }: { id: string; children: ReactNode }) {
  const { c } = useLang();
  return (
    <h2 className="section-heading group">
      <span>{children}</span>
      <a
        href={`#${id}`}
        aria-label={c.ui.sectionLink}
        className="text-text-dim opacity-0 transition-opacity hover:text-accent focus-visible:opacity-100 group-hover:opacity-100"
      >
        <LinkIcon size={20} />
      </a>
    </h2>
  );
}

/** Simple boxes-and-arrows diagram: horizontal on wide screens, vertical on phones. */
export function FlowDiagram({ steps }: { steps: string[] }) {
  return (
    <ol className="flex flex-col items-stretch gap-2 2xl:flex-row 2xl:items-center">
      {steps.map((step, i) => (
        <li key={i} className="flex min-w-0 flex-col items-center gap-2 2xl:flex-1 2xl:flex-row">
          <div className="w-full rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-center text-sm font-semibold">
            {step}
          </div>
          {i < steps.length - 1 && (
            <>
              <ArrowDown size={18} className="shrink-0 text-accent 2xl:hidden" aria-hidden="true" />
              <span className="hidden shrink-0 text-accent 2xl:block" aria-hidden="true">
                →
              </span>
            </>
          )}
        </li>
      ))}
    </ol>
  );
}

/** Floating button that appears after the first screen. */
export function BackToTop() {
  const { c } = useLang();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  if (!show) return null;
  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label={c.ui.backToTop}
      className="no-print fixed bottom-6 right-6 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-surface text-white shadow-lg transition-colors hover:bg-accent"
    >
      <ArrowUp size={20} />
    </button>
  );
}
