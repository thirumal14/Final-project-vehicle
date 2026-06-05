
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL, transferVehicle, saveCustomer } from '../../utils/storage';
import AdminLayout from '../../components/AdminLayout';

const OwnershipTransfer = () => {
    const navigate = useNavigate();
    // Vehicle Search State
    const [searchPlate, setSearchPlate] = useState('');
    const [vehicle, setVehicle] = useState(null);
    const [loading, setLoading] = useState(false);

    // Transfer Mode State
    const [transferMode, setTransferMode] = useState('existing'); // 'existing' or 'new'

    // Existing Customer Logic
    const [customerSearchTerm, setCustomerSearchTerm] = useState('');
    const [foundCustomers, setFoundCustomers] = useState([]);
    const [selectedCustomer, setSelectedCustomer] = useState(null);

    // New Customer Logic
    const [newCustomerForm, setNewCustomerForm] = useState({
        name: '', nic: '', phone: '', address: '', dob: '', tin: '', profilePhoto: ''
    });

    // General State
    const [notes, setNotes] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(null); // Object with details if success

    // Search Vehicle
    const handleSearchVehicle = async (e) => {
        e.preventDefault();
        setError('');
        setVehicle(null);
        setLoading(true);
        setSuccess(null);
        setSelectedCustomer(null);

        try {
            const response = await fetch(`${API_URL}/vehicles/plate/${searchPlate.trim()}`);
            if (response.ok) {
                const data = await response.json();
                setVehicle(data);
            } else {
                setError('Vehicle not found with this plate number.');
            }
        } catch (err) {
            setError('Error searching for vehicle.');
        } finally {
            setLoading(false);
        }
    };

    // Search Existing Customer
    const handleSearchCustomer = async () => {
        if (!customerSearchTerm.trim()) return;
        setLoading(true);
        try {
            const response = await fetch(`${API_URL}/customers`); // Fetch all then filter client-side for simplicity
            if (response.ok) {
                const allCustomers = await response.json();
                const term = customerSearchTerm.toLowerCase();
                const results = allCustomers.filter(c =>
                    (c.nicNumber && c.nicNumber.toLowerCase().includes(term)) ||
                    (c.fullName && c.fullName.toLowerCase().includes(term))
                ).slice(0, 5); // Limit to 5
                setFoundCustomers(results);
                if (results.length === 0) setError('No customers found matching that criteria.');
                else setError('');
            }
        } catch (err) {
            setError('Failed to search customers.');
        } finally {
            setLoading(false);
        }
    };

    // Handle Transfer (Existing)
    const handleTransferExisting = async () => {
        if (!selectedCustomer) {
            setError('Please select a customer first.');
            return;
        }
        if (selectedCustomer._id === vehicle.customerId?._id) {
            setError('New owner cannot be the same as the current owner.');
            return;
        }

        try {
            setLoading(true);
            await transferVehicle(vehicle._id, selectedCustomer._id, notes);
            setSuccess({ type: 'transfer', customerName: selectedCustomer.fullName });
            setVehicle(null);
            setSearchPlate('');
            setNotes('');
        } catch (err) {
            setError(err.message || 'Transfer failed.');
        } finally {
            setLoading(false);
        }
    };

    // Handle Register & Transfer (New)
    const handleRegisterAndTransfer = async (e) => {
        e.preventDefault();
        setError('');

        // Basic Validation
        if (!newCustomerForm.name || !newCustomerForm.nic || !newCustomerForm.phone || !newCustomerForm.dob || !newCustomerForm.address) {
            setError('Please fill in all required fields (Name, NIC, Phone, DOB, and Address).');
            return;
        }

        try {
            setLoading(true);

            // Auto-generate credentials (matching CustomerForm.jsx logic)
            const firstLetter = (newCustomerForm.name || 'U').charAt(0).toUpperCase();
            let password = 'User@123';
            if (newCustomerForm.dob) {
                const [yyyy, mm, dd] = newCustomerForm.dob.split('-');
                password = `${firstLetter}${dd}${mm}${yyyy}`;
            }
            const username = newCustomerForm.nic;

            const customerData = {
                ...newCustomerForm,
                username,
                password
            };

            // 1. Create Customer (without vehicle)
            const savedCustomer = await saveCustomer(customerData);

            // 2. Transfer Vehicle
            await transferVehicle(vehicle._id, savedCustomer._id, notes || 'Initial setup via Transfer');

            setSuccess({
                type: 'register',
                customerName: savedCustomer.fullName || savedCustomer.name,
                username,
                password
            });

            // Reset
            setVehicle(null);
            setSearchPlate('');
            setNotes('');
            setNewCustomerForm({ name: '', nic: '', phone: '', address: '', dob: '', tin: '', profilePhoto: '' });

        } catch (err) {
            console.error(err);
            setError(err.message || 'Registration and Transfer failed.');
        } finally {
            setLoading(false);
        }
    };

    const handlePhotoUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onloadend = () => {
            setNewCustomerForm(prev => ({ ...prev, profilePhoto: reader.result }));
        };
        reader.readAsDataURL(file);
    };

    return (
        <AdminLayout>
            <div className="animate-fade-in">
            <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button onClick={() => navigate('/')} className="btn btn-outline">← Back to Dashboard</button>
                </div>
            </div>

            <div className="card" style={{ maxWidth: '900px', margin: '0 auto' }}>
                {/* 1. Search Vehicle Section */}
                <div style={{ marginBottom: '2rem', borderBottom: '1px solid #E2E8F0', paddingBottom: '2rem' }}>
                    <h3 style={{ marginBottom: '1rem', color: '#64748B' }}>Step 1: Locate Vehicle</h3>
                    <form onSubmit={handleSearchVehicle} style={{ display: 'flex', gap: '1rem' }}>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Enter Vehicle Plate Number (e.g., CBO 7387)"
                            value={searchPlate}
                            onChange={(e) => setSearchPlate(e.target.value)}
                            required
                        />
                        <button type="submit" className="btn btn-primary" disabled={loading}>
                            {loading ? 'Searching...' : 'Search'}
                        </button>
                    </form>
                </div>

                {error && <div className="form-error" style={{ marginBottom: '1rem', padding: '1rem', backgroundColor: '#fee2e2', borderRadius: '8px' }}>{error}</div>}

                {/* Success Message */}
                {success && (
                    <div style={{ marginBottom: '2rem', padding: '1.5rem', backgroundColor: '#dcfce7', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                        <h3 style={{ color: '#166534', marginBottom: '0.5rem' }}>✅ Transfer Successful!</h3>
                        <p style={{ color: '#15803d' }}>
                            Vehicle has been successfully transferred to <strong>{success.customerName}</strong>.
                        </p>
                        {success.type === 'register' && (
                            <div style={{ marginTop: '1rem', padding: '1rem', backgroundColor: 'white', borderRadius: '6px', border: '1px dashed #166534' }}>
                                <h4 style={{ color: '#166534', marginBottom: '0.5rem' }}>🆕 New Customer Credentials:</h4>
                                <p><strong>Username:</strong> {success.username}</p>
                                <p><strong>Password:</strong> {success.password}</p>
                                <p style={{ fontSize: '0.85rem', color: '#64748B', marginTop: '0.5rem' }}>Please share these details with the customer securely.</p>
                            </div>
                        )}
                        <button onClick={() => setSuccess(null)} className="btn btn-outline" style={{ marginTop: '1rem' }}>Start New Transfer</button>
                    </div>
                )}

                {/* 2. Transfer Process (Only if vehicle loaded) */}
                {vehicle && !success && (
                    <div className="animate-fade-in">
                        {/* Vehicle Info */}
                        <div style={{ padding: '1.5rem', backgroundColor: '#F8FAFC', borderRadius: '8px', marginBottom: '2rem', border: '1px solid #E2E8F0' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(150px, 1fr) 2fr', gap: '0.5rem' }}>
                                <span style={{ color: '#64748B' }}>Vehicle:</span>
                                <strong>{vehicle.make} {vehicle.model} ({vehicle.manufactureYear})</strong>

                                <span style={{ color: '#64748B' }}>Plate No:</span>
                                <strong>{vehicle.plateNumber}</strong>

                                <span style={{ color: '#64748B' }}>Current Owner:</span>
                                <strong>{vehicle.customerId?.fullName || 'Unknown'}</strong>

                                <span style={{ color: '#64748B' }}>NIC:</span>
                                <span>{vehicle.customerId?.nicNumber || '-'}</span>
                            </div>
                        </div>

                        <h3 style={{ marginBottom: '1rem', color: '#64748B' }}>Step 2: select New Owner</h3>

                        {/* Tabs */}
                        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
                            <button
                                className={`btn ${transferMode === 'existing' ? 'btn-primary' : 'btn-outline'}`}
                                onClick={() => setTransferMode('existing')}
                                style={{ flex: 1 }}
                            >
                                Existing Customer
                            </button>
                            <button
                                className={`btn ${transferMode === 'new' ? 'btn-primary' : 'btn-outline'}`}
                                onClick={() => setTransferMode('new')}
                                style={{ flex: 1 }}
                            >
                                Register New Customer
                            </button>
                        </div>

                        {/* Existing Customer Flow */}
                        {transferMode === 'existing' && (
                            <div className="animate-fade-in" style={{ padding: '1.5rem', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
                                <label className="form-label">Find Customer (By Name or NIC)</label>
                                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                                    <input
                                        className="form-input"
                                        value={customerSearchTerm}
                                        onChange={(e) => setCustomerSearchTerm(e.target.value)}
                                        placeholder="Type name or NIC..."
                                    />
                                    <button onClick={handleSearchCustomer} className="btn btn-secondary">Find</button>
                                </div>

                                {foundCustomers.length > 0 && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
                                        {foundCustomers.map(c => (
                                            <div
                                                key={c._id}
                                                onClick={() => setSelectedCustomer(c)}
                                                style={{
                                                    padding: '1rem',
                                                    border: selectedCustomer?._id === c._id ? '2px solid var(--primary-color)' : '1px solid #E2E8F0',
                                                    borderRadius: '6px',
                                                    cursor: 'pointer',
                                                    backgroundColor: selectedCustomer?._id === c._id ? '#F0F9FF' : 'white'
                                                }}
                                            >
                                                <div style={{ fontWeight: 'bold' }}>{c.fullName}</div>
                                                <div style={{ fontSize: '0.9rem', color: '#64748B' }}>NIC: {c.nicNumber} | Phone: {c.telephoneNumber || c.phone}</div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <label className="form-label">Transfer Notes</label>
                                <textarea className="form-input" rows="2" value={notes} onChange={(e) => setNotes(e.target.value)} style={{ marginBottom: '1rem' }} />

                                <button
                                    onClick={handleTransferExisting}
                                    className="btn btn-primary"
                                    style={{ width: '100%' }}
                                    disabled={!selectedCustomer}
                                >
                                    Confirm Transfer to {selectedCustomer?.fullName || 'Selected Customer'}
                                </button>
                            </div>
                        )}

                        {/* New Customer Flow */}
                        {transferMode === 'new' && (
                            <form onSubmit={handleRegisterAndTransfer} className="animate-fade-in" style={{ padding: '1.5rem', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '1.5rem', gap: '0.5rem' }}>
                                    <div style={{ position: 'relative', width: '80px', height: '80px', borderRadius: '50%', overflow: 'hidden', border: '2px dashed #CBD5E1', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8FAFC' }}>
                                        {newCustomerForm.profilePhoto ? (
                                            <img src={newCustomerForm.profilePhoto} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        ) : (
                                            <div style={{ textAlign: 'center', color: '#64748B' }}>
                                                <span style={{ fontSize: '0.6rem', fontWeight: 600 }}>PHOTO</span>
                                            </div>
                                        )}
                                        <input 
                                            type="file" 
                                            accept="image/*" 
                                            onChange={handlePhotoUpload} 
                                            style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                                        />
                                    </div>
                                    <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Add Profile Photo</span>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    <div className="form-group">
                                        <label className="form-label">Full Name *</label>
                                        <input className="form-input" value={newCustomerForm.name} onChange={e => setNewCustomerForm({ ...newCustomerForm, name: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">NIC Number *</label>
                                        <input className="form-input" value={newCustomerForm.nic} onChange={e => setNewCustomerForm({ ...newCustomerForm, nic: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Phone *</label>
                                        <input className="form-input" placeholder="e.g. 0767267558" value={newCustomerForm.phone} onChange={e => setNewCustomerForm({ ...newCustomerForm, phone: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Date of Birth *</label>
                                        <input type="date" className="form-input" value={newCustomerForm.dob} onChange={e => setNewCustomerForm({ ...newCustomerForm, dob: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">TIN Number</label>
                                        <input className="form-input" placeholder="T123456" value={newCustomerForm.tin} onChange={e => setNewCustomerForm({ ...newCustomerForm, tin: e.target.value })} />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Address *</label>
                                        <input className="form-input" placeholder="City, Street" value={newCustomerForm.address} onChange={e => setNewCustomerForm({ ...newCustomerForm, address: e.target.value })} required />
                                    </div>
                                </div>

                                <div className="form-group" style={{ marginTop: '1rem' }}>
                                    <label className="form-label">Transfer Notes</label>
                                    <textarea 
                                        className="form-input" 
                                        rows="2" 
                                        value={notes} 
                                        onChange={(e) => setNotes(e.target.value)} 
                                        placeholder="Reason for transfer, condition notes, etc."
                                        style={{ marginBottom: '1rem' }} 
                                    />
                                </div>

                                 <div style={{ backgroundColor: '#F0F9FF', padding: '1rem', borderRadius: '10px', marginBottom: '1.5rem', fontSize: '0.9rem', border: '1px solid #BAE6FD', color: '#0369A1' }}>
                                    <div style={{ fontWeight: 800, marginBottom: '0.4rem', textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.05em' }}>Security Credentials</div>
                                    <div style={{ display: 'flex', gap: '1.5rem' }}>
                                        <div><strong>Username:</strong> [NIC Number]</div>
                                        <div><strong>Password:</strong> {newCustomerForm.name && newCustomerForm.dob ? `${newCustomerForm.name.charAt(0).toUpperCase()}${newCustomerForm.dob.split('-')[2]}${newCustomerForm.dob.split('-')[1]}${newCustomerForm.dob.split('-')[0]}` : '[Initial + DOB]'}</div>
                                    </div>
                                    <p style={{ marginTop: '0.5rem', fontSize: '0.8rem', opacity: 0.8 }}>Credentials will be generated automatically based on the profile data.</p>
                                </div>
                                <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
                                    {loading ? 'Processing...' : 'Create Customer & Transfer Vehicle'}
                                </button>
                            </form>
                        )}

                        {/* History Table */}
                        {vehicle.ownershipHistory && vehicle.ownershipHistory.length > 0 && (
                            <div style={{ marginTop: '3.5rem', animation: 'slideUp 0.5s ease-out' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
                                    <div style={{ width: '4px', height: '24px', background: 'var(--primary-color)', borderRadius: '2px' }}></div>
                                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1E293B', margin: 0 }}>Ownership Ledger</h3>
                                </div>
                                <div style={{ overflow: 'hidden', border: '1px solid #E2E8F0', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.95rem' }}>
                                        <thead>
                                            <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                                                <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 700, color: '#475569' }}>Transfer Date</th>
                                                <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 700, color: '#475569' }}>Previous Owner</th>
                                                <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 700, color: '#475569' }}>Transfer Notes</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {[...vehicle.ownershipHistory].reverse().map((history, index) => (
                                                <tr key={index} style={{ borderBottom: index === vehicle.ownershipHistory.length - 1 ? 'none' : '1px solid #F1F5F9', backgroundColor: 'white', transition: 'background 0.2s' }}>
                                                    <td style={{ padding: '1rem', color: '#1E293B', fontWeight: 600 }}>
                                                        {new Date(history.transferDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                                                    </td>
                                                    <td style={{ padding: '1rem' }}>
                                                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                            <span style={{ fontWeight: 700, color: 'var(--primary-color)' }}>{history.customerId?.fullName || 'Registry Record'}</span>
                                                            <span style={{ fontSize: '0.8rem', color: '#64748B' }}>NIC: {history.customerId?.nicNumber || 'N/A'}</span>
                                                        </div>
                                                    </td>
                                                    <td style={{ padding: '1rem', color: '#64748B', fontStyle: history.notes ? 'normal' : 'italic' }}>
                                                        {history.notes || 'No notes provided'}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
            </div>
        </AdminLayout>
    );
};

export default OwnershipTransfer;
