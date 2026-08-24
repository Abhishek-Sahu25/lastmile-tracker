import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import AgentApply from './pages/AgentApply';

import CustomerDashboard from './pages/customer/Dashboard';
import PlaceOrder from './pages/customer/PlaceOrder';
import TrackOrder from './pages/customer/TrackOrder';

import AgentDashboard from './pages/agent/Dashboard';

import AdminDashboard from './pages/admin/Dashboard';
import AdminZones from './pages/admin/Zones';
import AdminRateCards from './pages/admin/RateCards';
import AdminAgents from './pages/admin/Agents';

// Shows the public landing page for logged-out visitors; sends a
// logged-in user straight to their role's dashboard instead.
const HomeRoute = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Landing />;
  if (user.role === 'customer') return <Navigate to="/customer/dashboard" replace />;
  if (user.role === 'delivery_agent') return <Navigate to="/agent/dashboard" replace />;
  if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  return null;
};

function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <div style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<HomeRoute />} />
          <Route path="/login" element={<div className="page-content"><Login /></div>} />
          <Route path="/register" element={<div className="page-content"><Register /></div>} />
          <Route path="/apply-agent" element={<AgentApply />} />

          {/* Customer routes */}
          <Route
            path="/customer/dashboard"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <div className="page-content"><CustomerDashboard /></div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/place-order"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <div className="page-content"><PlaceOrder /></div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/orders/:id"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <div className="page-content"><TrackOrder /></div>
              </ProtectedRoute>
            }
          />

          {/* Agent routes */}
          <Route
            path="/agent/dashboard"
            element={
              <ProtectedRoute allowedRoles={['delivery_agent']}>
                <div className="page-content"><AgentDashboard /></div>
              </ProtectedRoute>
            }
          />

          {/* Admin routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <div className="page-content"><AdminDashboard /></div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/zones"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <div className="page-content"><AdminZones /></div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/ratecards"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <div className="page-content"><AdminRateCards /></div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/agents"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <div className="page-content"><AdminAgents /></div>
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<div className="page-content">Page not found</div>} />
        </Routes>
      </div>
      <Footer />
    </div>
  );
}

export default App;