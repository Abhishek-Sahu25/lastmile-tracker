import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/common/Navbar';
import ProtectedRoute from './components/common/ProtectedRoute';

import Login from './pages/Login';
import Register from './pages/Register';

import CustomerDashboard from './pages/customer/Dashboard';
import PlaceOrder from './pages/customer/PlaceOrder';
import TrackOrder from './pages/customer/TrackOrder';

import AgentDashboard from './pages/agent/Dashboard';

import AdminDashboard from './pages/admin/Dashboard';
import AdminZones from './pages/admin/Zones';
import AdminRateCards from './pages/admin/RateCards';
import AdminAgents from './pages/admin/Agents';

// Sends a logged-in user to their role's home page; sends a logged-out
// user to login. Used for the "/" route.
const HomeRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'customer') return <Navigate to="/customer/dashboard" replace />;
  if (user.role === 'delivery_agent') return <Navigate to="/agent/dashboard" replace />;
  if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  return null;
};

function App() {
  return (
    <>
      <Navbar />
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '24px 16px' }}>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Customer routes */}
          <Route
            path="/customer/dashboard"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/place-order"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <PlaceOrder />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/orders/:id"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <TrackOrder />
              </ProtectedRoute>
            }
          />

          {/* Agent routes */}
          <Route
            path="/agent/dashboard"
            element={
              <ProtectedRoute allowedRoles={['delivery_agent']}>
                <AgentDashboard />
              </ProtectedRoute>
            }
          />

          {/* Admin routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/zones"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminZones />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/ratecards"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminRateCards />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/agents"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminAgents />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<div>Page not found</div>} />
        </Routes>
      </div>
    </>
  );
}

export default App;