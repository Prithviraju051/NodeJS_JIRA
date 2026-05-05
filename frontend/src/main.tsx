/**
 * main.tsx — React application entry point
 *
 * Mounts the root <App /> component into the #root div defined in index.html.
 * StrictMode is enabled to surface potential issues during development
 * (double-invokes effects and renders to detect side effects).
 * Global CSS is imported here so it applies to the entire app.
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css'; // Global design tokens, layout, and utility classes

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
