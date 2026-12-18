import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import { Brand } from '../components/layout/Navbar.jsx';
import NotificationBell from '../components/layout/NotificationBell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { initials } from '../utils/formatters.js';
import BackButton from '../components/layout/BackButton.jsx';

const NAV = {
  ORGANIZATION: [
    { to: '/organization', label: 'Overview', icon: 'bi-grid-1x2', end: true },
    { to: '/organization/browse', label: 'Browse Materials', icon: 'bi-search' },
    { to: '/organization/listings', label: 'My Listings', icon: 'bi-box-seam' },
    { to: '/organization/listings/new', label: 'Add New Listing', icon: 'bi-plus-circle' },
    { to: '/organization/requests', label: 'My Requests', icon: 'bi-send' },
    { to: '/organization/incoming', label: 'Incoming Requests', icon: 'bi-inbox' },
    { to: '/organization/exchanges', label: 'Exchanges', icon: 'bi-arrow-left-right' },
    { to: '/organization/reports', label: 'Reports', icon: 'bi-bar-chart-line' },
    { to: '/organization/profile', label: 'Profile', icon: 'bi-person-circle' },
  ],
  SUPPLIER: [
    { to: '/supplier', label: 'Overview', icon: 'bi-grid-1x2', end: true },
    { to: '/supplier/listings', label: 'My Listings', icon: 'bi-box-seam', end: true },
    { to: '/supplier/listings/new', label: 'Add New Listing', icon: 'bi-plus-circle' },
    { to: '/supplier/requests', label: 'Buyer Requests', icon: 'bi-inbox' },
    { to: '/supplier/exchanges', label: 'Exchanges', icon: 'bi-arrow-left-right' },
    { to: '/supplier/reports', label: 'Reports', icon: 'bi-bar-chart-line' },
    { to: '/supplier/profile', label: 'Profile', icon: 'bi-person-circle' },
  ],
  BUYER: [
    { to: '/buyer', label: 'Overview', icon: 'bi-grid-1x2', end: true },
    { to: '/buyer/browse', label: 'Browse Materials', icon: 'bi-search' },
    { to: '/buyer/requests', label: 'My Requests', icon: 'bi-send' },
    { to: '/buyer/accepted', label: 'Accepted Requests', icon: 'bi-check2-circle' },
    { to: '/buyer/exchanges', label: 'Exchanges', icon: 'bi-arrow-left-right' },
    { to: '/buyer/reports', label: 'Reports', icon: 'bi-bar-chart-line' },
    { to: '/buyer/profile', label: 'Profile', icon: 'bi-person-circle' },
  ],
  VERIFIER: [
    { to: '/verifier', label: 'Overview', icon: 'bi-grid-1x2', end: true },
    { to: '/verifier/flagged', label: 'Flagged Listings', icon: 'bi-flag' },
    { to: '/verifier/disputes', label: 'Disputes', icon: 'bi-exclamation-octagon' },
    { to: '/verifier/verification', label: 'Exchange Verification', icon: 'bi-patch-check' },
    { to: '/verifier/reports', label: 'Reports', icon: 'bi-bar-chart-line' },
    { to: '/verifier/profile', label: 'Profile', icon: 'bi-person-circle' },
  ],
};

const ROLE_LABEL = { ORGANIZATION: 'Organization', SUPPLIER: 'Organization', BUYER: 'Organization', VERIFIER: 'Network Verifier' };

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const items = user.role === 'VERIFIER' ? NAV.VERIFIER : NAV.ORGANIZATION;

  // Close the mobile drawer and the profile menu when the page changes.
  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenu(false);
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const doLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="dash-shell">
      <aside className={`dash-sidebar ${open ? 'open' : ''}`}>
        <div className="brand"><Brand to={user.role === 'VERIFIER' ? '/verifier' : '/organization'} /></div>
        <div className="dash-role">{ROLE_LABEL[user.role]}</div>
        <nav className="dash-nav" aria-label="Dashboard navigation">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
              <i className={`bi ${item.icon}`} /> {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="dash-nav pb-3">
          <button onClick={doLogout}><i className="bi bi-box-arrow-left" /> Logout</button>
        </div>
      </aside>
      <div className={`dash-backdrop ${open ? 'show' : ''}`} onClick={() => setOpen(false)} />

      <div className="dash-main">
        <header className="dash-topbar">
          <div className="d-flex align-items-center gap-2">
            <button className="btn btn-outline-secondary d-lg-none" onClick={() => setOpen(true)} aria-label="Open menu">
              <i className="bi bi-list" />
            </button>
            <Link to="/materials" className="btn btn-link text-decoration-none d-none d-md-inline">
              <i className="bi bi-shop me-1" /> Public marketplace
            </Link>
          </div>
          <div className="d-flex align-items-center gap-3">
            <NotificationBell />
            <div className="position-relative" ref={menuRef}>
              <button className="btn p-0 d-flex align-items-center gap-2 border-0" onClick={() => setMenu(!menu)} aria-label="Profile menu">
                <span className="avatar">{initials(user.fullName)}</span>
                <span className="text-start d-none d-md-block lh-sm">
                  <span className="d-block fw-semibold small">{user.fullName}</span>
                  <span className="d-block text-muted" style={{ fontSize: '0.75rem' }}>{user.organizationName || user.email}</span>
                </span>
                <i className="bi bi-chevron-down small text-muted" />
              </button>
              {menu && (
                <div className="notif-menu position-absolute end-0 mt-2 bg-white" style={{ width: 220, zIndex: 1050 }}>
                  <Link className="notif-item" to={user.role === 'VERIFIER' ? '/verifier/profile' : '/organization/profile'}><i className="bi bi-person me-2" />My profile</Link>
                  <button className="notif-item w-100 text-start border-0 bg-white" onClick={doLogout}><i className="bi bi-box-arrow-left me-2" />Logout</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="dash-content">
          <BackButton fallback={user.role === 'VERIFIER' ? '/verifier' : '/organization'} />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
