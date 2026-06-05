import React, { useState, useEffect } from 'react';
import { Mail, User, Clock, CheckCircle, Send, Plus, Search, Building2, UserCheck, MessageSquare, Trash2 } from 'lucide-react';
import { getComplaints, markComplaintAsRead, sendComplaint, getCustomers, getServiceCenters, deleteComplaint } from '../utils/storage';

const AdminInbox = () => {
    // ... rest of the state ...
    const [complaints, setComplaints] = useState([]);
    const [selected, setSelected] = useState(null);
    const [loading, setLoading] = useState(false);
    
    // Compose & Reply State
    const [showCompose, setShowCompose] = useState(false);
    const [recipientType, setRecipientType] = useState('customer'); // 'customer' | 'service-center'
    const [recipients, setRecipients] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedRecipient, setSelectedRecipient] = useState(null);
    const [messageDraft, setMessageDraft] = useState({ subject: '', message: '' });
    const [sending, setSending] = useState(false);
    const [isReply, setIsReply] = useState(false);

    const fetchMails = async () => {
        setLoading(true);
        try {
            const data = await getComplaints();
            setComplaints(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchRecipients = async () => {
        try {
            if (recipientType === 'customer') {
                const data = await getCustomers();
                setRecipients(data);
            } else {
                const data = await getServiceCenters();
                setRecipients(data);
            }
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        fetchMails();
    }, []);

    useEffect(() => {
        if (showCompose) fetchRecipients();
    }, [showCompose, recipientType]);

    const handleSelect = async (mail) => {
        setSelected(mail);
        if (!mail.read) {
            try {
                await markComplaintAsRead(mail._id || mail.id);
                setComplaints(prev => prev.map(c =>
                    (c._id === mail._id || c.id === mail.id) ? { ...c, read: true } : c
                ));
                // Notify layout to update unread badge
                window.dispatchEvent(new Event('messageRead'));
            } catch (err) {
                console.error(err);
            }
        }
    };

    const handleDelete = async (e, id) => {
        e.stopPropagation();
        if (window.confirm('Are you sure you want to delete this message?')) {
            try {
                await deleteComplaint(id);
                setComplaints(prev => prev.filter(c => (c._id || c.id) !== id));
                if (selected && (selected._id === id || selected.id === id)) {
                    setSelected(null);
                }
                // Notify layout to update unread badge
                window.dispatchEvent(new Event('messageRead'));
            } catch (err) {
                console.error(err);
                alert('Failed to delete message');
            }
        }
    };

    const handleSend = async (e) => {
        e.preventDefault();
        if (!selectedRecipient || !messageDraft.subject || !messageDraft.message) return;

        setSending(true);
        try {
            await sendComplaint({
                senderId: 'admin',
                senderName: 'System Administrator',
                senderRole: 'admin',
                recipientId: selectedRecipient._id,
                recipientRole: recipientType,
                recipientName: selectedRecipient.fullName || selectedRecipient.name || 'Unknown',
                subject: messageDraft.subject,
                message: messageDraft.message,
                date: new Date().toISOString()
            });
            
            setShowCompose(false);
            setMessageDraft({ subject: '', message: '' });
            setSelectedRecipient(null);
            setIsReply(false);
            alert('Message sent successfully!');
            fetchMails();
        } catch (err) {
            alert('Failed to send message: ' + err.message);
        } finally {
            setSending(false);
        }
    };

    const startReply = () => {
        if (!selected) return;
        setIsReply(true);
        if (selected.senderRole === 'admin') {
            setRecipientType(selected.recipientRole || 'customer');
            setSelectedRecipient({ _id: selected.recipientId, fullName: selected.recipientName, name: selected.recipientName });
            setMessageDraft({ 
                subject: `Re: ${selected.subject}`, 
                message: `\n\n--- Original Message ---\nTo: ${selected.recipientName || 'Unknown'}\nDate: ${new Date(selected.date).toLocaleString()}\n\n${selected.message}` 
            });
        } else {
            setRecipientType(selected.senderRole || 'customer');
            setSelectedRecipient({ _id: selected.senderId, fullName: selected.senderName, name: selected.senderName });
            setMessageDraft({ 
                subject: `Re: ${selected.subject}`, 
                message: `\n\n--- Original Message ---\nFrom: ${selected.senderName}\nDate: ${new Date(selected.date).toLocaleString()}\n\n${selected.message}` 
            });
        }
        setShowCompose(true);
    };

    const filteredRecipients = recipients.filter(r => 
        (r.fullName || r.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.nicNumber || r.brNumber || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="animate-fade-in" style={{ height: 'calc(100vh - 8rem)' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1.5rem' }}>
                <button 
                    onClick={() => { setIsReply(false); setShowCompose(true); setMessageDraft({subject:'', message:''}); setSelectedRecipient(null); }} 
                    className="btn btn-primary" 
                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.5rem' }}
                >
                    <Plus size={18} /> Compose New Message
                </button>
            </div>
            <div className="card" style={{ height: '90%', display: 'flex', padding: 0, overflow: 'hidden' }}>
                {/* List Column */}
                <div style={{ width: '350px', borderRight: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', backgroundColor: '#f8fafc' }}>
                    <div style={{ padding: '1rem', borderBottom: '1px solid #e2e8f0', fontWeight: 600, color: '#64748b' }}>
                        Messages ({complaints.length})
                    </div>
                    <div style={{ overflowY: 'auto', flex: 1 }}>
                        {loading && <div style={{ padding: '1rem' }}>Loading...</div>}
                        {!loading && complaints.length === 0 && <div style={{ padding: '1rem', color: '#94a3b8' }}>No messages.</div>}
                        {complaints.map(mail => (
                            <div
                                key={mail._id || mail.id}
                                onClick={() => handleSelect(mail)}
                                style={{
                                    padding: '1rem',
                                    borderBottom: '1px solid #e2e8f0',
                                    cursor: 'pointer',
                                    backgroundColor: selected?._id === mail._id ? 'white' : (mail.read ? '#f8fafc' : '#eff6ff'),
                                    borderLeft: selected?._id === mail._id ? '4px solid var(--primary-color)' : '4px solid transparent',
                                    transition: 'all 0.2s'
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                                    <span style={{ fontWeight: mail.read ? 600 : 700, color: '#334155', fontSize: '0.9rem' }}>
                                        {mail.senderRole === 'admin' ? `To: ${mail.recipientName || 'Unknown'}` : (mail.senderName || 'Unknown')}
                                    </span>
                                    {!mail.read && <span style={{ width: '8px', height: '8px', backgroundColor: 'var(--primary-color)', borderRadius: '50%' }}></span>}
                                </div>
                                <div style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '0.25rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {mail.subject}
                                </div>
                                <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                                    {new Date(mail.date).toLocaleDateString()}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Content Column */}
                <div style={{ flex: 1, padding: '2rem', overflowY: 'auto', backgroundColor: 'white' }}>
                    {selected ? (
                        <div className="animate-fade-in">
                            <div style={{ marginBottom: '2rem', paddingBottom: '1rem', borderBottom: '1px solid #e2e8f0' }}>
                                <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#1e293b' }}>{selected.subject}</h3>
                                <div style={{ display: 'flex', gap: '2rem', color: '#64748b', fontSize: '0.9rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <User size={16} />
                                        {selected.senderRole === 'admin' ? (
                                            <span>To: <strong style={{ color: '#334155' }}>{selected.recipientName || 'Unknown'}</strong> <span style={{ padding: '0.1rem 0.4rem', backgroundColor: '#e2e8f0', borderRadius: '4px', fontSize: '0.75rem' }}>{selected.recipientRole}</span></span>
                                        ) : (
                                            <span>From: <strong style={{ color: '#334155' }}>{selected.senderName}</strong> <span style={{ padding: '0.1rem 0.4rem', backgroundColor: '#e2e8f0', borderRadius: '4px', fontSize: '0.75rem' }}>{selected.senderRole}</span></span>
                                        )}
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <Clock size={16} />
                                        <span>{new Date(selected.date).toLocaleString()}</span>
                                    </div>
                                </div>
                            </div>
                            <div style={{ lineHeight: '1.6', color: '#334155', whiteSpace: 'pre-wrap' }}>
                                {selected.message}
                            </div>
                            
                            <div style={{ marginTop: '2.5rem', paddingTop: '1.5rem', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '1rem', alignItems: 'center' }}>
                                <button 
                                    onClick={(e) => handleDelete(e, selected._id || selected.id)}
                                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
                                    title="Delete Message"
                                >
                                    <Trash2 size={20} />
                                </button>
                                <button onClick={startReply} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <Send size={18} /> {selected.senderRole === 'admin' ? `Message ${selected.recipientName || 'User'} Again` : `Reply to ${selected.senderName}`}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                            <Mail size={48} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                            <p>Select a message to read</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Compose Modal */}
            {showCompose && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000, backdropFilter: 'blur(4px)' }}>
                    <div className="card animate-fade-in" style={{ width: '90%', maxWidth: '700px', maxHeight: '90vh', overflowY: 'auto', padding: '2rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                {isReply ? <MessageSquare size={24} color="var(--primary-color)" /> : <Plus size={24} color="var(--primary-color)" />}
                                {isReply ? 'Reply to Message' : 'Compose New Message'}
                            </h3>
                            <button onClick={() => setShowCompose(false)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}><X size={24} /></button>
                        </div>

                        <form onSubmit={handleSend}>
                            {!isReply && (
                                <div style={{ marginBottom: '1.5rem' }}>
                                    <label className="form-label">Recipient Type</label>
                                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                                        <button 
                                            type="button" 
                                            className={`btn ${recipientType === 'customer' ? 'btn-primary' : 'btn-outline'}`} 
                                            onClick={() => { setRecipientType('customer'); setSelectedRecipient(null); }}
                                            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                                        >
                                            <UserCheck size={18} /> Vehicle Owners
                                        </button>
                                        <button 
                                            type="button" 
                                            className={`btn ${recipientType === 'service-center' ? 'btn-primary' : 'btn-outline'}`} 
                                            onClick={() => { setRecipientType('service-center'); setSelectedRecipient(null); }}
                                            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                                        >
                                            <Building2 size={18} /> Service Centers
                                        </button>
                                    </div>

                                    <div style={{ position: 'relative' }}>
                                        <input 
                                            type="text" 
                                            className="form-input" 
                                            placeholder={`Search ${recipientType === 'customer' ? 'Owner by Name/NIC' : 'Center by Name/BR'}...`} 
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            style={{ paddingLeft: '2.5rem' }}
                                        />
                                        <Search size={18} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                                    </div>

                                    {searchQuery && (
                                        <div style={{ marginTop: '0.5rem', maxHeight: '150px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                                            {filteredRecipients.map(r => (
                                                <div 
                                                    key={r._id} 
                                                    onClick={() => { setSelectedRecipient(r); setSearchQuery(''); }}
                                                    style={{ padding: '0.75rem 1rem', cursor: 'pointer', borderBottom: '1px solid #f1f5f9', backgroundColor: selectedRecipient?._id === r._id ? '#f0f9ff' : 'white' }}
                                                >
                                                    <div style={{ fontWeight: 600 }}>{r.fullName || r.name}</div>
                                                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{r.nicNumber || r.brNumber}</div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {selectedRecipient && (
                                <div style={{ padding: '0.75rem 1rem', backgroundColor: '#f0fdf4', color: '#166534', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <CheckCircle size={16} /> To: <strong>{selectedRecipient.fullName || selectedRecipient.name}</strong>
                                </div>
                            )}

                            <div className="form-group">
                                <label className="form-label">Subject</label>
                                <input 
                                    className="form-input" 
                                    value={messageDraft.subject} 
                                    onChange={e => setMessageDraft({...messageDraft, subject: e.target.value})} 
                                    required 
                                    placeholder="Enter message subject"
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Message Content</label>
                                <textarea 
                                    className="form-input" 
                                    rows="8" 
                                    value={messageDraft.message} 
                                    onChange={e => setMessageDraft({...messageDraft, message: e.target.value})} 
                                    required 
                                    placeholder="Type your message here..."
                                />
                            </div>

                            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '1rem', marginTop: '1rem' }} disabled={sending || !selectedRecipient}>
                                {sending ? 'Sending...' : (isReply ? 'Send Reply' : 'Send Message')}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminInbox;
