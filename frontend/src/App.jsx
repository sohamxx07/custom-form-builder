import React from 'react';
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
import Dashboard from './pages/Dashboard';
import MyForms from './pages/MyForms';
import FormEditor from './pages/FormEditor';
import FormBuilder from './pages/FormBuilder';
import FormPreview from './pages/FormPreview';
import PublicForm from './pages/PublicForm';
import Responses from './pages/Responses';
import ResponsesOverview from './pages/ResponsesOverview';
import PricingPage from './pages/PricingPage';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import NotFound from './pages/NotFound';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminForms from './pages/admin/AdminForms';
import AdminResponses from './pages/admin/AdminResponses';
import AdminSubscriptions from './pages/admin/AdminSubscriptions';
import AdminPayments from './pages/admin/AdminPayments';
import AdminRevenue from './pages/admin/AdminRevenue';
import AdminWebhooks from './pages/admin/AdminWebhooks';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { GoogleReCaptchaProvider } from 'react-google-recaptcha-v3';

const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '772530598573-ijkns1v0lheg4a9s4rhidovsthtrqtrr.apps.googleusercontent.com';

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
                <div className="min-h-screen bg-[#0B1220] text-[#F4F7FB] flex flex-col">
              <Navbar />
              <main className="flex-1 flex flex-col min-h-0">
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
