import { Routes, Route, NavLink, useLocation } from 'react-router-dom';
import DashboardPage from './pages/DashboardPage';
import ImportPage from './pages/ImportPage';
import IssuesPage from './pages/IssuesPage';
import AnalyticsPage from './pages/AnalyticsPage';
import SparePartsPage from './pages/SparePartsPage';
import SettingsPage from './pages/SettingsPage';

const navItems = [
  { path: '/', label: 'Dashboard', icon: '\u25A6' },
  { path: '/import', label: 'Import', icon: '\u21EA' },
  { path: '/issues', label: 'Issues Grid', icon: '\u2630' },
  { path: '/analytics', label: 'Analytics', icon: '\u2B21' },
  { path: '/spare-parts', label: 'Spare Parts', icon: '\u2699' },
  { path: '/settings', label: 'Settings / Rules', icon: '\u2638' },
];

const pageTitle: Record<string, string> = {
  '/': 'Dashboard',
  '/import': 'Import ACC Issues',
  '/issues': 'Issues Grid',
  '/analytics': 'Analytics & Trends',
  '/spare-parts': 'Spare Parts Recommendations',
  '/settings': 'Settings & Classification Rules',
};

export default function App() {
  const location = useLocation();
  const title = pageTitle[location.pathname] || 'ACC Issues Analyzer';

  const handlePrint = () => window.print();

  return (
    <div className="app-layout">
      <nav className="sidebar">
        <div className="sidebar-logo">
          ACC Issues Analyzer
          <small>Local Desktop Tool</small>
        </div>
        <div className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) => isActive ? 'active' : ''}
            >
              <span className="sidebar-nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="main-content">
        <header className="page-header">
          <h1>{title}</h1>
          <div className="btn-group">
            <button className="btn btn-sm" onClick={handlePrint}>Print</button>
          </div>
        </header>

        <div className="page-body">
          <div className="print-title">{title}</div>
          <div className="print-date">Generated: {new Date().toLocaleDateString()}</div>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/import" element={<ImportPage />} />
            <Route path="/issues" element={<IssuesPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/spare-parts" element={<SparePartsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}
