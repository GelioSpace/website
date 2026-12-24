import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App, Outside } from './app.tsx';
import { localeFor, translator } from './messages.ts';
import './styles.css';
import { initData, language, show } from './telegram.ts';

const root = document.getElementById('root');
if (root === null) throw new Error('index.html has no #root');

const locale = localeFor(language);
const t = translator(locale);
document.documentElement.lang = locale;

createRoot(root).render(
  <StrictMode>
    {initData === undefined ? <Outside t={t} /> : <App t={t} initData={initData} />}
  </StrictMode>,
);
show();
