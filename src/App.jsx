
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import RegisterOption from './pages/RegisterOption';
import ViewOption from './pages/ViewOption';
// Placeholders for now, will create next
import CustomerForm from './pages/forms/CustomerForm';
import ServiceCenterForm from './pages/forms/ServiceCenterForm';
import CustomerList from './pages/views/CustomerList';
import ServiceCenterList from './pages/views/ServiceCenterList';
import JobForm from './pages/forms/JobForm';
import VehicleHistory from './pages/views/VehicleHistory';
import CustomerLogin from './pages/customer/CustomerLogin';
import CustomerDashboard from './pages/customer/CustomerDashboard';
import ServiceCenterLogin from './pages/servicecenter/ServiceCenterLogin';
import ServiceCenterDashboard from './pages/servicecenter/ServiceCenterDashboard';
import OwnershipTransfer from './pages/admin/OwnershipTransfer';
import { Car, MessageCircle, X, Send, LogOut, LayoutDashboard, Calendar, PlusSquare, ClipboardList, History } from 'lucide-react';
import AdminInboxPage from './pages/AdminInboxPage';
import { sendComplaint } from './utils/storage';

// Protected Route Component with Role Check
const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, loading } = useAuth();

  if (loading) return <div className="loading">Loading...</div>;

  if (!user) {
    return <Navigate to="/welcome" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    // If user is logged in but doesn't have the right role, 
    // redirect them to their respective home dashboard instead of showing denied
    if (user.role === 'customer') return <Navigate to="/customer/dashboard" replace />;
    if (user.role === 'service-center') return <Navigate to="/service-center/dashboard" replace />;
    return <Navigate to="/" replace />;
  }

  return children;
};

