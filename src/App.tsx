/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Route, Routes } from 'react-router';
import Layout from './components/Layout';
import Home from './pages/Home';
import Research from './pages/Research';
import Project from './pages/Project';
import Vault from './pages/Vault';
import NotFound from './pages/NotFound';

function pages() {
  return (
    <>
      <Route index element={<Home />} />
      <Route path="research" element={<Research />} />
      <Route path="projects/:slug" element={<Project />} />
      <Route path="vault" element={<Vault />} />
      <Route path="*" element={<NotFound />} />
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="fr" element={<Layout lang="fr" />}>
        {pages()}
      </Route>
      <Route path="/" element={<Layout lang="en" />}>
        {pages()}
      </Route>
    </Routes>
  );
}
