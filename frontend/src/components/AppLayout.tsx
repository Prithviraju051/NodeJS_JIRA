/**
 * components/AppLayout.tsx — Shared page layout wrapper
 *
 * Renders the fixed sidebar + main content area used by all authenticated pages.
 *
 * Props:
 *   title    — page title shown in the top bar
 *   children — the page content rendered in the scrollable main area
 *   action   — optional element rendered on the right side of the top bar
 *              (e.g. a "New Project" button)
 *
 * Usage:
 *   <AppLayout title="Dashboard" action={<button>+ New</button>}>
 *     <p>Page content here</p>
 *   </AppLayout>
 */

import { ReactNode } from 'react';
import Sidebar from './Sidebar';

interface Props {
  title: string;
  children: ReactNode;
  action?: ReactNode; // Optional top-bar action button
}

const AppLayout = ({ title, children, action }: Props) => (
  <div className="layout">
    {/* Fixed left sidebar with navigation */}
    <Sidebar />

    {/* Main content area — offset by sidebar width via CSS */}
    <main className="main">
      {/* Sticky top bar with page title and optional action */}
      <div className="topbar">
        <span className="topbar-title">{title}</span>
        {action}
      </div>

      {/* Scrollable page content */}
      <div className="page">{children}</div>
    </main>
  </div>
);

export default AppLayout;