// Layout Component
const MainLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const [showComplaint, setShowComplaint] = React.useState(false);
  const [complaintSubject, setComplaintSubject] = React.useState('');
  const [complaintMessage, setComplaintMessage] = React.useState('');
  const [sending, setSending] = React.useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  // Ensure window scrolls back to top when a navigation tab changes
  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname, location.search]);

  const handleSendComplaint = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await sendComplaint({
        senderId: user.id || user._id,
        senderRole: user.role,
        senderName: user.username,
        subject: complaintSubject,
        message: complaintMessage
      });
      alert('Complaint sent successfully!');
      setShowComplaint(false);
      setComplaintSubject('');
      setComplaintMessage('');
    } catch (err) {
      alert('Failed to send complaint: ' + err.message);
    } finally {
      setSending(false);
    }
  };

  // Mouse tracking functionality for Admin/Guest
  React.useEffect(() => {
    const handleMouseMove = (e) => {
      const layout = document.querySelector('.layout');
      if (layout) {
        const x = e.clientX;
        const y = e.clientY;
        layout.style.setProperty('--mouse-x', `${x}px`);
        layout.style.setProperty('--mouse-y', `${y}px`);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const getThemeClass = () => {
    if (!user) return 'theme-guest';
    switch (user.role) {
      case 'customer': return 'theme-customer';
      case 'service-center': return 'theme-service-center';
      case 'admin': return 'theme-admin';
      default: return 'theme-admin';
    }
  };

  const isTabActive = (path) => location.pathname === path;

  const NavButton = ({ icon: Icon, label, path, active }) => (
    <button 
      onClick={() => navigate(path)}
      className={`nav-item ${active ? 'active' : ''}`}
    >
      <Icon size={20} />
      {label}
    </button>
  );

  const hasTabParam = location.search.includes('tab=');

  return (
    <div className={`layout ${getThemeClass()}`}>
      {user && user.role !== 'admin' && (
        <nav className="sidebar-nav">
          <div className="sidebar-content">
            <div className="sidebar-logo">
              <Car size={32} /> CVMS
            </div>
            
            <div className="sidebar-nav-items" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <div style={{ padding: '0 0.5rem 0.5rem 1rem', fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Main Menu</div>
              
              <NavButton 
                icon={LayoutDashboard} 
                label="Dashboard" 
                path={user.role === 'customer' ? '/customer/dashboard' : '/service-center/dashboard'} 
                active={location.pathname.includes('dashboard') && !location.search.includes('tab=')}
              />

              <NavButton 
                icon={Calendar} 
                label={user.role === 'customer' ? 'Book Service' : 'Manage Bookings'} 
                path={user.role === 'customer' ? '/customer/dashboard?tab=booking' : '/service-center/dashboard?tab=bookings'} 
                active={location.search.includes('tab=booking') && !location.search.includes('tab=bookings')}
              />

              {user.role === 'customer' && (
                <NavButton 
                  icon={ClipboardList} 
                  label="My Bookings" 
                  path="/customer/dashboard?tab=bookings" 
                  active={location.search.includes('tab=bookings')}
                />
              )}

              <NavButton 
                icon={History} 
                label="Service History" 
                path={user.role === 'customer' ? '/customer/dashboard?tab=history' : '/service-center/dashboard?tab=history'} 
                active={location.search.includes('tab=history')}
              />

              {user.role === 'service-center' && (
                <NavButton 
                  icon={PlusSquare} 
                  label="Record New Job" 
                  path="/register/job" 
                  active={isTabActive('/register/job')}
                />
              )}
            </div>

            <div className="sidebar-user-info">
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Logged in as:</span>
              <strong style={{ fontSize: '1rem' }}>{user.username}</strong>
              <div style={{ fontSize: '0.75rem', opacity: 0.7, marginBottom: '0.5rem' }}>{user.role}</div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <button 
                  onClick={() => setShowComplaint(true)} 
                  className="btn btn-primary" 
                  style={{ width: '100%', padding: '0.6rem', fontSize: '0.85rem', backgroundColor: '#ef4444' }}
                >
                  <MessageCircle size={16} /> Complain
                </button>
                <button 
                  onClick={logout} 
                  className="btn btn-outline" 
                  style={{ width: '100%', padding: '0.6rem', fontSize: '0.85rem' }}
                >
                  <LogOut size={16} /> Logout
                </button>
              </div>
            </div>
          </div>
        </nav>
      )}

      <main className={user && user.role !== 'admin' ? 'main-content-wrapper' : ''}>
        <div className={user?.role === 'admin' ? '' : 'animate-fade-in'}>
          {children}
        </div>
      </main>

      {/* Global Complaint Modal */}
      {showComplaint && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1100 }}>
          <div className="card animate-fade-in" style={{ width: '90%', maxWidth: '500px', backgroundColor: 'white', padding: '1.5rem', position: 'relative' }}>
            <button onClick={() => setShowComplaint(false)} style={{ position: 'absolute', right: '1rem', top: '1rem', background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}><X size={24} /></button>
            <h3 style={{ marginBottom: '1.5rem', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><MessageCircle size={24} color="#0284c7" /> Contact Admin</h3>
            <form onSubmit={handleSendComplaint}>
              <div className="form-group">
                <label className="form-label" style={{ color: '#334155' }}>Subject</label>
                <input type="text" className="form-input" placeholder="Complaint Subject" value={complaintSubject} onChange={e => setComplaintSubject(e.target.value)} required style={{ color: '#1e293b', backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }} />
              </div>
              <div className="form-group">
                <label className="form-label" style={{ color: '#334155' }}>Message</label>
                <textarea className="form-input" placeholder="Describe your issue..." value={complaintMessage} onChange={e => setComplaintMessage(e.target.value)} required style={{ minHeight: '120px', color: '#1e293b', backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="button" onClick={() => setShowComplaint(false)} className="btn btn-outline">Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={sending} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {sending ? 'Sending...' : <><Send size={16} /> Send Message</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <MainLayout>
          <Routes>
            {/* Public Routes */}
            <Route path="/welcome" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/customer/login" element={<CustomerLogin />} />
            <Route path="/service-center/login" element={<ServiceCenterLogin />} />

            {/* Admin Only Routes */}
            <Route path="/" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Dashboard />
              </ProtectedRoute>
            } />

            <Route path="/inbox" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminInboxPage />
              </ProtectedRoute>
            } />

            <Route path="/register" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <RegisterOption />
              </ProtectedRoute>
            } />

            <Route path="/register/customer" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <CustomerForm />
              </ProtectedRoute>
            } />

            <Route path="/register/service-center" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <ServiceCenterForm />
              </ProtectedRoute>
            } />

            <Route path="/view" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <ViewOption />
              </ProtectedRoute>
            } />

            <Route path="/view/customers" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <CustomerList />
              </ProtectedRoute>
            } />

            <Route path="/view/service-centers" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <ServiceCenterList />
              </ProtectedRoute>
            } />

            <Route path="/transfer" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <OwnershipTransfer />
              </ProtectedRoute>
            } />

            {/* Service Center & Admin Routes */}
            <Route path="/register/job" element={
              <ProtectedRoute allowedRoles={['admin', 'service-center']}>
                <JobForm />
              </ProtectedRoute>
            } />

            {/* All Authenticated Roles (with internal logic protection in the component) */}
            <Route path="/history/:id" element={
              <ProtectedRoute allowedRoles={['admin', 'customer']}>
                <VehicleHistory />
              </ProtectedRoute>
            } />

            {/* Role Specific Dashboards */}
            <Route path="/customer/dashboard" element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerDashboard />
              </ProtectedRoute>
            } />

            <Route path="/service-center/dashboard" element={
              <ProtectedRoute allowedRoles={['service-center']}>
                <ServiceCenterDashboard />
              </ProtectedRoute>
            } />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/welcome" replace />} />
          </Routes>
        </MainLayout>
      </Router>
    </AuthProvider>
  );
}

export default App;
