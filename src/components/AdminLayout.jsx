import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Car, LayoutDashboard, Mail, LogOut, ChevronRight, UserPlus, Eye, ArrowRightLeft, Search, Bell } from 'lucide-react';
import { getComplaints } from '../utils/storage';

const SidebarItem = ({ icon: Icon, label, path, active, onClick }) => {
    return (
        <button
            onClick={onClick}
            className={`nav-item ${active ? 'active' : ''}`}
            style={{ margin: '0 0.5rem' }} 
        >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
                <Icon size={20} />
                <span>{label}</span>
            </div>
            {active && <ChevronRight size={16} style={{ opacity: 0.6 }} />}
        </button>
    );
};

const AdminLayout = ({ children }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const path = location.pathname;
    const [unreadCount, setUnreadCount] = useState(0);

    const isActive = (route) => {
        if (route === '/') return path === '/';
        return path.startsWith(route);
    };

    const fetchUnreadCount = async () => {
        try {
            const complaints = await getComplaints();
            const unread = complaints.filter(c => !c.read && c.recipientRole === 'admin').length;
            setUnreadCount(unread);
        } catch (err) {
            console.error('Failed to fetch unread count:', err);
        }
    };

    useEffect(() => {
        fetchUnreadCount();
        const interval = setInterval(fetchUnreadCount, 30000);
        window.addEventListener('messageRead', fetchUnreadCount);
        return () => {
            clearInterval(interval);
            window.removeEventListener('messageRead', fetchUnreadCount);
        };
    }, []);

    const getPageTitle = () => {
        const path = location.pathname;
        if (path === '/') return 'System Overview';
        if (path.startsWith('/register')) return 'Entity Registration';
        if (path.startsWith('/view/customers')) return 'Customer Directory';
        if (path.startsWith('/view/service-centers')) return 'Service Station Registry';
        if (path.startsWith('/view')) return 'Information Retrieval';
        if (path.startsWith('/transfer')) return 'Asset Ownership Transfer';
        if (path.startsWith('/inbox')) return 'Administrative Communications';
        if (path.startsWith('/history')) return 'Service Ledger History';
        return 'Control Panel';
    };

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/welcome');
        } catch (error) {
            console.error('Logout failed', error);
        }
    };

    return (
        <div className="layout theme-admin" style={{ minHeight: '100vh' }}>
            <nav className="sidebar-nav">
                <div className="sidebar-content">
                    {/* Brand Area */}
                    <div className="sidebar-logo">
                        <div style={{
                            padding: '0.5rem',
                            borderRadius: '12px',
                            background: 'linear-gradient(135deg, #0EA5E9 0%, #3B82F6 100%)',
                            boxShadow: '0 8px 16px rgba(14, 165, 233, 0.2)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            <Car size={24} color="#FFFFFF" />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontSize: '1.25rem', fontWeight: 900, lineHeight: 1 }}>CVMS</span>
                            <span style={{ fontSize: '0.7rem', color: '#94A3B8', fontWeight: 600, letterSpacing: '0.05em', marginTop: '2px' }}>ADMIN PANEL</span>
                        </div>
                    </div>

                    {/* Navigation */}
                    <div className="sidebar-nav-items">
                        <div style={{ padding: '0 1.25rem', marginBottom: '0.5rem', fontSize: '0.7rem', fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                            Platform
                        </div>
                        <SidebarItem
                            icon={LayoutDashboard}
                            label="Dashboard"
                            path="/"
                            active={isActive('/')}
                            onClick={() => navigate('/')}
                        />
                        <SidebarItem
                            icon={UserPlus}
                            label="Register New"
                            path="/register"
                            active={isActive('/register')}
                            onClick={() => navigate('/register')}
                        />
                        <SidebarItem
                            icon={Eye}
                            label="View Records"
                            path="/view"
                            active={isActive('/view')}
                            onClick={() => navigate('/view')}
                        />
                        <SidebarItem
                            icon={ArrowRightLeft}
                            label="Transfer Ownership"
                            path="/transfer"
                            active={isActive('/transfer')}
                            onClick={() => navigate('/transfer')}
                        />
                        <SidebarItem
                            icon={Mail}
                            label="Inbox Messages"
                            path="/inbox"
                            active={isActive('/inbox')}
                            onClick={() => navigate('/inbox')}
                        />
                    </div>

                    {/* User Profile Footer */}
                    <div className="sidebar-user-info">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
                            <div style={{
                                width: '42px',
                                height: '42px',
                                borderRadius: '12px',
                                background: 'linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 100%)',
                                color: '#0369A1',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontWeight: 800, fontSize: '1.1rem',
                                border: '1px solid rgba(14, 165, 233, 0.1)'
                            }}>
                                {user?.username?.[0]?.toUpperCase() || 'A'}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {user?.username || 'Administrator'}
                                </div>
                                <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 500 }}>System Control</div>
                            </div>
                        </div>
                        <button
                            onClick={handleLogout}
                            title="Sign Out"
                            className="btn btn-outline"
                            style={{
                                padding: '0.6rem',
                                borderRadius: '10px',
                                border: '1px solid #F1F5F9',
                                color: '#EF4444',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                transition: 'all 0.2s',
                                width: '100%',
                                gap: '0.5rem',
                                fontSize: '0.85rem',
                                fontWeight: 700
                            }}
                        >
                            <LogOut size={16} /> Logout
                        </button>
                    </div>
                </div>
            </nav>

            {/* Content Area */}
            <main className="main-content-wrapper">
                <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
                    {/* New Header Section */}
                    <header className="admin-header">
                        <div>
                            <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.25rem' }}>
                                Platform / <span style={{ color: 'var(--primary-color)' }}>{getPageTitle()}</span>
                            </div>
                            <h1 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>{getPageTitle()}</h1>
                        </div>

                        <div className="header-actions">
                            <div className="header-search">
                                <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                <input type="text" placeholder="Search resources, users, or records..." />
                            </div>

                            <button className="header-icon-btn" onClick={() => navigate('/inbox')} title="Notifications">
                                <Bell size={20} />
                                {unreadCount > 0 && <span className="header-badge">{unreadCount}</span>}
                            </button>
                        </div>
                    </header>

                    {children}
                </div>
            </main>
        </div>
    );
};

export default AdminLayout;
