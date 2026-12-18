import { Link } from 'react-router-dom';
import { Brand } from './Navbar.jsx';

export default function Footer() {
  return (
    <footer className="rl-footer">
      <div className="container">
        <div className="row g-4">
          <div className="col-lg-4">
            <div className="mb-3"><Brand /></div>
            <p className="small mb-0">
              A marketplace that helps suppliers and reuse partners discover, request and exchange reusable
              materials, so useful resources stay in use for longer.
            </p>
          </div>
          <div className="col-6 col-lg-2">
            <h6>Platform</h6>
            <ul className="list-unstyled small">
              <li><Link to="/materials">Browse Materials</Link></li>
              <li><Link to="/how-it-works">How It Works</Link></li>
              <li><Link to="/about">About Us</Link></li>
            </ul>
          </div>
          <div className="col-6 col-lg-2">
            <h6>Account</h6>
            <ul className="list-unstyled small">
              <li><Link to="/login">Login</Link></li>
              <li><Link to="/register">Register</Link></li>
            </ul>
          </div>
          <div className="col-lg-4">
            <h6>Sustainable Development Goals</h6>
            <p className="small mb-1"><i className="bi bi-recycle me-2" />SDG 12: Responsible Consumption and Production</p>
            <p className="small mb-0"><i className="bi bi-lightbulb me-2" />SDG 9: Industry, Innovation and Infrastructure</p>
          </div>
        </div>
        <hr className="border-secondary my-4" />
        <div className="small d-flex justify-content-between flex-wrap gap-2">
          <span>© {new Date().getFullYear()} ReLoop Market. Built for the TechForChange 2026 Hackathon.</span>
          <span>ReLoop Market does not process payments. Exchanges are arranged directly between parties.</span>
        </div>
      </div>
    </footer>
  );
}
