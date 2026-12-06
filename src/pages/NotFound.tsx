import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { useLang } from '../lib/lang';
import { localPath } from '../lib/content';

export default function NotFound() {
  const { lang, c } = useLang();
  return (
    <div className="flex min-h-[70vh] flex-col justify-center px-6 pt-24 sm:px-8 md:px-20">
      <p className="font-display text-7xl font-black text-accent">404</p>
      <h1 className="mt-4 text-4xl font-bold">{c.ui.notFoundTitle}</h1>
      <p className="mt-4 text-lg text-text-dim">{c.ui.notFoundText}</p>
      <Link to={localPath(lang, '/')} className="btn-primary mt-8 inline-flex w-fit items-center gap-2">
        <ArrowLeft size={18} /> {c.ui.backHome}
      </Link>
    </div>
  );
}
