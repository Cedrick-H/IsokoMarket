import { lazy, Suspense } from 'react'
import { Route, Routes, Navigate } from 'react-router-dom'
import Layout from './components/layout/Layout'
import { RequireAuth, RequireStaff } from './components/common/RouteGuards'
import { PageLoader } from './components/common/Feedback'
import { isConfigured } from './lib/supabase'

import Home from './pages/Home'
import Shop from './pages/Shop'
import ProductDetails from './pages/ProductDetails'
import Categories from './pages/Categories'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Payment from './pages/Payment'
import OrderConfirmation from './pages/OrderConfirmation'
import OrderTracking, { TrackForm } from './pages/OrderTracking'
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import MyAccount from './pages/MyAccount'
import MyOrders from './pages/MyOrders'
import Wishlist from './pages/Wishlist'
import Notifications from './pages/Notifications'
import { About, Contact, FAQ, Privacy, Terms, NotFound, Offers } from './pages/Static'

// Admin area is code-split so shoppers never download it
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'))
const Dashboard = lazy(() => import('./admin/Dashboard'))
const AdminProducts = lazy(() => import('./admin/Products'))
const AdminCategories = lazy(() => import('./admin/Categories'))
const AdminOrders = lazy(() => import('./admin/Orders'))
const AdminPayments = lazy(() => import('./admin/Payments'))
const AdminCustomers = lazy(() => import('./admin/Customers'))
const AdminInventory = lazy(() => import('./admin/Inventory'))
const AdminPromotions = lazy(() => import('./admin/Promotions'))
const AdminDelivery = lazy(() => import('./admin/Delivery'))
const AdminEngagement = lazy(() => import('./admin/Engagement'))
const AdminSettings = lazy(() => import('./admin/Settings'))

function SetupNotice() {
  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 text-center">
      <h1 className="text-2xl font-extrabold text-brand-dark">Almost there: connect Supabase</h1>
      <p className="mt-3 text-sm text-gray-700">Copy <code>.env.example</code> to <code>.env</code>, set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>, run <code>schema.sql</code> in the Supabase SQL editor, then restart <code>npm run dev</code>. See README.md.</p>
    </div>
  )
}

export default function App() {
  if (!isConfigured) return <SetupNotice />
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="product/:slug" element={<ProductDetails />} />
        <Route path="categories" element={<Categories />} />
        <Route path="offers" element={<Offers />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="payment/:orderNumber" element={<Payment />} />
        <Route path="order-confirmation/:orderNumber" element={<OrderConfirmation />} />
        <Route path="track" element={<TrackForm />} />
        <Route path="track/:orderNumber" element={<OrderTracking />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route path="wishlist" element={<Wishlist />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="faq" element={<FAQ />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="terms" element={<Terms />} />
        <Route element={<RequireAuth />}>
          <Route path="account" element={<MyAccount />} />
          <Route path="account/orders" element={<MyOrders />} />
          <Route path="account/orders/:orderNumber" element={<OrderTracking />} />
          <Route path="account/notifications" element={<Notifications />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route element={<RequireStaff />}>
        <Route path="admin" element={<Suspense fallback={<PageLoader />}><AdminLayout /></Suspense>}>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="inventory" element={<AdminInventory />} />
          <Route path="promotions" element={<AdminPromotions />} />
          <Route path="delivery" element={<AdminDelivery />} />
          <Route path="feedback" element={<AdminEngagement />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
