import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { detectSystemLocale } from './locales/registry';
import { translate } from './locales/translator';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error(translate(detectSystemLocale(), 'app_root_not_found'));
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
