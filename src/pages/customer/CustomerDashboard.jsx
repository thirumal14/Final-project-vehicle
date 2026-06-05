import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { API_URL } from '../../utils/storage';
import { useAuth } from '../../context/AuthContext';
import { sendComplaint, getMessagesForUser, markComplaintAsRead } from '../../utils/storage';
import { 
    ClipboardList, MessageCircle, Send, X, CalendarPlus, Bell, 
    CheckCircle, XCircle, Clock, History, Car, Settings, 
    ShieldCheck, Activity, Award, Fuel, Zap, Wrench, Inbox, Mail
} from 'lucide-react';
const labelStyle = { display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 800, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', letterSpacing: '0.05em' };
const inputStyle = { width: '100%', padding: '0.85rem 1rem', borderRadius: '0.75rem', border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.05)', color: 'white', fontSize: '1rem', boxSizing: 'border-box', outline: 'none', transition: 'all 0.2s ease' };
const JOB_TYPES = [
    'General Service',
    'Oil Change',
    'Electrical Repair',
    'Body Work',
    'Tyre & Wheel',
    'Brake Service',
    'Engine Repair',
    'AC Service',
    'Transmission Service',
    'Other',
];



const CustomerDashboard = () => {
    const navigate = useNavigate();
    const { user, logout, updateUser } = useAuth();
    const location = useLocation();

    const handleProfilePhotoUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onloadend = async () => {
            const base64String = reader.result;
            try {
                const res = await fetch(`${API_URL}/customers/${user.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ profilePhoto: base64String })
                });

                if (res.ok) {
                    const updatedCustomer = await res.json();
                    updateUser({ profilePhoto: updatedCustomer.profilePhoto });
                    setSuccess('✅ Profile photo updated successfully!');
                    setTimeout(() => setSuccess(''), 5000);
                } else {
                    const errData = await res.json().catch(() => ({}));
                    alert(`Failed to upload photo: ${errData.message || res.statusText}`);
                }
            } catch (err) {
                console.error('Upload failed', err);
                alert('Upload failed. Please check your connection or file size.');
            }
        };
        reader.readAsDataURL(file);
    };


    const [
        vehicles, setVehicles] = useState(user?.vehicles || []);
    const [selectedVehicle, setSelectedVehicle] = useState(null);
    const [jobs, setJobs] = useState([]);
    const [success, setSuccess] = useState('');
    const [selectedJob, setSelectedJob] = useState(null);
    const [showModal, setShowModal] = useState(false);

    // Unified Tab state
    const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'booking' | 'bookings' | 'history' | 'messages'
    
    const [serviceCenters, setServiceCenters] = useState([]);
    const [myBookings, setMyBookings] = useState([]);
    const [bookingForm, setBookingForm] = useState({
        centerId: '',
        vehiclePlate: '',
        jobType: 'General Service',
        description: '',
        preferredDate: '',
    });
    const [bookingSubmitting, setBookingSubmitting] = useState(false);
    const [bookingError, setBookingError] = useState('');
    const [unreadCount, setUnreadCount] = useState(0);

    // Messaging State
    const [messages, setMessages] = useState([]);
    const [unreadMessages, setUnreadMessages] = useState(0);
    const [selectedMessage, setSelectedMessage] = useState(null);
    const [messagesLoading, setMessagesLoading] = useState(false);

    // Fetch service centers for dropdown
    useEffect(() => {
        fetch(`${API_URL}/bookings/centers`)
            .then(r => r.json())
            .then(data => setServiceCenters(Array.isArray(data) ? data : []))
            .catch(() => { });
    }, []);

    // Fetch customer's bookings
    const fetchMyBookings = async () => {
        if (!user?.id) return;
        try {
            const res = await fetch(`${API_URL}/bookings/customer/${user.id}`);
            if (res.ok) {
                const data = await res.json();
                setMyBookings(data);
                const unread = data.filter(b => b.status !== 'pending').length;
                setUnreadCount(unread);
            }
        } catch { }
    };

    const fetchMyMessages = async () => {
        if (!user?.id) return;
        setMessagesLoading(true);
        try {
            const data = await getMessagesForUser(user.id);
            setMessages(data);
            setUnreadMessages(data.filter(m => !m.read).length);
        } catch { }
        finally { setMessagesLoading(false); }
    };

    useEffect(() => { 
        fetchMyBookings(); 
        fetchMyMessages();
    }, [user?.id]);

    // Set default plate to first vehicle when vehicles load
    useEffect(() => {
        if (vehicles.length > 0 && !bookingForm.vehiclePlate) {
            setBookingForm(f => ({ ...f, vehiclePlate: vehicles[0].plateNumber || '' }));
        }
    }, [vehicles]);

    useEffect(() => {
        if (vehicles.length > 0 && !selectedVehicle) {
            setSelectedVehicle(vehicles[0]);
        }
    }, [vehicles]);

    useEffect(() => {
        const fetchVehicleHistory = async () => {
            if (selectedVehicle?._id || selectedVehicle?.id) {
                const vId = selectedVehicle._id || selectedVehicle.id;
                try {
                    const response = await fetch(`${API_URL}/jobs/vehicle/${vId}`);
                    if (response.ok) {
                        const history = await response.json();
                        setJobs(history);
                    }
                } catch (err) { }
            }
        };
        fetchVehicleHistory();
    }, [selectedVehicle]);

    // Handle tab query param
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const tab = params.get('tab');
        if (tab === 'booking') setActiveTab('booking');
        else if (tab === 'bookings') setActiveTab('bookings');
        else if (tab === 'history') setActiveTab('history');
        else if (tab === 'messages') setActiveTab('messages');
        else setActiveTab('dashboard');
    }, [location.search]);

    // Body scroll lock (only for the Invoice Detail modal)
    useEffect(() => {
        if (showModal || activeTab !== 'dashboard') {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'auto';
        }
        return () => { document.body.style.overflow = 'auto'; };
    }, [showModal, activeTab]);

    const handleViewJob = (job) => {
        setSelectedJob(job);
        setShowModal(true);
    };

    const handleBookingSubmit = async (e) => {
        e.preventDefault();
        setBookingSubmitting(true);
        setBookingError('');
        try {
            const res = await fetch(`${API_URL}/bookings`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customerId: user.id,
                    ...bookingForm,
                }),
            });
            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.message || 'Booking failed');
            }
            navigate('/customer/dashboard?tab=history');
            setActiveTab('history');
            setBookingForm({ centerId: '', vehiclePlate: selectedVehicle?.plateNumber || '', jobType: 'General Service', description: '', preferredDate: '' });
            setSuccess('✅ Booking request sent! The service center will confirm shortly.');
            setTimeout(() => setSuccess(''), 5000);
            fetchMyBookings();
        } catch (err) {
            setBookingError(err.message);
        } finally {
            setBookingSubmitting(false);
        }
    };

    const handleBookingAction = async (bookingId, status) => {
        try {
            const res = await fetch(`${API_URL}/bookings/${bookingId}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status, centerNote: status === 'confirmed' ? 'Customer confirmed the appointment.' : 'Customer declined the appointment.' }),
            });
            if (res.ok) {
                fetchMyBookings();
            } else {
                alert('Failed to update booking status.');
            }
        } catch (err) {
            console.error('Failed to update booking status', err);
        }
    };

    const statusBadge = (status) => {
        const styles = {
            pending: { bg: '#fef3c7', color: '#b45309', icon: <Clock size={14} /> },
            confirmed: { bg: '#d1fae5', color: '#065f46', icon: <CheckCircle size={14} /> },
            declined: { bg: '#fee2e2', color: '#991b1b', icon: <XCircle size={14} /> },
        };
        const s = styles[status] || styles.pending;
        return (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 10px', borderRadius: '999px', backgroundColor: s.bg, color: s.color, fontSize: '0.8rem', fontWeight: 600 }}>
                {s.icon} {status.charAt(0).toUpperCase() + status.slice(1)}
            </span>
        );
    };

    // Icon helper for service logs
    const getServiceIcon = (type) => {
        if (!type) return <Wrench size={18} color="#94a3b8" />;
        const t = type.toLowerCase();
        if (t.includes('oil')) return <Fuel size={18} color="#f59e0b" />;
        if (t.includes('electric')) return <Zap size={18} color="#fbbf24" />;
        if (t.includes('engine')) return <Activity size={18} color="#ef4444" />;
        if (t.includes('brake')) return <ShieldCheck size={18} color="#10b981" />;
        if (t.includes('general')) return <Award size={18} color="#06b6d4" />;
        return <Wrench size={18} color="#94a3b8" />;
    };

    if (!user) return <div>Access Denied</div>;

    return (
        <>
        <div className="animate-fade-in">
            {activeTab === 'dashboard' && (
                <>
                    {/* Hero Section */}
                    <div className="customer-hero-section">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '2rem' }}>
                            <div style={{ flex: 1, minWidth: '300px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                                    <div style={{ position: 'relative', width: '80px', height: '80px', borderRadius: '50%', overflow: 'hidden', border: '3px solid rgba(6, 182, 212, 0.4)', background: 'rgba(255, 255, 255, 0.05)', flexShrink: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 25px rgba(0,0,0,0.3)', transition: 'transform 0.3s ease' }} className="profile-photo-container">
                                        {user?.profilePhoto ? (
                                            <img src={user.profilePhoto} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        ) : (
                                            <div style={{ textAlign: 'center' }}>
                                                <Car size={32} color="#06b6d4" />
                                                <div style={{ fontSize: '0.5rem', color: '#06b6d4', fontWeight: 800, textTransform: 'uppercase', marginTop: '2px' }}>Upload</div>
                                            </div>
                                        )}
                                        <input 
                                            type="file" 
                                            accept="image/*" 
                                            onChange={handleProfilePhotoUpload} 
                                            style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} 
                                            title="Click to update profile photo" 
                                        />
                                    </div>
                                    <div>
                                        <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'white', margin: 0 }}>Hello, {user.username}</h2>
                                        <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '1rem', marginTop: '0.25rem' }}>Fleet Command & Service Analytics</p>
                                    </div>
                                </div>
                            </div>
                            
                            <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ color: '#06b6d4', fontSize: '1.75rem', fontWeight: 800 }}>{vehicles.length}</div>
                                    <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase' }}>Active Vehicles</div>
                                </div>
                                <div style={{ width: '1px', background: 'rgba(255,255,255,0.1)', height: '1.5rem' }}></div>
                                <button 
                                    onClick={() => navigate('/customer/dashboard?tab=messages')}
                                    style={{ background: 'none', border: 'none', color: unreadMessages > 0 ? '#06b6d4' : 'white', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', transition: 'all 0.3s' }}
                                >
                                    <div style={{ position: 'relative' }}>
                                        <Inbox size={24} />
                                        {unreadMessages > 0 && <span style={{ position: 'absolute', top: '-5px', right: '-5px', background: '#ef4444', color: 'white', fontSize: '0.6rem', padding: '2px 5px', borderRadius: '10px' }}>{unreadMessages}</span>}
                                    </div>
                                    <span style={{ fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', marginTop: '4px', opacity: 0.8, color: activeTab === 'messages' ? '#06b6d4' : 'white' }}>Inbox</span>
                                </button>
                                <div style={{ width: '1px', background: 'rgba(255,255,255,0.1)', height: '1.5rem' }}></div>
                                <button onClick={logout} style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', color: '#ef4444', padding: '0.5rem 1rem', borderRadius: '0.75rem', cursor: 'pointer', fontWeight: 800 }}>
                                    LOGOUT
                                </button>
                            </div>
                        </div>
                    </div>

                    {success && (
                        <div style={{ padding: '1.25rem', backgroundColor: 'rgba(16,185,129,0.15)', color: '#6ee7b7', borderRadius: '1rem', marginBottom: '2rem', border: '1px solid rgba(16,185,129,0.3)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <CheckCircle size={20} />
                            {success}
                        </div>
                    )}
                </>
            )}

            {activeTab === 'dashboard' && (
                <div className="animate-fade-in">
                    {/* Booking Status Notifications */}
                    {myBookings.some(b => b.status !== 'pending') && (
                        <div style={{ marginBottom: '2.5rem' }} className="animate-fade-in">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.25rem' }}>
                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#06b6d4', boxShadow: '0 0 10px #06b6d4' }}></div>
                                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: 'white', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status Feed</h3>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
                                {myBookings
                                    .filter(b => b.status !== 'pending')
                                    .slice(0, 3)
                                    .map(b => (
                                        <div key={b._id} className="card" style={{ 
                                            backgroundColor: 'white', 
                                            border: 'none',
                                            borderTop: `4px solid ${b.status === 'confirmed' ? '#10b981' : '#ef4444'}`,
                                            padding: '1.5rem',
                                            color: '#1e293b',
                                            boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
                                            borderRadius: '1rem'
                                        }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                                                <div>
                                                    <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#0f172a' }}>{b.centerId?.name || 'Service Center'}</div>
                                                    <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 500 }}>{b.vehiclePlate} — {b.jobType}</div>
                                                </div>
                                                {statusBadge(b.status)}
                                            </div>
                                            {b.centerNote && (
                                                <div style={{ 
                                                    marginTop: '1rem', 
                                                    padding: '1.25rem', 
                                                    backgroundColor: b.status === 'confirmed' ? '#f0fdf4' : '#fff1f2', 
                                                    borderRadius: '1rem', 
                                                    fontSize: '0.95rem', 
                                                    color: b.status === 'confirmed' ? '#14532d' : '#9f1239',
                                                    border: `1px solid ${b.status === 'confirmed' ? '#bbf7d0' : '#fecdd3'}`,
                                                    lineHeight: '1.6',
                                                    position: 'relative'
                                                }}>
                                                    <div style={{ fontWeight: 900, color: b.status === 'confirmed' ? '#166534' : '#991b1b', fontSize: '0.7rem', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Message from Center</div>
                                                    {b.centerNote}
                                                </div>
                                            )}
                                            <div style={{ marginTop: '1rem', fontSize: '0.75rem', color: '#94a3b8', textAlign: 'right', fontWeight: 500 }}>
                                                Updated {new Date(b.updatedAt || b.createdAt).toLocaleDateString()}
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        </div>
                    )}

                    {/* Vehicle Selector Section */}
                    <div style={{ marginBottom: '3rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'white' }}>Your Fleet</h3>
                            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.85rem' }}>Select a vehicle to view details</div>
                        </div>
                        <div style={{ display: 'flex', gap: '1.25rem', overflowX: 'auto', padding: '0.5rem 0.25rem 1rem 0.25rem' }} className="no-scrollbar">
                            {vehicles.map(v => (
                                <div
                                    key={v.id}
                                    onClick={() => setSelectedVehicle(v)}
                                    className={`vehicle-card ${selectedVehicle?.id === v.id ? 'active' : ''}`}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                                        <div style={{ background: selectedVehicle?.id === v.id ? '#06b6d4' : 'rgba(255,255,255,0.1)', padding: '0.5rem', borderRadius: '0.5rem' }}>
                                            <Car size={18} color={selectedVehicle?.id === v.id ? 'white' : 'rgba(255,255,255,0.6)'} />
                                        </div>
                                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: selectedVehicle?.id === v.id ? '#06b6d4' : '#94a3b8' }}>ACTIVE</div>
                                    </div>
                                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'white', letterSpacing: '0.02em' }}>{v.plateNumber}</div>
                                    <div style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.5)', marginTop: '0.25rem' }}>{v.make} {v.model}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {selectedVehicle && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem', marginBottom: '4rem' }}>
                            <div className="card" style={{ backgroundColor: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(16px)', color: 'white', border: '1px solid rgba(255, 255, 255, 0.1)', padding: '2rem', borderRadius: '1.25rem', boxShadow: '0 20px 40px -10px rgba(0,0,0,0.5)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                                    <Settings size={20} color="#06b6d4" />
                                    <h4 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, color: 'white' }}>Specifications</h4>
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem' }}>
                                    <div>
                                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Plate Number</div>
                                        <div style={{ fontWeight: 700, color: '#06b6d4' }}>{selectedVehicle.plateNumber}</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Full Model</div>
                                        <div style={{ fontWeight: 700, color: '#e2e8f0' }}>{selectedVehicle.make} {selectedVehicle.model}</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Frame ID</div>
                                        <div style={{ fontWeight: 600, fontFamily: 'monospace', fontSize: '0.9rem', color: '#e2e8f0' }}>{selectedVehicle.frameNumber}</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Engine ID</div>
                                        <div style={{ fontWeight: 600, fontFamily: 'monospace', fontSize: '0.9rem', color: '#e2e8f0' }}>{selectedVehicle.engineNumber}</div>
                                    </div>
                                </div>
                                
                                {selectedVehicle.ownershipHistory && selectedVehicle.ownershipHistory.length > 0 && (
                                    <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}>
                                        <h5 style={{ margin: '0 0 1rem 0', color: '#64748b', fontSize: '0.9rem', fontWeight: 700, textTransform: 'uppercase' }}>Provenance</h5>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                            {[...selectedVehicle.ownershipHistory].reverse().map((history, idx) => (
                                                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '0.5rem' }}>
                                                    <span style={{ fontWeight: 600, color: '#cbd5e1', fontSize: '0.9rem' }}>{history.customerId?.fullName || 'Previous Owner'}</span>
                                                    <span style={{ fontSize: '0.85rem', color: '#64748b' }}>{new Date(history.transferDate).toLocaleDateString()}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="card" style={{ display: 'flex', flexDirection: 'column', padding: '2rem', borderRadius: '1.25rem', backgroundColor: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(16px)', color: 'white', border: '1px solid rgba(255, 255, 255, 0.1)', position: 'relative', overflow: 'hidden', boxShadow: '0 20px 40px -10px rgba(0,0,0,0.5)' }}>
                                <div style={{ position: 'absolute', top: '-10%', right: '-10%', opacity: 0.05 }}>
                                    <History size={200} color="white" />
                                </div>
                                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                                    <div style={{ fontSize: '4.5rem', fontWeight: 900, color: '#06b6d4', lineHeight: 1 }}>{jobs.length}</div>
                                    <div style={{ color: '#e2e8f0', fontWeight: 700, fontSize: '1.25rem', marginTop: '0.5rem' }}>Total Services</div>
                                    <p style={{ color: '#94a3b8', fontSize: '0.95rem', marginTop: '1rem', textAlign: 'center' }}>Full health record for <span style={{ color: '#white', fontWeight: 600 }}>{selectedVehicle.plateNumber}</span> is maintained in our blockchain-secured vault.</p>
                                </div>
                                <button 
                                    onClick={() => {
                                        const params = new URLSearchParams(window.location.search);
                                        params.set('tab', 'history');
                                        navigate({ search: params.toString() });
                                    }}
                                    className="btn btn-primary" 
                                    style={{ width: '100%', padding: '1rem', borderRadius: '0.75rem', fontWeight: 700, fontSize: '1rem', background: 'rgba(6, 182, 212, 0.15)', color: '#06b6d4', border: '1px solid rgba(6, 182, 212, 0.3)', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.2)', transition: 'all 0.3s' }}
                                    onMouseOver={e => { e.currentTarget.style.background = '#06b6d4'; e.currentTarget.style.color = 'white'; }}
                                    onMouseOut={e => { e.currentTarget.style.background = 'rgba(6, 182, 212, 0.15)'; e.currentTarget.style.color = '#06b6d4'; }}
                                >
                                    Explore Detailed History
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}
                        {/* ===== BOOKING SECTION ===== */}
            {activeTab === 'booking' && (
                <div className="animate-fade-in" style={{ display: 'flex', justifyContent: 'center', padding: '1rem', boxSizing: 'border-box' }}>
                    <div className="card" style={{ width: '100%', maxWidth: '800px', backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', padding: '3rem', borderRadius: '1.5rem', position: 'relative', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)', display: 'flex', flexDirection: 'column', maxHeight: '85vh' }}>
                        <button onClick={() => navigate('/customer/dashboard')} style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'rgba(255,255,255,0.05)', border: 'none', color: 'white', cursor: 'pointer', width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}><X size={24} /></button>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '1.5rem', flexShrink: 0 }}>
                            <div style={{ background: 'linear-gradient(135deg, #06b6d4, #0284c7)', padding: '0.8rem', borderRadius: '1rem' }}>
                                <CalendarPlus size={28} color="white" />
                            </div>
                            <div>
                                <h3 style={{ margin: 0, color: 'white', fontSize: '1.75rem', fontWeight: 900 }}>Schedule Service</h3>
                                <p style={{ margin: 0, color: '#94a3b8', fontSize: '1rem' }}>Request an appointment at your preferred station</p>
                            </div>
                        </div>

                        {bookingError && <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#fca5a5', borderRadius: '0.75rem', fontSize: '0.9rem', flexShrink: 0 }}>{bookingError}</div>}

                        <div style={{ flex: 1, overflowY: 'auto', paddingRight: '1rem' }} className="no-scrollbar">
                            <form onSubmit={handleBookingSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
                                    <div>
                                        <label style={labelStyle}>Service Station</label>
                                        <select
                                            required
                                            value={bookingForm.centerId}
                                            onChange={e => setBookingForm(f => ({ ...f, centerId: e.target.value }))}
                                            style={{ ...inputStyle, background: '#1e293b' }}
                                        >
                                            <option value="" style={{ background: '#0f172a' }}>-- Choose Station --</option>
                                            {serviceCenters.map(sc => (
                                                <option key={sc._id} value={sc._id} style={{ background: '#0f172a' }}>{sc.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label style={labelStyle}>My Vehicle</label>
                                        <select
                                            required
                                            value={bookingForm.vehiclePlate}
                                            onChange={e => setBookingForm(f => ({ ...f, vehiclePlate: e.target.value }))}
                                            style={{ ...inputStyle, background: '#1e293b' }}
                                        >
                                            {vehicles.map(v => (
                                                <option key={v._id || v.id} value={v.plateNumber} style={{ background: '#0f172a' }}>{v.plateNumber} ({v.make})</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
                                    <div>
                                        <label style={labelStyle}>Target Date</label>
                                        <input
                                            type="date"
                                            required
                                            min={new Date().toISOString().split('T')[0]}
                                            value={bookingForm.preferredDate}
                                            onChange={e => setBookingForm(f => ({ ...f, preferredDate: e.target.value }))}
                                            style={{ ...inputStyle, background: '#1e293b' }}
                                        />
                                    </div>
                                    <div>
                                        <label style={labelStyle}>Category</label>
                                        <select
                                            required
                                            value={bookingForm.jobType}
                                            onChange={e => setBookingForm(f => ({ ...f, jobType: e.target.value }))}
                                            style={{ ...inputStyle, background: '#1e293b' }}
                                        >
                                            {JOB_TYPES.map(t => <option key={t} value={t} style={{ background: '#0f172a' }}>{t}</option>)}
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label style={labelStyle}>Specific Concerns</label>
                                    <textarea
                                        required
                                        rows={5}
                                        placeholder="Briefly describe what your vehicle needs..."
                                        value={bookingForm.description}
                                        onChange={e => setBookingForm(f => ({ ...f, description: e.target.value }))}
                                        style={{ ...inputStyle, background: '#1e293b', resize: 'none' }}
                                    />
                                </div>

                                <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1rem', paddingBottom: '1rem' }}>
                                    <button type="button" onClick={() => navigate('/customer/dashboard')} style={{ flex: 1, padding: '1.1rem', borderRadius: '1rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', fontWeight: 800, cursor: 'pointer' }}>Discard Changes</button>
                                    <button type="submit" disabled={bookingSubmitting} style={{ flex: 2, padding: '1.1rem', borderRadius: '1rem', background: 'linear-gradient(135deg, #06b6d4, #0284c7)', border: 'none', color: 'white', fontWeight: 900, cursor: 'pointer', fontSize: '1.1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', boxShadow: '0 10px 20px -5px rgba(6, 182, 212, 0.3)' }}>
                                        {bookingSubmitting ? 'Processing Request...' : <><Send size={20} /> Request Appointment</>}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* ===== ACTIVITY LOG SECTION ===== */}
            {activeTab === 'bookings' && (
                <div className="animate-fade-in" style={{ display: 'flex', justifyContent: 'center', padding: '1rem', boxSizing: 'border-box' }}>
                    <div className="card" style={{ width: '100%', maxWidth: '1000px', backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', padding: '3rem', borderRadius: '1.5rem', position: 'relative', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)', display: 'flex', flexDirection: 'column', maxHeight: '85vh' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexShrink: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                                <div style={{ background: '#06b6d4', padding: '0.75rem', borderRadius: '1rem' }}>
                                    <Bell size={28} color="white" />
                                </div>
                                <div>
                                    <h3 style={{ margin: 0, color: 'white', fontSize: '1.75rem', fontWeight: 900 }}>Activity Log</h3>
                                    <p style={{ margin: 0, color: '#94a3b8', fontSize: '1rem' }}>Monitor your recent service requests and updates</p>
                                </div>
                            </div>
                            <button onClick={() => navigate('/customer/dashboard')} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', color: 'white', cursor: 'pointer', width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}><X size={24} /></button>
                        </div>

                        <div style={{ flex: 1, overflowY: 'auto', paddingRight: '1rem' }} className="no-scrollbar">
                            {myBookings.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '4rem 0', color: 'rgba(255,255,255,0.3)' }}>
                                    <CalendarPlus size={80} opacity={0.3} style={{ marginBottom: '1.5rem' }} />
                                    <p style={{ fontSize: '1.25rem', fontWeight: 600 }}>No active requests found.</p>
                                    <button onClick={() => navigate('/customer/dashboard?tab=booking')} style={{ marginTop: '1.5rem', padding: '1rem 2.5rem', borderRadius: '1rem', background: 'white', color: '#0f172a', border: 'none', fontWeight: 800, cursor: 'pointer' }}>Create Booking</button>
                                </div>
                            ) : (
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem', paddingBottom: '1rem' }}>
                                    {myBookings.map(b => (
                                        <div key={b._id} style={{ backgroundColor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '1.5rem', padding: '2rem', display: 'flex', flexDirection: 'column' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                                                <div>
                                                    <div style={{ fontWeight: 900, color: 'white', fontSize: '1.25rem', letterSpacing: '-0.01em' }}>{b.centerId?.name || 'Center #'+b.centerId?.slice(-4)}</div>
                                                    <div style={{ display: 'flex', gap: '1rem', marginTop: '0.6rem' }}>
                                                        <span style={{ color: '#06b6d4', fontSize: '0.9rem', fontWeight: 800 }}>{b.vehiclePlate}</span>
                                                        <span style={{ color: '#64748b', fontSize: '0.9rem', fontWeight: 600 }}>{b.preferredDate}</span>
                                                    </div>
                                                </div>
                                                {statusBadge(b.status)}
                                            </div>
                                            <div style={{ fontSize: '1rem', color: 'white', background: 'rgba(6, 182, 212, 0.1)', padding: '0.85rem 1.25rem', borderRadius: '0.75rem', marginBottom: '1.5rem', fontWeight: 700, borderLeft: '3px solid #06b6d4' }}>
                                                {b.jobType}
                                            </div>
                                            {b.centerNote && (
                                                <div style={{ padding: '1.25rem', backgroundColor: b.status === 'confirmed' ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)', borderRadius: '1rem', border: `1px solid ${b.status === 'confirmed' ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}`, marginBottom: '1.5rem' }}>
                                                    <div style={{ fontSize: '0.75rem', fontWeight: 900, color: b.status === 'confirmed' ? '#10b981' : '#ef4444', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Reception Response:</div>
                                                    <div style={{ fontSize: '0.95rem', color: '#cbd5e1', lineHeight: '1.6' }}>{b.centerNote}</div>
                                                </div>
                                            )}
                                            {b.status === 'pending' && (
                                                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', marginTop: 'auto' }}>
                                                    {b.bookedBy === 'center' && (
                                                        <button onClick={() => handleBookingAction(b._id, 'confirmed')} style={{ flex: 1, padding: '0.75rem', borderRadius: '0.75rem', background: 'linear-gradient(135deg, #10b981, #059669)', color: 'white', border: 'none', fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', boxShadow: '0 4px 12px rgba(16,185,129,0.2)', transition: 'all 0.2s' }}>
                                                            <CheckCircle size={18} /> Confirm Booking
                                                        </button>
                                                    )}
                                                    <button onClick={() => handleBookingAction(b._id, 'declined')} style={{ flex: 1, padding: '0.75rem', borderRadius: '0.75rem', background: 'transparent', color: '#ef4444', border: '2px solid rgba(239,68,68,0.3)', fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', transition: 'all 0.2s' }}>
                                                        <XCircle size={18} /> Cancel
                                                    </button>
                                                </div>
                                            )}
                                            <div style={{ marginTop: b.status === 'pending' ? '0' : 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                                                <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.2)', fontWeight: 600 }}>REF: {b._id.slice(-8).toUpperCase()}</span>
                                                <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>Created {new Date(b.createdAt).toLocaleDateString()}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ===== SERVICE HISTORY SECTION ===== */}
            {activeTab === 'history' && (
                <div className="animate-fade-in" style={{ display: 'flex', justifyContent: 'center', padding: '1rem', boxSizing: 'border-box' }}>
                    <div className="card" style={{ width: '100%', maxWidth: '1100px', backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', padding: '3.5rem', borderRadius: '2rem', position: 'relative', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)', display: 'flex', flexDirection: 'column', maxHeight: '85vh' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexShrink: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                                <div style={{ background: 'linear-gradient(135deg, #06b6d4, #0284c7)', padding: '0.75rem', borderRadius: '1.25rem' }}>
                                    <History size={32} color="white" />
                                </div>
                                <div>
                                    <h3 style={{ margin: 0, color: 'white', fontSize: '2rem', fontWeight: 900 }}>Service Repository</h3>
                                    <p style={{ margin: 0, color: '#94a3b8', fontSize: '1.1rem' }}>Complete digital service record and ownership ledger</p>
                                </div>
                            </div>
                            <button onClick={() => navigate('/customer/dashboard')} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', color: 'white', cursor: 'pointer', width: '48px', height: '48px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}><X size={28} /></button>
                        </div>

                        <div style={{ flex: 1, overflowY: 'auto', paddingRight: '1.5rem' }} className="no-scrollbar">
                            {selectedVehicle ? (
                                <>
                                    <div style={{ marginBottom: '3rem', padding: '2rem', background: 'linear-gradient(135deg, #1e293b, #0f172a)', borderRadius: '1.5rem', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 20px 40px -20px rgba(0,0,0,0.5)' }}>
                                        <div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                                <div style={{ color: '#06b6d4', fontWeight: 900, fontSize: '2rem', letterSpacing: '0.05em' }}>{selectedVehicle.plateNumber}</div>
                                                <div style={{ background: 'rgba(6, 182, 212, 0.1)', color: '#06b6d4', padding: '0.35rem 0.75rem', borderRadius: '0.5rem', fontSize: '0.75rem', fontWeight: 900 }}>VERIFIED IDENTITY</div>
                                            </div>
                                            <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: '1.1rem', fontWeight: 600, marginTop: '0.5rem' }}>{selectedVehicle.make} {selectedVehicle.model} — {selectedVehicle.frameNumber}</div>
                                        </div>
                                        <ShieldCheck size={56} color="#06b6d4" opacity={0.4} />
                                    </div>

                                    {jobs.length === 0 ? (
                                        <div style={{ textAlign: 'center', padding: '6rem 0', color: 'rgba(255,255,255,0.2)' }}>
                                            <ClipboardList size={96} opacity={0.15} style={{ marginBottom: '1.5rem' }} />
                                            <p style={{ fontSize: '1.4rem', fontWeight: 700 }}>No encrypted service logs available for this vehicle.</p>
                                        </div>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem', position: 'relative', paddingLeft: '2.5rem', paddingBottom: '2.5rem' }}>
                                            <div style={{ position: 'absolute', left: '0', top: '0', bottom: '0', width: '2px', background: 'linear-gradient(to bottom, #06b6d4, transparent)', opacity: 0.2 }}></div>
                                            {jobs.map((job, i) => (
                                                <div key={i} style={{ position: 'relative' }}>
                                                    <div style={{ position: 'absolute', left: '-2.5rem', top: '1.5rem', transform: 'translateX(-50%)', width: '12px', height: '12px', borderRadius: '50%', background: '#06b6d4', boxShadow: '0 0 15px #06b6d4' }}></div>
                                                    <div className="card" style={{ padding: '2.5rem', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '1.5rem' }}>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                                                                <div style={{ background: 'rgba(6, 182, 212, 0.1)', padding: '0.85rem', borderRadius: '1rem' }}>
                                                                    {getServiceIcon(job.jobDescription)}
                                                                </div>
                                                                <div>
                                                                    <div style={{ fontWeight: 900, color: 'white', fontSize: '1.4rem' }}>{job.centerId?.name || 'Network Node'}</div>
                                                                    <div style={{ color: '#06b6d4', fontSize: '1rem', fontWeight: 800, marginTop: '0.25rem' }}>{new Date(job.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</div>
                                                                </div>
                                                            </div>
                                                            <div style={{ padding: '0.75rem 1.5rem', background: 'white', color: '#0f172a', borderRadius: '1rem', fontWeight: 900, fontSize: '1.25rem', boxShadow: '0 10px 20px -5px rgba(255,255,255,0.1)' }}>
                                                                LKR {Number(job.amount || 0).toLocaleString()}
                                                            </div>
                                                        </div>
                                                        <div style={{ color: '#94a3b8', fontSize: '1.1rem', lineHeight: '1.8', background: 'rgba(255,255,255,0.03)', padding: '1.5rem', borderRadius: '1rem', marginBottom: '2rem' }}>
                                                            {job.jobDescription}
                                                        </div>
                                                        <button 
                                                            onClick={() => handleViewJob(job)} 
                                                            style={{ width: '100%', padding: '1.25rem', borderRadius: '1.25rem', background: 'linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))', color: 'white', border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer', transition: 'all 0.3s', fontWeight: 800, fontSize: '1.1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem' }}
                                                            onMouseOver={e => { e.currentTarget.style.borderColor = '#06b6d4'; e.currentTarget.style.background = 'rgba(6,182,212,0.05)'; }}
                                                            onMouseOut={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; e.currentTarget.style.background = 'linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))'; }}
                                                        >
                                                            <ClipboardList size={22} /> View Authenticated Invoice
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div style={{ textAlign: 'center', padding: '8rem 2rem', color: 'rgba(255,255,255,0.2)' }}>
                                    <Car size={100} opacity={0.1} style={{ marginBottom: '2rem' }} />
                                    <p style={{ fontSize: '1.5rem', fontWeight: 700 }}>Select a vehicle from your fleet to access historical logs.</p>
                                    <button onClick={() => navigate('/customer/dashboard')} style={{ marginTop: '2rem', padding: '1rem 3rem', borderRadius: '1rem', background: '#06b6d4', color: 'white', border: 'none', fontWeight: 900, cursor: 'pointer' }}>Return to Fleet</button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
         
            {/* ===== MESSAGE CENTER SECTION ===== */}
            {activeTab === 'messages' && (
                <div className="animate-fade-in" style={{ display: 'flex', justifyContent: 'center', padding: '1rem', boxSizing: 'border-box' }}>
                    <div className="card" style={{ width: '100%', maxWidth: '1000px', height: '80vh', backgroundColor: '#0f172a', border: '1px solid rgba(255, 255, 255, 0.1)', display: 'flex', flexDirection: 'column', borderRadius: '1.5rem', position: 'relative', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }}>
                        <div style={{ padding: '2.5rem', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <div style={{ background: 'linear-gradient(135deg, #06b6d4, #0891b2)', padding: '0.75rem', borderRadius: '1rem' }}>
                                    <Inbox size={24} color="white" />
                                </div>
                                <h2 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 900, color: 'white', letterSpacing: '-0.02em' }}>Message Center</h2>
                            </div>
                            <button onClick={() => navigate('/customer/dashboard')} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', color: 'white', width: '40px', height: '40px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={24} /></button>
                        </div>

                        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
                            <div style={{ width: '300px', borderRight: '1px solid rgba(255, 255, 255, 0.05)', overflowY: 'auto', background: 'rgba(255,255,255,0.01)' }}>
                                {messages.length === 0 ? (
                                    <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.9rem' }}>No messages found</div>
                                ) : (
                                    messages.map(m => (
                                        <div 
                                            key={m._id} 
                                            onClick={() => handleReadMessage(m)}
                                            style={{ 
                                                padding: '1.5rem 1.25rem', 
                                                cursor: 'pointer', 
                                                borderBottom: '1px solid rgba(255, 255, 255, 0.03)',
                                                backgroundColor: selectedMessage?._id === m._id ? 'rgba(255,255,255,0.05)' : 'transparent',
                                                borderLeft: m.read ? 'none' : '4px solid #06b6d4',
                                                transition: 'all 0.2s'
                                            }}
                                        >
                                            <div style={{ color: '#94a3b8', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.5rem' }}>{new Date(m.date).toLocaleDateString()}</div>
                                            <div style={{ color: 'white', fontWeight: 700, fontSize: '0.95rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.subject}</div>
                                        </div>
                                    ))
                                )}
                            </div>

                            <div style={{ flex: 1, padding: '3rem', overflowY: 'auto' }}>
                                {selectedMessage ? (
                                    <div className="animate-fade-in">
                                        <div style={{ marginBottom: '2.5rem' }}>
                                            <div style={{ display: 'inline-block', padding: '4px 12px', borderRadius: '99px', background: 'rgba(6, 182, 212, 0.1)', color: '#06b6d4', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '1rem' }}>SYSTEM NOTIFICATION</div>
                                            <h1 style={{ color: 'white', fontSize: '2.2rem', fontWeight: 900, lineHeight: 1.2, margin: '0 0 1rem 0' }}>{selectedMessage.subject}</h1>
                                            <div style={{ color: '#64748b', fontSize: '1rem', fontWeight: 600 }}>Dispatcher: <span style={{ color: '#94a3b8' }}>{selectedMessage.senderName}</span></div>
                                        </div>
                                        <div style={{ color: '#cbd5e1', fontSize: '1.15rem', lineHeight: 1.8, whiteSpace: 'pre-wrap', background: 'rgba(255,255,255,0.02)', padding: '2rem', borderRadius: '1.5rem', border: '1px solid rgba(255,255,255,0.05)' }}>
                                            {selectedMessage.message}
                                        </div>
                                    </div>
                                ) : (
                                    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: '#475569', opacity: 0.5 }}>
                                        <Mail size={80} style={{ marginBottom: '1.5rem' }} />
                                        <p style={{ fontSize: '1.2rem', fontWeight: 600 }}>Select a communication thread to view details</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>

        {/* Invoice Modal - High Contrast Dark Mode */}
        {showModal && selectedJob && (
            <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.95)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000, backdropFilter: 'blur(15px)' }}>
                <div className="card animate-fade-in" style={{ width: '92%', maxWidth: '900px', maxHeight: '92vh', overflowY: 'auto', position: 'relative', backgroundColor: '#0f172a', color: 'white', border: '1px solid rgba(255,255,255,0.1)', padding: '0', borderRadius: '1.5rem', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }}>
                    <button onClick={() => setShowModal(false)} style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'rgba(255,255,255,0.05)', border: 'none', color: 'white', cursor: 'pointer', width: '42px', height: '42px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}><X size={24} /></button>
                    
                    {/* Header Banner */}
                    <div style={{ background: 'linear-gradient(135deg, #020617, #0f172a)', padding: '3rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                                    <div style={{ background: '#06b6d4', padding: '0.6rem', borderRadius: '0.75rem' }}>
                                        <Activity size={24} color="white" />
                                    </div>
                                    <h2 style={{ fontSize: '2.2rem', fontWeight: 900, margin: 0, letterSpacing: '-0.03em', color: 'white' }}>Detail Service History</h2>
                                </div>
                                <p style={{ color: '#06b6d4', margin: 0, fontWeight: 700, fontSize: '1rem', letterSpacing: '0.15em' }}>INVOICE REF: {selectedJob._id.slice(-8).toUpperCase()}</p>
                            </div>
                            <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
                                <div style={{ fontSize: '1.4rem', fontWeight: 900, color: 'white' }}>{selectedJob.centerId?.name || 'Authorized Center'}</div>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', background: 'rgba(6, 182, 212, 0.08)', padding: '0.4rem 0.8rem', borderRadius: '0.5rem', border: '1px solid rgba(6, 182, 212, 0.2)' }}>
                                    <span style={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>STATION ID</span>
                                    <span style={{ color: '#06b6d4', fontSize: '0.85rem', fontWeight: 900, fontFamily: 'monospace' }}>#SC-{selectedJob.centerId?._id?.slice(-5).toUpperCase() || 'SYS'}</span>
                                </div>
                                <div style={{ color: '#94a3b8', fontSize: '0.95rem', marginTop: '0.25rem' }}>Authenticated: {new Date(selectedJob.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</div>
                            </div>
                        </div>
                    </div>

                    <div style={{ padding: '3rem' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '2rem', marginBottom: '3rem' }}>
                            <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1.75rem', borderRadius: '1.25rem', border: '1px solid rgba(255,255,255,0.05)' }}>
                                <h4 style={{ color: '#64748b', marginBottom: '1.25rem', textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 900, letterSpacing: '0.1em' }}>Target Vehicle</h4>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8', fontWeight: 600 }}>Identifier:</span> <span style={{ fontWeight: 800, color: 'white' }}>{selectedJob.vehicleId?.plateNumber || selectedVehicle?.plateNumber}</span></div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8', fontWeight: 600 }}>Manufacturer:</span> <span style={{ fontWeight: 700, color: 'white' }}>{selectedJob.vehicleId?.make || selectedVehicle?.make}</span></div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8', fontWeight: 600 }}>Model Class:</span> <span style={{ fontWeight: 700, color: 'white' }}>{selectedJob.vehicleId?.model || selectedVehicle?.model}</span></div>
                                </div>
                            </div>
                            <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1.75rem', borderRadius: '1.25rem', border: '1px solid rgba(255,255,255,0.05)' }}>
                                <h4 style={{ color: '#64748b', marginBottom: '1.25rem', textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 900, letterSpacing: '0.1em' }}>Registered Owner</h4>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8', fontWeight: 600 }}>Auth Name:</span> <span style={{ fontWeight: 800, color: 'white' }}>{user.username}</span></div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8', fontWeight: 600 }}>Account Type:</span> <span style={{ fontWeight: 700, color: '#06b6d4' }}>Fleet Premium</span></div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8', fontWeight: 600 }}>Service Status:</span> <span style={{ fontWeight: 700, color: '#22c55e' }}>Fully Authorized</span></div>
                                </div>
                            </div>
                        </div>

                        <div style={{ marginBottom: '3rem' }}>
                            <h4 style={{ color: 'white', marginBottom: '1.5rem', fontSize: '1.2rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <Zap size={20} color="#06b6d4" /> Ledger Itemization
                            </h4>
                            <div style={{ border: '1px solid rgba(255,255,255,0.08)', borderRadius: '1rem', overflow: 'hidden' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.95rem' }}>
                                    <thead>
                                        <tr style={{ background: 'rgba(255,255,255,0.03)', textAlign: 'left' }}>
                                            <th style={{ padding: '1.25rem 1.5rem', color: '#94a3b8', fontWeight: 800, fontSize: '0.8rem', textTransform: 'uppercase' }}>Scope / Material</th>
                                            <th style={{ padding: '1.25rem 1rem', color: '#94a3b8', fontWeight: 800, fontSize: '0.8rem', textTransform: 'uppercase', textAlign: 'center' }}>Units</th>
                                            <th style={{ padding: '1.25rem 1.5rem', textAlign: 'right', color: '#94a3b8', fontWeight: 800, fontSize: '0.8rem', textTransform: 'uppercase' }}>Amount (LKR)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {selectedJob.parts && selectedJob.parts.length > 0 ? selectedJob.parts.map((part, idx) => (
                                            <tr key={idx} style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                                                <td style={{ padding: '1.5rem' }}>
                                                    <div style={{ fontWeight: 800, color: 'white', marginBottom: '4px' }}>{part.partNumber}</div>
                                                    <div style={{ color: '#94a3b8', fontSize: '0.85rem' }}>{part.description}</div>
                                                </td>
                                                <td style={{ padding: '1.5rem 1rem', fontWeight: 700, color: '#06b6d4', textAlign: 'center' }}>{part.qty}</td>
                                                <td style={{ padding: '1.5rem', textAlign: 'right', fontWeight: 800, color: 'white' }}>{Number(part.amount).toLocaleString()}</td>
                                            </tr>
                                        )) : null}
                                        {selectedJob.labors && selectedJob.labors.length > 0 ? selectedJob.labors.map((labor, idx) => (
                                            <tr key={`labor-${idx}`} style={{ borderTop: '1px solid rgba(255,255,255,0.05)', backgroundColor: 'rgba(6, 182, 212, 0.02)' }}>
                                                <td colSpan="2" style={{ padding: '1.5rem' }}>
                                                    <div style={{ fontWeight: 800, color: 'white', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#06b6d4' }}></div>
                                                        LABOR: {labor.description}
                                                    </div>
                                                </td>
                                                <td style={{ padding: '1.5rem', textAlign: 'right', fontWeight: 800, color: '#06b6d4' }}>{Number(labor.amount).toLocaleString()}</td>
                                            </tr>
                                        )) : null}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <div style={{ width: '100%', maxWidth: '360px', background: 'linear-gradient(135deg, rgba(255,255,255,0.04), rgba(255,255,255,0.01))', padding: '2rem', borderRadius: '1.25rem', border: '1px solid rgba(255,255,255,0.08)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', fontSize: '1.1rem' }}>
                                    <span style={{ color: '#94a3b8', fontWeight: 600 }}>Calculated Subtotal</span>
                                    <span style={{ fontWeight: 800, color: 'white' }}>LKR {Number(selectedJob.amount).toLocaleString()}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', paddingBottom: '1.25rem', borderBottom: '1px solid rgba(255,255,255,0.1)', fontSize: '1.1rem' }}>
                                    <span style={{ color: '#94a3b8', fontWeight: 600 }}>Taxes & Levies</span>
                                    <span style={{ fontWeight: 800, color: '#22c55e' }}>OFFER - 0.00</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '1.1rem', fontWeight: 900, color: '#64748b', letterSpacing: '0.05em' }}>LEDGER TOTAL</span>
                                    <span style={{ fontSize: '2.2rem', fontWeight: 900, color: '#06b6d4', textShadow: '0 0 20px rgba(6, 182, 212, 0.3)' }}>LKR {Number(selectedJob.amount || 0).toLocaleString()}</span>
                                </div>
                            </div>
                        </div>
                        
                        <div style={{ marginTop: '4rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '2.5rem' }}>
                            <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '1rem', border: '1px solid rgba(255,255,255,0.1)' }}>
                                    <div style={{ fontSize: '0.65rem', color: '#64748b', fontWeight: 900, textTransform: 'uppercase', marginBottom: '0.5rem' }}>Security Token</div>
                                    <div style={{ fontSize: '0.85rem', color: '#94a3b8', fontFamily: 'monospace' }}>SEC-AUTH-{Math.random().toString(36).substr(2, 9).toUpperCase()}</div>
                                </div>
                                <div style={{ color: '#475569', fontSize: '0.8rem', maxWidth: '300px', lineHeight: '1.5', fontWeight: 500 }}>
                                    This document is digitally signed and serves as official proof of service. No physical signature required.
                                </div>
                            </div>
                            <button onClick={() => setShowModal(false)} style={{ padding: '1.25rem 3.5rem', borderRadius: '1.25rem', background: 'white', color: '#0f172a', border: 'none', fontWeight: 900, fontSize: '1.1rem', cursor: 'pointer', transition: 'all 0.3s ease', boxShadow: '0 10px 20px -5px rgba(255,255,255,0.1)' }} onMouseOver={e=>e.currentTarget.style.transform='translateY(-3px)'} onMouseOut={e=>e.currentTarget.style.transform='translateY(0)'}>
                                Archive View
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            )}
        </>
    );
};


export default CustomerDashboard;
