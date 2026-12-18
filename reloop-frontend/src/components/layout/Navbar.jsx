import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { homePathFor, useAuth } from '../../context/AuthContext.jsx';

export function Brand({ to = '/' }) {
  return (
    <Link to={to} className="rl-brand">
      <span className="rl-brand-mark"><i className="bi bi-arrow-repeat" /></span>
      ReLoop Market
    </Link>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const close = () => setOpen(false);

  const links = [
    { to: '/', label: 'Home', end: true },
    { to: '/materials', label: 'Browse Materials' },
    { to: '/how-it-works', label: 'How It Works' },
    { to: '/about', label: 'About Us' },
  ];

  return (
    <header className="rl-navbar">
      <nav className="container d-flex align-items-center justify-content-between py-2">
        <Brand />
        <button className="btn btn-outline-secondary d-lg-none" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>
          <i className={`bi ${open ? 'bi-x-lg' : 'bi-list'}`} />
        </button>
        <div className={`${open ? 'd-flex' : 'd-none'} d-lg-flex flex-column flex-lg-row align-items-lg-center gap-2 position-absolute position-lg-static start-0 end-0 top-100 bg-white p-3 p-lg-0 border-bottom border-lg-0`}
             style={open ? { boxShadow: 'var(--rl-shadow)' } : undefined}>
          <ul className="navbar-nav flex-lg-row me-lg-3">
            {links.map((l) => (
              <li key={l.to} className="nav-item">
                <NavLink to={l.to} end={l.end} className="nav-link" onClick={close}>{l.label}</NavLink>
              </li>
            ))}
          </ul>
          {isAuthenticated ? (
            <div className="d-flex gap-2 flex-wrap">
              <Link to={homePathFor(user.role)} className="btn btn-primary" onClick={close}>
                <i className="bi bi-speedometer2 me-1" /> My Dashboard
              </Link>
              <button className="btn btn-outline-secondary" onClick={() => { close(); logout(); navigate('/'); }}>Logout</button>
            </div>
          ) : (
            <div className="d-flex gap-2 flex-wrap">
              <Link to="/login" className="btn btn-outline-secondary" onClick={close}>Login</Link>
              <Link to="/register" className="btn btn-outline-primary" onClick={close}>Register</Link>
              <Link to="/register" className="btn btn-primary" onClick={close}>Get Started</Link>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
