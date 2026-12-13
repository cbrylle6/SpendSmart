import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { useAuth } from '../../context/AuthContext';
import useDashboardData from '../../hooks/useDashboardData';
import { adminNavItems, navItems } from '../../constants/navigation';
//
// The frame around every logged-in page: top bar, sidebar, and the page itself.
export default function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [flash, setFlash] = useState(location.state?.flash || '');

  // Keeps the dashboard numbers fresh (see hooks/useDashboardData.js).
  const { data, loading, error, updatedAt, refresh } = useDashboardData(location.pathname);

  const menuItems = user?.role === 'admin' ? adminNavItems : navItems;

  return (
    <div className="app">
      <Topbar
        user={user}
        refreshKey={location.pathname}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onMenuClick={() => setSidebarOpen(true)}
        onLogout={logout}
      />

      <div className="app-body">
        <Sidebar items={menuItems} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="main">
          {flash && (
            <div className="alert alert-success" role="status">
              <span>{flash}</span>
              <button type="button" onClick={() => setFlash('')} aria-label="Dismiss message">
                ×
              </button>
            </div>
          )}

          {/* The key makes this block start over on every page change, which plays the page animation */}
          <div key={location.pathname} className="page-transition">
            <Outlet context={{ data, loading, error, searchTerm, updatedAt, refresh }} />
          </div>
        </main>
      </div>
    </div>
  );
}