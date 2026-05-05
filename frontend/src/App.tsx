/**
 * App.tsx — Root component: routing and auth context setup
 *
 * Wraps the entire app in:
 *   AuthProvider   — provides user, token, login, logout via React context
 *   BrowserRouter  — enables client-side routing
 *
 * Route access levels:
 *   Public (no auth required)  → /login, /signup
 *   Any authenticated user     → /dashboard, /tasks, /projects, /projects/:id, /profile
 *   super_admin only           → /projects/new, /admin/users
 *
 * ProtectedRoute handles redirecting unauthenticated users to /login
 * and unauthorised users (wrong role) to /dashboard.
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Tasks from './pages/Tasks';
import Projects from './pages/Projects';
import AdminUsers from './pages/AdminUsers';
import ProjectDetail from './pages/ProjectDetail';
import NewProject from './pages/NewProject';
import Profile from './pages/Profile';

const App = () => (
  <AuthProvider>
    <BrowserRouter>
      <Routes>
        {/* Redirect root to dashboard */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Protected routes — any authenticated user */}
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/tasks" element={<ProtectedRoute><Tasks /></ProtectedRoute>} />
        <Route path="/projects" element={<ProtectedRoute><Projects /></ProtectedRoute>} />
        <Route path="/projects/:id" element={<ProtectedRoute><ProjectDetail /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

        {/* Protected routes — super_admin only */}
        <Route path="/projects/new" element={<ProtectedRoute role="super_admin"><NewProject /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute role="super_admin"><AdminUsers /></ProtectedRoute>} />
      </Routes>
    </BrowserRouter>
  </AuthProvider>
);

export default App;
