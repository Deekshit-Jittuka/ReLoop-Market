import { Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout.jsx';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';

import HomePage from '../pages/public/HomePage.jsx';
import BrowsePage from '../pages/public/BrowsePage.jsx';
import MaterialDetailsPage from '../pages/public/MaterialDetailsPage.jsx';
import HowItWorksPage from '../pages/public/HowItWorksPage.jsx';
import AboutPage from '../pages/public/AboutPage.jsx';
import NotFoundPage from '../pages/public/NotFoundPage.jsx';
import LoginPage from '../pages/auth/LoginPage.jsx';
import RegisterPage from '../pages/auth/RegisterPage.jsx';

import ExchangesPage from '../pages/shared/ExchangesPage.jsx';
import ReportsPage from '../pages/shared/ReportsPage.jsx';
import ProfilePage from '../pages/shared/ProfilePage.jsx';

import SupplierOverview from '../pages/supplier/SupplierOverview.jsx';
import SupplierListings from '../pages/supplier/SupplierListings.jsx';
import ListingFormPage from '../pages/supplier/ListingFormPage.jsx';
import SupplierRequests from '../pages/supplier/SupplierRequests.jsx';

import BuyerOverview from '../pages/buyer/BuyerOverview.jsx';
import RequestMaterialPage from '../pages/buyer/RequestMaterialPage.jsx';
import BuyerRequests from '../pages/buyer/BuyerRequests.jsx';

import VerifierOverview from '../pages/verifier/VerifierOverview.jsx';
import FlaggedListings from '../pages/verifier/FlaggedListings.jsx';
import Disputes from '../pages/verifier/Disputes.jsx';
import ExchangeVerification from '../pages/verifier/ExchangeVerification.jsx';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public website */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/materials" element={<BrowsePage base="/materials" />} />
        <Route path="/materials/:id" element={<MaterialDetailsPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Supplier dashboard */}
      <Route element={<ProtectedRoute roles={['SUPPLIER']} />}>
        <Route path="/supplier" element={<DashboardLayout />}>
          <Route index element={<SupplierOverview />} />
          <Route path="listings" element={<SupplierListings />} />
          <Route path="listings/new" element={<ListingFormPage />} />
          <Route path="listings/:id/edit" element={<ListingFormPage />} />
          <Route path="requests" element={<SupplierRequests />} />
          <Route path="exchanges" element={<ExchangesPage role="SUPPLIER" />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* Buyer dashboard */}
      <Route element={<ProtectedRoute roles={['BUYER']} />}>
        <Route path="/buyer" element={<DashboardLayout />}>
          <Route index element={<BuyerOverview />} />
          <Route path="browse" element={<BrowsePage base="/buyer/browse" embedded />} />
          <Route path="browse/:id" element={<MaterialDetailsPage />} />
          <Route path="request/:materialId" element={<RequestMaterialPage />} />
          <Route path="requests" element={<BuyerRequests />} />
          <Route path="accepted" element={<BuyerRequests onlyAccepted />} />
          <Route path="exchanges" element={<ExchangesPage role="BUYER" />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* Organization dashboard: every organization can supply and buy from others */}
      <Route element={<ProtectedRoute roles={['ORGANIZATION', 'SUPPLIER', 'BUYER']} />}>
        <Route path="/organization" element={<DashboardLayout />}>
          <Route index element={<SupplierOverview />} />
          <Route path="browse" element={<BrowsePage base="/organization/browse" embedded />} />
          <Route path="browse/:id" element={<MaterialDetailsPage />} />
          <Route path="request/:materialId" element={<RequestMaterialPage />} />
          <Route path="listings" element={<SupplierListings />} />
          <Route path="listings/new" element={<ListingFormPage />} />
          <Route path="listings/:id/edit" element={<ListingFormPage />} />
          <Route path="requests" element={<BuyerRequests />} />
          <Route path="accepted" element={<BuyerRequests onlyAccepted />} />
          <Route path="incoming" element={<SupplierRequests />} />
          <Route path="exchanges" element={<ExchangesPage role="ORGANIZATION" />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* Network Verifier dashboard */}
      <Route element={<ProtectedRoute roles={['VERIFIER']} />}>
        <Route path="/verifier" element={<DashboardLayout />}>
          <Route index element={<VerifierOverview />} />
          <Route path="flagged" element={<FlaggedListings />} />
          <Route path="disputes" element={<Disputes />} />
          <Route path="verification" element={<ExchangeVerification />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      <Route path="/home" element={<Navigate to="/" replace />} />
      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
