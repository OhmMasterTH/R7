import { useEffect } from 'react';
import { Routes, Route, useLocation, useSearchParams } from 'react-router-dom';
import { PublicLayout } from './layouts/PublicLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { RequireAuth, RequireStaff } from './components/RequireAuth';
import { trackPageView } from './utils/track';

// Public
import Home from './pages/Home';
import Exhibitions from './pages/Exhibitions';
import EventDetail from './pages/EventDetail';
import Workshops from './pages/Workshops';
import Shop from './pages/Shop';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import MyOrders from './pages/MyOrders';
import News from './pages/News';
import NewsDetail from './pages/NewsDetail';
import Contact from './pages/Contact';
import Membership from './pages/Membership';
import MemberProfile from './pages/MemberProfile';
import MyBooking from './pages/MyBooking';
import BookingDetail from './pages/BookingDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import GoogleCallback from './pages/GoogleCallback';
import LineCallback from './pages/LineCallback';
import BookingFlow from './pages/BookingFlow';
import NotFound from './pages/NotFound';

// Admin
import Dashboard from './pages/admin/Dashboard';
import AdminBookings from './pages/admin/AdminBookings';
import AdminEvents from './pages/admin/AdminEvents';
import AdminProducts from './pages/admin/AdminProducts';
import AdminOrders from './pages/admin/AdminOrders';
import AdminMembers from './pages/admin/AdminMembers';
import AdminCoupons from './pages/admin/AdminCoupons';
import AdminNews from './pages/admin/AdminNews';
import AdminWaiting from './pages/admin/AdminWaiting';
import Checkin from './pages/admin/Checkin';
import Attendance from './pages/admin/Attendance';
import Reports from './pages/admin/Reports';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminSettings from './pages/admin/AdminSettings';
import AdminUsers from './pages/admin/AdminUsers';
import AdminActivity from './pages/admin/AdminActivity';

function RootGate() {
  const [params] = useSearchParams();
  if (params.get('code')) {
    const state = params.get('state') ?? '';
    return state.startsWith('line:') ? <LineCallback /> : <GoogleCallback />;
  }
  return <Home />;
}

export default function App() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  useEffect(() => {
    trackPageView(pathname);
  }, [pathname]);

  return (
    <Routes>
      {/* Public */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<RootGate />} />
        <Route path="/exhibitions" element={<Exhibitions />} />
        <Route path="/events/:slug" element={<EventDetail />} />
        <Route path="/workshops" element={<Workshops />} />
        <Route path="/workshops/:slug" element={<EventDetail />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/shop/:id" element={<ProductDetail />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/news" element={<News />} />
        <Route path="/news/:slug" element={<NewsDetail />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/membership" element={<Membership />} />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/auth/callback" element={<GoogleCallback />} />

        {/* Member-only */}
        <Route element={<RequireAuth />}>
          <Route path="/member" element={<MemberProfile />} />
          <Route path="/my-booking" element={<MyBooking />} />
          <Route path="/booking/:bookingNo" element={<BookingDetail />} />
          <Route path="/my-orders" element={<MyOrders />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/book" element={<BookingFlow />} />
        </Route>
      </Route>

      {/* Admin */}
      <Route element={<RequireStaff />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="bookings" element={<AdminBookings />} />
          <Route path="events" element={<AdminEvents />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="members" element={<AdminMembers />} />
          <Route path="coupons" element={<AdminCoupons />} />
          <Route path="news" element={<AdminNews />} />
          <Route path="waiting" element={<AdminWaiting />} />
          <Route path="checkin" element={<Checkin />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="reports" element={<Reports />} />
          <Route path="analytics" element={<AdminAnalytics />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="activity" element={<AdminActivity />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}