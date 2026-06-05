import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { API_URL, getJobsByCenter, getMessagesForUser, markComplaintAsRead } from '../../utils/storage';
import { CalendarDays, CalendarRange, TrendingUp, MessageCircle, Send, X, CalendarCheck, CheckCircle, XCircle, Clock, ChevronDown, ChevronUp, History, Inbox, Mail } from 'lucide-react';
import { sendComplaint } from '../../utils/storage';

const ServiceCenterDashboard = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    // Tab & Sliding states
    const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'bookings' | 'messages'
    const [showHistoryPanel, setShowHistoryPanel] = useState(false);

    // Handle tab query param
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const tab = params.get('tab');
        if (tab === 'bookings') {
            setActiveTab('bookings');
        } else if (tab === 'history') {
            setActiveTab('history');
        } else if (tab === 'messages') {
            setActiveTab('messages');
        } else {
            setActiveTab('dashboard');
        }
    }, [location.search]);

    // State for Search
    const [vehicleNumber, setVehicleNumber] = useState('');
    const [history, setHistory] = useState([]);
    const [vehicleInfo, setVehicleInfo] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [hasSearched, setHasSearched] = useState(false);
    const [showHistory, setShowHistory] = useState(false);

    // Stats
    const [stats, setStats] = useState({ today: 0, month: 0, year: 0 });

    // SC Booking State
    const [showBookingForm, setShowBookingForm] = useState(false);
    const [scBookingForm, setScBookingForm] = useState({ preferredDate: '', jobType: 'General Maintenance', description: '' });
    const [scBookingSubmitting, setScBookingSubmitting] = useState(false);
    const [scBookingMessage, setScBookingMessage] = useState({ type: '', text: '' });

    // Bookings state
    const [bookings, setBookings] = useState([]);
    const [bookingsLoading, setBookingsLoading] = useState(false);
    const [pendingCount, setPendingCount] = useState(0);
    const [actionNote, setActionNote] = useState({});
    const [expandedBooking, setExpandedBooking] = useState(null);
    const [actionLoading, setActionLoading] = useState('');

    // Messaging State
    const [messages, setMessages] = useState([]);
    const [messagesLoading, setMessagesLoading] = useState(false);
    const [selectedMessage, setSelectedMessage] = useState(null);
    const [unreadMessages, setUnreadMessages] = useState(0);

    useEffect(() => {
        const fetchStats = async () => {
            if (user?.id) {
                try {
                    const jobs = await getJobsByCenter(user.id);
                    const todayStr = new Date().toISOString().split('T')[0];
                    const now = new Date();
                    const currentMonth = now.getMonth();
                    const currentYear = now.getFullYear();
                    let todayCount = 0, monthCount = 0, yearCount = 0;
                    jobs.forEach(job => {
                        const jobDateStr = job.date;
                        if (jobDateStr === todayStr) todayCount++;
                        const [y, m] = jobDateStr.split('-').map(Number);
                        if (y === currentYear && (m - 1) === currentMonth) monthCount++;
                        if (y === currentYear) yearCount++;
                    });
                    setStats({ today: todayCount, month: monthCount, year: yearCount });
                } catch (err) {
                    console.error("Failed to fetch jobs for stats", err);
                }
            }
        };
        fetchStats();
    }, [user?.id]);

    // Fetch bookings for this service center
    const fetchBookings = async () => {
        if (!user?.id) return;
        setBookingsLoading(true);
        try {
            const res = await fetch(`${API_URL}/bookings/center/${user.id}`);
            if (res.ok) {
                const data = await res.json();
                setBookings(data);
                setPendingCount(data.filter(b => b.status === 'pending').length);
            }
        } catch (err) {
            console.error('Failed to fetch bookings', err);
        } finally {
            setBookingsLoading(false);
        }
    };

    const fetchMessages = async () => {
        if (!user?.id) return;
        setMessagesLoading(true);
        try {
            const data = await getMessagesForUser(user.id);
            setMessages(data);
            setUnreadMessages(data.filter(m => !m.read).length);
        } catch (err) {
            console.error(err);
        } finally {
            setMessagesLoading(false);
        }
    };

    useEffect(() => { 
        fetchBookings(); 
        fetchMessages();
    }, [user?.id]);

    const handleReadMessage = async (msg) => {
        setSelectedMessage(msg);
        if (!msg.read) {
            try {
                await markComplaintAsRead(msg._id);
                setMessages(prev => prev.map(m => m._id === msg._id ? { ...m, read: true } : m));
                setUnreadMessages(prev => Math.max(0, prev - 1));
            } catch (err) {
                console.error(err);
            }
        }
    };

    const handleAction = async (bookingId, status) => {
        setActionLoading(bookingId + status);
        try {
            const res = await fetch(`${API_URL}/bookings/${bookingId}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status, centerNote: actionNote[bookingId] || '' }),
            });
            if (res.ok) {
                await fetchBookings();
                setExpandedBooking(null);
                setActionNote(n => ({ ...n, [bookingId]: '' }));
            }
        } catch (err) {
            alert('Failed to update booking status');
        } finally {
            setActionLoading('');
        }
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        const plate = vehicleNumber.trim();
        if (!plate) return;
        setLoading(true);
        setError('');
        setHasSearched(true);
        setHistory([]);
        setVehicleInfo(null);
        setShowHistory(false);
        try {
            const response = await fetch(`${API_URL}/jobs/vehicle-plate/${plate}`);
            if (response.ok) setHistory(await response.json());
            else setError('Failed to fetch vehicle history.');
            const vResponse = await fetch(`${API_URL}/vehicles/plate/${plate}`);
            if (vResponse.ok) { setVehicleInfo(await vResponse.json()); setError(''); }
            else { setVehicleInfo(null); setError('Vehicle not found. Please check the plate number.'); }
        } catch (err) {
            setError('Error connecting to the server.');
        } finally {
            setLoading(false);
        }
    };

    const handleScBookingSubmit = async (e) => {
        e.preventDefault();
        if (!vehicleInfo?.customerId?._id) {
            setScBookingMessage({ type: 'error', text: 'Cannot book: Customer ID not found for this vehicle.' });
            return;
        }
        setScBookingSubmitting(true);
        setScBookingMessage({ type: '', text: '' });
        try {
            const payload = {
                customerId: vehicleInfo.customerId._id,
                centerId: user.id,
                vehiclePlate: vehicleInfo.plateNumber,
                preferredDate: scBookingForm.preferredDate,
                jobType: scBookingForm.jobType,
                description: scBookingForm.description,
                bookedBy: 'center'
            };
            const res = await fetch(`${API_URL}/bookings`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                setScBookingMessage({ type: 'success', text: 'Booking successfully secured for this customer!' });
                setScBookingForm({ preferredDate: '', jobType: 'General Maintenance', description: '' });
                setTimeout(() => { setShowBookingForm(false); setScBookingMessage({ type: '', text: '' }); }, 3000);
            } else {
                setScBookingMessage({ type: 'error', text: 'Failed to create booking through network.' });
            }
        } catch (err) {
            setScBookingMessage({ type: 'error', text: 'Error connecting to application server.' });
        } finally {
            setScBookingSubmitting(false);
        }
    };

    const statusBadge = (status) => {
        const styles = {
            pending: { bg: '#fef3c7', color: '#b45309', icon: <Clock size={13} /> },
            confirmed: { bg: '#d1fae5', color: '#065f46', icon: <CheckCircle size={13} /> },
            declined: { bg: '#fee2e2', color: '#991b1b', icon: <XCircle size={13} /> },
        };
        const s = styles[status] || styles.pending;
        return (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 10px', borderRadius: '999px', backgroundColor: s.bg, color: s.color, fontSize: '0.8rem', fontWeight: 600 }}>
                {s.icon} {status.charAt(0).toUpperCase() + status.slice(1)}
            </span>
        );
    };

    return (
        <div className="animate-fade-in">
            {/* Top bar with tabs */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button 
                        onClick={() => setActiveTab('dashboard')}
                        className={`btn ${activeTab === 'dashboard' ? 'btn-primary' : 'btn-outline'}`}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                    >
                        Dashboard
                    </button>
                    <button 
                        onClick={() => setActiveTab('bookings')}
                        className={`btn ${activeTab === 'bookings' ? 'btn-primary' : 'btn-outline'}`}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', position: 'relative' }}
                    >
                        Bookings
                        {pendingCount > 0 && (
                            <span style={{ position: 'absolute', top: '-8px', right: '-8px', background: '#f59e0b', color: 'white', fontSize: '0.7rem', padding: '2px 6px', borderRadius: '10px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>{pendingCount}</span>
                        )}
                    </button>
                    <button 
                        onClick={() => {
                            setActiveTab('messages');
                            navigate('/service-center/dashboard?tab=messages');
                        }}
                        className={`btn ${activeTab === 'messages' ? 'btn-primary' : 'btn-outline'}`}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', position: 'relative' }}
                    >
                        Messages
                        {unreadMessages > 0 && (
                            <span style={{ position: 'absolute', top: '-8px', right: '-8px', background: '#ef4444', color: 'white', fontSize: '0.7rem', padding: '2px 6px', borderRadius: '10px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>{unreadMessages}</span>
                        )}
                    </button>
                    <button 
                        onClick={() => {
                            setActiveTab('history');
                            navigate('/service-center/dashboard?tab=history');
                        }}
                        className={`btn ${activeTab === 'history' ? 'btn-primary' : 'btn-outline'}`}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                    >
                        Service History
                    </button>
                </div>
                <div style={{ textAlign: 'right' }}>
                    <h2 style={{ color: '#1E293B', marginBottom: '0.2rem', margin: 0 }}>{user?.username}</h2>
                    <p style={{ color: '#64748B', margin: 0, fontSize: '0.9rem' }}>Station ID: #SC-{user?.id?.slice(-5).toUpperCase()}</p>
                </div>
            </div>

            {/* ===== BOOKING REQUESTS TAB ===== */}
            {activeTab === 'bookings' && (
                <div className="animate-fade-in">
                    <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ margin: 0, color: '#1e293b' }}>Service Booking Requests</h3>
                        <button onClick={fetchBookings} style={{ padding: '0.4rem 1rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', background: 'white', color: '#475569', cursor: 'pointer', fontSize: '0.85rem' }}>↻ Refresh</button>
                    </div>

                    {bookingsLoading ? (
                        <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>Loading bookings...</div>
                    ) : bookings.length === 0 ? (
                        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                            <CalendarCheck size={48} style={{ marginBottom: '1rem', color: '#cbd5e1' }} />
                            <p>No booking requests yet.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {bookings.map(b => (
                                <div key={b._id} className="card" style={{ padding: '1.25rem', border: b.status === 'pending' ? '1px solid #fbbf24' : '1px solid #e2e8f0', borderLeft: b.status === 'pending' ? '4px solid #f59e0b' : b.status === 'confirmed' ? '4px solid #10b981' : '4px solid #ef4444' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                                        <div>
                                            <div style={{ fontWeight: 700, fontSize: '1.05rem', color: '#1e293b', marginBottom: '0.25rem' }}>
                                                {b.customerId?.fullName || 'Customer'} &nbsp;·&nbsp; <span style={{ color: '#0891b2' }}>{b.vehiclePlate}</span>
                                            </div>
                                            <div style={{ fontSize: '0.875rem', color: '#64748b' }}>
                                                📅 {b.preferredDate} &nbsp;|&nbsp; 📞 {b.customerId?.phone || 'N/A'} &nbsp;|&nbsp; 🛠️ <strong>{b.jobType}</strong>
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            {statusBadge(b.status)}
                                            <button
                                                onClick={() => setExpandedBooking(expandedBooking === b._id ? null : b._id)}
                                                style={{ background: 'none', border: '1px solid #e2e8f0', borderRadius: '0.4rem', padding: '4px 8px', cursor: 'pointer', color: '#64748b' }}
                                            >
                                                {expandedBooking === b._id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                            </button>
                                        </div>
                                    </div>

                                    <div style={{ marginTop: '0.75rem', fontSize: '0.9rem', color: '#475569' }}>{b.description}</div>

                                    {b.centerNote && (
                                        <div style={{ marginTop: '0.5rem', padding: '0.5rem 0.75rem', backgroundColor: '#f8fafc', borderRadius: '0.4rem', fontSize: '0.85rem', color: '#64748b' }}>
                                            <strong>Your note:</strong> {b.centerNote}
                                        </div>
                                    )}

                                    <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.5rem' }}>
                                        Received: {new Date(b.createdAt).toLocaleString()}
                                    </div>

                                    {/* Action Panel */}
                                    {expandedBooking === b._id && b.status === 'pending' && b.bookedBy !== 'center' && (
                                        <div className="animate-fade-in" style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
                                            <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', fontWeight: 600, color: '#475569' }}>
                                                Add a note for customer (optional)
                                            </label>
                                            <textarea
                                                rows={2}
                                                placeholder="e.g. Please arrive at 9 AM, or Sorry, we are fully booked on that day."
                                                value={actionNote[b._id] || ''}
                                                onChange={e => setActionNote(n => ({ ...n, [b._id]: e.target.value }))}
                                                style={{ width: '100%', padding: '0.6rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0', fontSize: '0.875rem', resize: 'vertical', boxSizing: 'border-box', color: '#1e293b' }}
                                            />
                                            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem', justifyContent: 'flex-end' }}>
                                                <button
                                                    onClick={() => handleAction(b._id, 'declined')}
                                                    disabled={!!actionLoading}
                                                    style={{ padding: '0.55rem 1.4rem', borderRadius: '0.5rem', border: '1px solid #fca5a5', background: '#fff5f5', color: '#dc2626', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                                                >
                                                    <XCircle size={16} /> Decline
                                                </button>
                                                <button
                                                    onClick={() => handleAction(b._id, 'confirmed')}
                                                    disabled={!!actionLoading}
                                                    style={{ padding: '0.55rem 1.4rem', borderRadius: '0.5rem', border: 'none', background: 'linear-gradient(135deg, #10b981, #059669)', color: 'white', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', boxShadow: '0 2px 8px rgba(16,185,129,0.3)' }}
                                                >
                                                    <CheckCircle size={16} /> Confirm Booking
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                    {expandedBooking === b._id && b.status === 'pending' && b.bookedBy === 'center' && (
                                        <div className="animate-fade-in" style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0', color: '#f59e0b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <Clock size={16} /> Awaiting authorization from customer...
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ===== MESSAGES TAB ===== */}
            {activeTab === 'messages' && (
                <div className="animate-fade-in" style={{ height: 'calc(100vh - 15rem)' }}>
                    <div className="card" style={{ height: '100%', display: 'flex', padding: 0, overflow: 'hidden' }}>
                        {/* List Column */}
                        <div style={{ width: '320px', borderRight: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', backgroundColor: '#f8fafc' }}>
                            <div style={{ padding: '1rem', borderBottom: '1px solid #e2e8f0', backgroundColor: 'white' }}>
                                <h3 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <Inbox size={20} color="var(--primary-color)" /> Messages
                                </h3>
                            </div>
                            <div style={{ flex: 1, overflowY: 'auto' }}>
                                {messages.length === 0 ? (
                                    <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No messages yet</div>
                                ) : (
                                    messages.map(m => (
                                        <div 
                                            key={m._id} 
                                            onClick={() => handleReadMessage(m)}
                                            style={{ 
                                                padding: '1.25rem 1rem', 
                                                cursor: 'pointer', 
                                                borderBottom: '1px solid #e2e8f0',
                                                backgroundColor: selectedMessage?._id === m._id ? '#f1f5f9' : (m.read ? 'transparent' : 'white'),
                                                borderLeft: m.read ? 'none' : '4px solid var(--primary-color)',
                                                transition: 'all 0.2s'
                                            }}
                                        >
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                                <span style={{ fontWeight: m.read ? 600 : 800, color: '#1e293b' }}>{m.senderName}</span>
                                                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{new Date(m.date).toLocaleDateString()}</span>
                                            </div>
                                            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: m.read ? '#64748b' : '#334155', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.subject}</div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Content Column */}
                        <div style={{ flex: 1, backgroundColor: 'white', display: 'flex', flexDirection: 'column' }}>
                            {selectedMessage ? (
                                <div style={{ padding: '2rem', overflowY: 'auto' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem', paddingBottom: '1rem', borderBottom: '1px solid #f1f5f9' }}>
                                        <div>
                                            <h2 style={{ margin: '0 0 0.5rem 0', color: '#1e293b' }}>{selectedMessage.subject}</h2>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#64748b', fontSize: '0.9rem' }}>
                                                <Mail size={16} /> From: <strong style={{ color: '#334155' }}>{selectedMessage.senderName}</strong>
                                            </div>
                                        </div>
                                        <div style={{ textAlign: 'right', color: '#94a3b8', fontSize: '0.85rem' }}>
                                            {new Date(selectedMessage.date).toLocaleString()}
                                        </div>
                                    </div>
                                    <div style={{ lineHeight: '1.7', color: '#334155', whiteSpace: 'pre-wrap', fontSize: '1.05rem' }}>
                                        {selectedMessage.message}
                                    </div>
                                </div>
                            ) : (
                                <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                                    <Inbox size={64} style={{ opacity: 0.1, marginBottom: '1rem' }} />
                                    <p>Select a message to view content</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ===== DASHBOARD TAB ===== */}
            {activeTab === 'dashboard' && (
                <div style={{ padding: '0 0 2rem 0' }}>
                    {/* Stats Cards */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
                        <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            <CalendarDays size={40} color="var(--secondary-color)" style={{ marginBottom: '0.5rem' }} />
                            <div style={{ fontSize: '2.5rem', fontWeight: '700', color: 'var(--primary-color)' }}>{stats.today}</div>
                            <div style={{ color: '#64748B', fontWeight: '600' }}>Jobs Today</div>
                        </div>
                        <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            <CalendarRange size={40} color="var(--secondary-color)" style={{ marginBottom: '0.5rem' }} />
                            <div style={{ fontSize: '2.5rem', fontWeight: '700', color: 'var(--primary-color)' }}>{stats.month}</div>
                            <div style={{ color: '#64748B', fontWeight: '600' }}>Jobs This Month</div>
                        </div>
                        <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            <TrendingUp size={40} color="var(--secondary-color)" style={{ marginBottom: '0.5rem' }} />
                            <div style={{ fontSize: '2.5rem', fontWeight: '700', color: 'var(--primary-color)' }}>{stats.year}</div>
                            <div style={{ color: '#64748B', fontWeight: '600' }}>Jobs This Year</div>
                        </div>
                        <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', border: pendingCount > 0 ? '2px solid #f59e0b' : undefined }} onClick={() => setActiveTab('bookings')}>
                            <CalendarCheck size={40} color={pendingCount > 0 ? '#f59e0b' : 'var(--secondary-color)'} style={{ marginBottom: '0.5rem' }} />
                            <div style={{ fontSize: '2.5rem', fontWeight: '700', color: pendingCount > 0 ? '#f59e0b' : 'var(--primary-color)' }}>{pendingCount}</div>
                            <div style={{ color: '#64748B', fontWeight: '600' }}>Pending Bookings</div>
                        </div>
                    </div>
                </div>
            )}

            {/* ===== SERVICE HISTORY SECTION ===== */}
            {activeTab === 'history' && (
                <div className="animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
                    <div className="card" style={{ padding: '2.5rem', marginBottom: '2rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
                            <div style={{ background: 'rgba(6, 182, 212, 0.1)', padding: '0.75rem', borderRadius: '1rem' }}>
                                <History size={32} color="var(--primary-color)" />
                            </div>
                            <div>
                                <h2 style={{ margin: 0, fontSize: '1.75rem', color: '#1e293b' }}>Vehicle History Search</h2>
                                <p style={{ margin: 0, color: '#64748b', fontSize: '0.95rem' }}>Access comprehensive service records by plate number</p>
                            </div>
                        </div>

                        <div style={{ backgroundColor: '#f8fafc', padding: '2rem', borderRadius: '1.25rem', border: '1px solid #e2e8f0', marginBottom: '2rem' }}>
                            <p style={{ margin: '0 0 1.5rem 0', fontSize: '1rem', color: '#475569', textAlign: 'center' }}>Enter the vehicle's registration number to retrieve its maintenance ledger and owner details.</p>
                            <form onSubmit={handleSearch} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                                <input
                                    type="text"
                                    className="form-input"
                                    placeholder="E.G. CBO 7387"
                                    value={vehicleNumber}
                                    onChange={e => setVehicleNumber(e.target.value)}
                                    style={{ fontSize: '1.25rem', textAlign: 'center', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em', height: '4rem' }}
                                />
                                <button type="submit" className="btn btn-primary" style={{ height: '4rem', fontSize: '1.1rem' }} disabled={loading}>
                                    {loading ? 'Searching Ledger...' : 'Search History'}
                                </button>
                            </form>
                        </div>

                        {hasSearched && (
                            <div className="animate-fade-in">
                                {error && (
                                    <div style={{ padding: '1.25rem', backgroundColor: '#fff1f2', color: '#e11d48', borderRadius: '1rem', border: '1px solid #fecdd3', display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                                        <XCircle size={20} />
                                        {error}
                                    </div>
                                )}
                                
                                {vehicleInfo && (
                                    <div style={{ marginBottom: '2.5rem' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                                            <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#1e293b', fontWeight: 800 }}>Search Results</h3>
                                            <div style={{ padding: '4px 12px', background: '#ecfeff', color: '#0891b2', borderRadius: '99px', fontSize: '0.75rem', fontWeight: 800 }}>REGISTRY MATCH</div>
                                        </div>
                                        <div style={{ backgroundColor: 'white', borderRadius: '1rem', border: '1px solid #f1f5f9', overflow: 'hidden' }}>
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', padding: '1.5rem', gap: '1.5rem' }}>
                                                <div>
                                                    <label style={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase' }}>Vehicle Plate</label>
                                                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary-color)' }}>{vehicleInfo.plateNumber}</div>
                                                </div>
                                                <div>
                                                    <label style={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase' }}>Current Owner</label>
                                                    <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>{vehicleInfo.customerId?.fullName || 'N/A'}</div>
                                                </div>
                                                <div>
                                                    <label style={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase' }}>Make & Model</label>
                                                    <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>{vehicleInfo.make} {vehicleInfo.model}</div>
                                                </div>
                                            </div>
                                            <div style={{ padding: '1rem', borderTop: '1px solid #f1f5f9', backgroundColor: '#fdfdfd', display: 'flex', gap: '1rem' }}>
                                                <button 
                                                    onClick={() => setShowHistory(!showHistory)} 
                                                    style={{ flex: 1, padding: '0.85rem', borderRadius: '0.75rem', background: showHistory ? '#f8fafc' : 'white', border: '1px solid #e2e8f0', color: '#475569', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s' }}
                                                >
                                                    {showHistory ? 'Close Service Timeline' : 'View Maintenance Logs'}
                                                </button>
                                                <button 
                                                    onClick={() => setShowBookingForm(!showBookingForm)} 
                                                    style={{ flex: 1, padding: '0.85rem', borderRadius: '0.75rem', background: showBookingForm ? '#10b981' : 'var(--primary-color)', border: 'none', color: 'white', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s' }}
                                                >
                                                    {showBookingForm ? 'Close Booking Editor' : 'Book New Service Appointment'}
                                                </button>
                                            </div>

                                            {showBookingForm && (
                                                <div className="animate-fade-in" style={{ padding: '1.5rem', borderTop: '1px solid #f1f5f9', backgroundColor: '#f8fafc' }}>
                                                    <h4 style={{ margin: '0 0 1rem 0', color: '#1e293b' }}>Schedule Service for {vehicleInfo.plateNumber}</h4>
                                                    
                                                    {scBookingMessage.text && (
                                                        <div style={{ padding: '1rem', marginBottom: '1rem', borderRadius: '0.5rem', backgroundColor: scBookingMessage.type === 'success' ? '#dcfce7' : '#fee2e2', color: scBookingMessage.type === 'success' ? '#166534' : '#991b1b', fontWeight: 600 }}>
                                                            {scBookingMessage.text}
                                                        </div>
                                                    )}

                                                    <form onSubmit={handleScBookingSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                                        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                                                            <div style={{ flex: '1 1 200px' }}>
                                                                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', fontWeight: 600, color: '#475569' }}>Target Date</label>
                                                                <input type="date" required min={new Date().toISOString().split('T')[0]} value={scBookingForm.preferredDate} onChange={e => setScBookingForm(f => ({ ...f, preferredDate: e.target.value }))} style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', boxSizing: 'border-box', color: '#1e293b' }} />
                                                            </div>
                                                            <div style={{ flex: '1 1 200px' }}>
                                                                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', fontWeight: 600, color: '#475569' }}>Category</label>
                                                                <select required value={scBookingForm.jobType} onChange={e => setScBookingForm(f => ({ ...f, jobType: e.target.value }))} style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', boxSizing: 'border-box', color: '#1e293b' }}>
                                                                    <option value="General Maintenance">General Maintenance</option>
                                                                    <option value="Repair/Diagnostics">Repair/Diagnostics</option>
                                                                    <option value="Body & Paint">Body & Paint</option>
                                                                    <option value="Tire & Alignment">Tire & Alignment</option>
                                                                </select>
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', fontWeight: 600, color: '#475569' }}>Service Description</label>
                                                            <textarea required rows={3} placeholder="Specific issues or parts requested for this appointment..." value={scBookingForm.description} onChange={e => setScBookingForm(f => ({ ...f, description: e.target.value }))} style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', boxSizing: 'border-box', resize: 'vertical', color: '#1e293b' }} />
                                                        </div>
                                                        <div style={{ textAlign: 'right', marginTop: '0.5rem' }}>
                                                            <button type="submit" disabled={scBookingSubmitting || !vehicleInfo?.customerId?._id} style={{ padding: '0.75rem 2rem', borderRadius: '0.5rem', background: '#10b981', color: 'white', border: 'none', fontWeight: 700, cursor: scBookingSubmitting || !vehicleInfo?.customerId?._id ? 'not-allowed' : 'pointer' }}>
                                                                {scBookingSubmitting ? 'Securing Request...' : 'Confirm Appointment'}
                                                            </button>
                                                        </div>
                                                    </form>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {showHistory && (
                                    <div className="animate-fade-in">
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                                            <History size={20} color="#64748b" />
                                            <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Maintenance Timeline</h3>
                                        </div>
                                        {history.length === 0 ? (
                                            <div style={{ textAlign: 'center', padding: '3.5rem', color: '#94a3b8', background: '#f8fafc', borderRadius: '1rem', border: '1px dashed #e2e8f0' }}>No previous service logs found for this blockchain ID.</div>
                                        ) : (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                                                {history.map((job, idx) => (
                                                    <div key={idx} style={{ padding: '1.5rem', backgroundColor: 'white', border: '1px solid #f1f5f9', borderRadius: '1rem', position: 'relative' }}>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--primary-color)' }}></div>
                                                                <span style={{ fontWeight: 800, fontSize: '1rem', color: '#1e293b' }}>{new Date(job.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                                                            </div>
                                                            <div style={{ color: 'var(--primary-color)', fontWeight: 900, fontSize: '1.1rem' }}>LKR {Number(job.amount).toLocaleString()}</div>
                                                        </div>
                                                        <div style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: 600, marginLeft: '1.25rem', marginBottom: '0.5rem' }}>{job.centerId?.name}</div>
                                                        <div style={{ fontSize: '0.95rem', color: '#475569', marginLeft: '1.25rem', lineHeight: '1.5' }}>{job.jobDescription}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}

        </div>
    );
};

export default ServiceCenterDashboard;
