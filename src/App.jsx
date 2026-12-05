import { Routes, Route, Navigate } from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";

// Public Website
import PublicLayout from "./components/public/PublicLayout";
import Home from "./pages/public/Home";
import Services from "./pages/public/Services";
import SearchResults from "./pages/public/SearchResults";
import ProviderProfilePublic from "./pages/public/ProviderProfile";

// Authentication
import Login from "./pages/authentication/Login";
import SignUp from "./pages/authentication/SignUp";
import VerifyEmail from "./pages/authentication/VerifyEmail";
import ForgotPassword from "./pages/authentication/ForgotPassword";

// Customer Module
import CustomerLayout from "./components/customer/CustomerLayout";
import CustomerDashboard from "./pages/customer/CustomerDashboard";
import MyBookings from "./pages/customer/MyBookings";
import Profile from "./pages/customer/Profile";
import Notifications from "./pages/customer/Notifications";
import MyReviews from "./pages/customer/MyReviews";

// Provider Module (Ready for teammate)
import ProviderLayout from "./components/provider/ProviderLayout";
import ProviderDashboard from "./pages/provider/ProviderDashboard";
import JobRequests from "./pages/provider/JobRequests";
import MyServices from "./pages/provider/MyServices";
import ProviderProfile from "./pages/provider/ProviderProfile";

// Admin Module (Ready for teammate)
import AdminLayout from "./components/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageProviders from "./pages/admin/ManageProviders";
import ManageUsers from "./pages/admin/ManageUsers";
import AllBookings from "./pages/admin/AllBookings";

function ProtectedRoute({ children, allowedRole }) {
  const { user, loading } = useAuth();


  if (loading) {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        Loading...
      </div>
    );
  }

 
  if (!user) {
    return <Navigate to="/login" replace />;
  }


  if (!user.emailVerified && user.role !== "admin") {
    return <Navigate to="/verify-email" replace />;
  }

 
  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<Services />} />
          <Route path="/search" element={<SearchResults />} />
          <Route path="/provider/:id" element={<ProviderProfilePublic />} />
        </Route>

        {/* Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        {/* تعيين كلمة المرور بيتم من صفحة Firebase عن طريق الرابط في الإيميل */}
        <Route path="/reset-password" element={<Navigate to="/login" replace />} />

        {/* Protected Customer Routes */}
        <Route
          path="/customer"
          element={
            <ProtectedRoute allowedRole="customer">
              <CustomerLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<CustomerDashboard />} />
          <Route path="bookings" element={<MyBookings />} />
          <Route path="profile" element={<Profile />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="reviews" element={<MyReviews />} />
        </Route>

        {/* Protected Provider Routes */}
        <Route
          path="/provider"
          element={
            <ProtectedRoute allowedRole="provider">
              <ProviderLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<ProviderDashboard />} />
          <Route path="requests" element={<JobRequests />} />
          <Route path="services" element={<MyServices />} />
          <Route path="profile" element={<ProviderProfile />} />
        </Route>

        {/* Protected Admin Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="providers" element={<ManageProviders />} />
          <Route path="users" element={<ManageUsers />} />
          <Route path="bookings" element={<AllBookings />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}