import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import HomePage from '../pages/HomePage';
import RoomsPage from '../pages/RoomsPage';
import RoomDetailPage from '../pages/RoomDetailPage';
import GalleryPage from '../pages/GalleryPage';
import AboutPage from '../pages/AboutPage';
import ContactPage from '../pages/ContactPage';
import PolicyPage from '../pages/PolicyPage';
import BookingLookupPage from '../pages/BookingLookupPage';
import BookingPage from '../features/booking/BookingPage';
import ProtectedRoute from '../features/authentication/ProtectedRoute';

const AdminLoginPage = lazy(() => import('../features/authentication/AdminLoginPage'));
const AdminForgotPasswordPage = lazy(() =>
  import('../features/authentication/AdminForgotPasswordPage')
);
const AdminResetPasswordPage = lazy(() =>
  import('../features/authentication/AdminResetPasswordPage')
);
const AdminLayout = lazy(() => import('../layouts/AdminLayout'));
const AdminOverviewPage = lazy(() => import('../features/admin/AdminOverviewPage'));
const AdminRoomsPage = lazy(() => import('../features/admin/AdminRoomsPage'));
const AdminBookingsPage = lazy(() => import('../features/admin/AdminBookingsPage'));
const AdminCustomersPage = lazy(() => import('../features/admin/AdminCustomersPage'));
const AdminPricingPage = lazy(() => import('../features/admin/AdminPricingPage'));
const AdminReportsPage = lazy(() => import('../features/admin/AdminReportsPage'));
const AdminNotificationsPage = lazy(() =>
  import('../features/admin/AdminNotificationsPage')
);
const AdminSettingsPage = lazy(() => import('../features/admin/AdminSettingsPage'));

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#F8F7F3]">
    <Loader2 className="w-7 h-7 animate-spin text-[#B99A64]" />
  </div>
);

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public Experience */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/rooms" element={<RoomsPage />} />
          <Route path="/rooms/:id" element={<RoomDetailPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/book" element={<BookingPage />} />
          <Route path="/booking-status" element={<BookingLookupPage />} />
          <Route path="/privacy-policy" element={<PolicyPage policyKey="privacy" />} />
          <Route path="/terms" element={<PolicyPage policyKey="terms" />} />
          <Route
            path="/cancellation-policy"
            element={<PolicyPage policyKey="cancellation" />}
          />
        </Route>

        {/* Admin Authentication */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin/forgot-password" element={<AdminForgotPasswordPage />} />
        <Route path="/admin/reset-password" element={<AdminResetPasswordPage />} />

        {/* Protected Lodge Management Software */}
        <Route element={<ProtectedRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverviewPage />} />
            <Route path="bookings" element={<AdminBookingsPage />} />
            <Route path="rooms" element={<AdminRoomsPage />} />
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="pricing" element={<AdminPricingPage />} />
            <Route path="notifications" element={<AdminNotificationsPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
