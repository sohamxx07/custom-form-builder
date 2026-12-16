import React, { Component, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AdminScopeProvider } from './context/AdminScopeContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import ScrollManager from './components/ScrollManager';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import PublicForm from './pages/PublicForm';
import PricingPage from './pages/PricingPage';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import NotFound from './pages/NotFound';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { GoogleReCaptchaProvider } from 'react-google-recaptcha-v3';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const MyForms = lazy(() => import('./pages/MyForms'));
const FormEditor = lazy(() => import('./pages/FormEditor'));
const FormBuilder = lazy(() => import('./pages/FormBuilder'));
const FormPreview = lazy(() => import('./pages/FormPreview'));
const Responses = lazy(() => import('./pages/Responses'));
const ResponsesOverview = lazy(() => import('./pages/ResponsesOverview'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminForms = lazy(() => import('./pages/admin/AdminForms'));
const AdminResponses = lazy(() => import('./pages/admin/AdminResponses'));
const AdminSubscriptions = lazy(() => import('./pages/admin/AdminSubscriptions'));
const AdminPayments = lazy(() => import('./pages/admin/AdminPayments'));
const AdminRevenue = lazy(() => import('./pages/admin/AdminRevenue'));
const AdminWebhooks = lazy(() => import('./pages/admin/AdminWebhooks'));

class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center space-y-3">
          <p className="font-display text-base font-semibold text-[#0F172A]">
            Unable to load this view
          </p>
          <p className="text-xs text-[#64748B] max-w-sm">
            A network interruption or updated release prevented this page from loading.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-[#4F46E5] text-white text-xs font-semibold hover:bg-[#4338CA] transition-colors cursor-pointer"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const RouteFallback = () => (
  <div className="min-h-[60vh] flex items-center justify-center p-6" role="status" aria-live="polite">
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="h-7 w-7 rounded-full border-2 border-[#E2E8F0] border-t-[#4F46E5] animate-spin motion-reduce:animate-none" />
      <p className="text-xs font-medium text-[#64748B]">Loading CloudForms...</p>
    </div>
  </div>
);

const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '114026142642-ne0la9oonohi6839j5pumrrknkcrvhij.apps.googleusercontent.com';

const RECAPTCHA_SITE_KEY =
  import.meta.env.VITE_RECAPTCHA_SITE_KEY ||
  '6LeAijkuAAAAAP-QctdrPJdsmgTXfFwGPbPIVlh_';

function App() {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <GoogleReCaptchaProvider
        reCaptchaKey={RECAPTCHA_SITE_KEY}
        scriptProps={{
          async: true,
          defer: true,
          appendTo: 'head',
        }}
      >
        <Router>
          <ScrollManager />
          <AuthProvider>
            <AdminScopeProvider>
              <ToastProvider>
                <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
              <Navbar />
              <main className="flex-1 flex flex-col min-h-0">
                <RouteErrorBoundary>
                  <Suspense fallback={<RouteFallback />}>
                    <Routes>
              {/* Public Marketing Landing, Pricing & Legal Pages */}
              <Route path="/" element={<Landing />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/terms" element={<TermsOfService />} />

              {/* Public Authentication Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Public Form Route - Unauthenticated for Respondents */}
              <Route path="/public/forms/:slug" element={<PublicForm />} />

              {/* Protected Creator Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/pricing"
                element={
                  <ProtectedRoute>
                    <PricingPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/forms"
                element={
                  <ProtectedRoute>
                    <MyForms />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/forms/new"
                element={
                  <ProtectedRoute>
                    <FormEditor />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/forms/:id/edit"
                element={
                  <ProtectedRoute>
                    <FormEditor />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/forms/:formId/builder"
                element={
                  <ProtectedRoute>
                    <FormBuilder />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/forms/:formId/preview"
                element={
                  <ProtectedRoute>
                    <FormPreview />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/responses"
                element={
                  <ProtectedRoute>
                    <ResponsesOverview />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/forms/:formId/responses"
                element={
                  <ProtectedRoute>
                    <Responses />
                  </ProtectedRoute>
                }
              />

              {/* Protected Super Admin Routes */}
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <AdminRoute>
                    <AdminUsers />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/forms"
                element={
                  <AdminRoute>
                    <AdminForms />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/responses"
                element={
                  <AdminRoute>
                    <AdminResponses />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/subscriptions"
                element={
                  <AdminRoute>
                    <AdminSubscriptions />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/payments"
                element={
                  <AdminRoute>
                    <AdminPayments />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/revenue"
                element={
                  <AdminRoute>
                    <AdminRevenue />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/webhooks"
                element={
                  <AdminRoute>
                    <AdminWebhooks />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/*"
                element={
                  <AdminRoute>
                    <Navigate to="/admin" replace />
                  </AdminRoute>
                }
              />

              {/* Catch-all 404 route */}
              <Route path="*" element={<NotFound />} />
                    </Routes>
                  </Suspense>
                </RouteErrorBoundary>
              </main>
            </div>
              </ToastProvider>
            </AdminScopeProvider>
          </AuthProvider>
        </Router>
  </GoogleReCaptchaProvider>
</GoogleOAuthProvider>
  );
}

export default App;
