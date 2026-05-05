/**
 * components/Sidebar.tsx — Fixed left navigation sidebar
 *
 * Renders:
 *   - App logo / brand name
 *   - Navigation links (role-aware — super_admin sees extra links)
 *   - User avatar chip at the bottom (links to /profile)
 *   - Logout button
 *
 * navItems() returns the list of nav links based on the user's role.
 * super_admin gets additional links for user management and project creation.
 *
 * The avatar chip is a NavLink to /profile so users can click their
 * name/avatar to access profile settings.
 */

import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Returns navigation items based on the user's role */
const navItems = (role: string) => {
  const items = [
    { to: '/dashboard', label: 'Dashboard', icon: '⊞' },
    { to: '/tasks',     label: 'My Tasks',  icon: '✓' },
    { to: '/projects',  label: 'Projects',  icon: '◫' },
  ];

  // Extra links only visible to super_admin
  if (role === 'super_admin') {
    items.push({ to: '/admin/users',  label: 'Users',       icon: '👥' });
    items.push({ to: '/projects/new', label: 'New Project', icon: '+'  });
  }

  return items;
};

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  // Generate initials from the user's name for the avatar circle
  const initials = user?.name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || '?';

  return (
    <aside className="sidebar">
      {/* Brand */}
      <div className="sidebar-logo">⬡ ProjectHub</div>

      {/* Navigation links */}
      <nav className="sidebar-nav">
        {navItems(user?.role || '').map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <span style={{ fontSize: 16 }}>{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* User chip + logout at the bottom */}
      <div className="sidebar-footer">
        {/* Clicking the avatar/name navigates to the profile page */}
        <NavLink to="/profile" style={{ textDecoration: 'none' }}>
          <div
            className="user-chip"
            style={{ cursor: 'pointer', padding: '6px 4px', borderRadius: 8, transition: 'background 0.15s' }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface2)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            <div className="avatar">{initials}</div>
            <div className="user-info">
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role?.replace('_', ' ')}</div>
            </div>
          </div>
        </NavLink>

        <button className="btn btn-ghost btn-sm" style={{ width: '100%', marginTop: 8 }} onClick={handleLogout}>
          Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
