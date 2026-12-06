import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App.tsx';
import { BASENAME } from './lib/content';
import './index.css';

const root = document.getElementById('root')!;
const app = (
  <StrictMode>
    <BrowserRouter basename={BASENAME}>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// Pages are pre-rendered at build time: hydrate them. The dev server serves an empty root: render.
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
