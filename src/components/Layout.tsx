import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  ClipboardList,
  Database,
  FileBarChart,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Shield,
  Sliders,
  UserCheck,
  Users,
  Award,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const PAGE_ICONS: Record<string, React.ReactNode> = {
  dashboard: <LayoutDashboard size={17} />,
  questions: <HelpCircle size={17} />,
  exams: <ClipboardList size={17} />,
  candidates: <GraduationCap size={17} />,
  candidate_exam_map: <UserCheck size={17} />,
  my_exams: <BookOpen size={17} />,
  my_results: <Award size={17} />,
  exam_wise_report: <FileBarChart size={17} />,
  roles: <Shield size={17} />,
  users: <Users size={17} />,
  master_data: <Database size={17} />,
  app_settings: <Sliders size={17} />,
};

const MENU_GROUPS_ORDER = [
  'Dashboard',
  'Questions',
  'Candidate',
  'Candidate Portal',
  'Reports',
  'System Settings',
];

export const Layout: React.FC = () => {
  const { user, allowedPages, appSettings, notifications, logout, hasPage } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const grouped = MENU_GROUPS_ORDER.map((group) => ({
    group,
    items: allowedPages.filter((p) => p.menu_group === group),
  })).filter((g) => g.items.length > 0);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">Navigation Menu</div>
        <nav className="sidebar-nav">
          {grouped.map(({ group, items }) => (
            <div key={group} className="nav-group">
              {group !== 'Dashboard' && <div className="nav-group-title">{group}</div>}
              {items.map((item) => (
                <NavLink
                  key={item.page_key}
                  to={item.route_path}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  {PAGE_ICONS[item.page_key] || <LayoutDashboard size={17} />}
                  <span>{item.page_name}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="main-area">
        <header className="navbar">
          <div className="navbar-brand">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle Menu"
            >
              <Menu size={18} />
            </button>
            {appSettings.logo_url ? (
              <img src={appSettings.logo_url} alt="Company Logo" className="navbar-logo" />
            ) : (
              <div className="navbar-logo">
                {(appSettings.company_name || 'E').slice(0, 1).toUpperCase()}
              </div>
            )}
            <span className="navbar-company">{appSettings.company_name || 'Apex Exam Portal'}</span>
          </div>

          <div className="navbar-actions">
            <div className="user-pill">
              <span className="user-pill-name">{user?.fullName || user?.username}</span>
              <span className="user-pill-role">{user?.roleName}</span>
            </div>

            <button
              type="button"
              className="icon-btn"
              title="Notifications"
              onClick={() => setNotifOpen((v) => !v)}
            >
              <Bell size={18} />
              {notifications.length > 0 && <span className="notif-badge" />}
            </button>

            {hasPage('app_settings') && (
              <button
                type="button"
                className="icon-btn"
                title="App Settings"
                onClick={() => navigate('/settings/app')}
              >
                <Settings size={18} />
              </button>
            )}

            <button
              type="button"
              className="icon-btn danger"
              title="Logout"
              onClick={handleLogout}
            >
              <LogOut size={18} />
            </button>

            {notifOpen && (
              <div className="notif-dropdown">
                <div style={{ fontWeight: 700, marginBottom: 8, fontSize: 13 }}>Recent Notifications</div>
                {notifications.length === 0 ? (
                  <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>No recent notifications</div>
                ) : (
                  notifications.map((n, i) => (
                    <div
                      key={i}
                      style={{
                        padding: '8px 0',
                        borderBottom: i < notifications.length - 1 ? '1px solid var(--border)' : 'none',
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: 12 }}>{n.title}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>{n.message}</div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
