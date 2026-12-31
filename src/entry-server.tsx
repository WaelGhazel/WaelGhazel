/** Build-time render entry used by scripts/prerender.mjs. */
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App from './App.tsx';
import { BASENAME, CONTENT, SITE } from './lib/content';
import { allRoutes, getMeta, alternatePaths, absoluteUrl, PORTRAIT_URL } from './lib/seo';

export function render(path: string): string {
  return renderToString(
    <StaticRouter location={`${BASENAME}${path}`} basename={BASENAME}>
      <App />
    </StaticRouter>,
  );
}

export { allRoutes, getMeta, alternatePaths, absoluteUrl, PORTRAIT_URL, CONTENT, SITE };
