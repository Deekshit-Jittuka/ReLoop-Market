import { Outlet } from 'react-router-dom';
import Navbar from '../components/layout/Navbar.jsx';
import Footer from '../components/layout/Footer.jsx';
import BackButton from '../components/layout/BackButton.jsx';

export default function PublicLayout() {
  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      <main className="flex-grow-1">
        <BackButton fallback="/" />
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
