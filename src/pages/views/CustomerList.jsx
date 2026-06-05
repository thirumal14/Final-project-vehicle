import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCustomers, deleteCustomer } from '../../utils/storage';
import { ArrowLeft, Home } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';

const CustomerList = () => {
    const navigate = useNavigate();
    const [customers, setCustomers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchCustomers = async () => {
            try {
                const data = await getCustomers();
                setCustomers(data);
            } catch (err) {
                setError(err.message);
            }
        };
        fetchCustomers();
    }, []);

    const handleDelete = async (customerId) => {
        if (window.confirm('Are you sure you want to delete this customer?')) {
            try {
                await deleteCustomer(customerId);
                // Refresh list
                const data = await getCustomers();
                setCustomers(data);
                alert('Customer deleted successfully');
            } catch (err) {
                console.error('Frontend deletion error:', err);
                alert(`Failed to delete customer: ${err.message}`);
            }
        }
    };


    const filteredCustomers = customers.filter(c => {
        const query = searchTerm.toLowerCase();
        const nicValue = (c.nicNumber || c['NIC Number'] || c.nic_number || c.nic || '').toString().toLowerCase();
        const vehicleValue = (c['Vehicle Number (Plate)'] || c.vehicle_number_plate || c.vehicleNumber || '').toString().toLowerCase();
        const nameValue = (c.fullName || c['Full Name'] || c.full_name || c.name || '').toString().toLowerCase();

        return nicValue.includes(query) || vehicleValue.includes(query) || nameValue.includes(query);
    });


    // Navigate to vehicle history
    const viewHistory = (customer) => {
        const id = customer._id;
        navigate(`/history/${id}`);
    };

    return (
        <AdminLayout>
            <div className="animate-fade-in">
            <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button onClick={() => navigate(-1)} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <ArrowLeft size={18} /> Back
                    </button>
                    <button onClick={() => navigate('/')} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Home size={18} /> Main Menu
                    </button>
                </div>
                <button onClick={() => navigate('/register/customer')} className="btn btn-primary">+ New Customer</button>
            </div>

            {error && <div style={{ backgroundColor: '#fee2e2', color: '#dc2626', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div><strong>Error:</strong> {error}</div>
                <button onClick={() => window.location.reload()} className="btn btn-outline" style={{ scale: '0.8' }}>Retry</button>
            </div>}

            <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
                <input
                    type="text"
                    placeholder="Search by NIC, Name, or Plate..."
                    className="form-input"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ maxWidth: '400px' }}
                />
            </div>

            <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
                        <thead style={{ backgroundColor: '#F1F5F9' }}>
                            <tr>
                                <th style={thStyle}>Name</th>
                                <th style={thStyle}>NIC</th>
                                <th style={thStyle}>Phone</th>
                                <th style={thStyle}>Vehicles</th>
                                <th style={thStyle}>City/Address</th>
                                <th style={thStyle}>Credentials</th>
                                <th style={thStyle}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredCustomers.length === 0 ? (
                                <tr>
                                    <td colSpan="7" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                                        {searchTerm ? 'No customers found matching this NIC.' : 'No customers registered yet.'}
                                    </td>
                                </tr>
                            ) : (
                                filteredCustomers.map((c, i) => (
                                    <tr key={i} style={{ borderBottom: '1px solid #E2E8F0' }}>
                                        <td style={tdStyle}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                <div style={{ width: '32px', height: '32px', borderRadius: '50%', overflow: 'hidden', border: '1px solid #E2E8F0', flexShrink: 0, backgroundColor: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                    {c.profilePhoto ? (
                                                        <img src={c.profilePhoto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                    ) : (
                                                        <div style={{ fontSize: '0.6rem', color: '#64748B', fontWeight: 800 }}>{c.fullName?.charAt(0) || '?'}</div>
                                                    )}
                                                </div>
                                                {c.fullName || c['Full Name'] || c.full_name || c.name}
                                            </div>
                                        </td>
                                        <td style={tdStyle}>{c.nicNumber || c['NIC Number'] || c.nic_number || c.nic}</td>
                                        <td style={tdStyle}>{c['Telephone Number'] || c.telephone_number || c.phone}</td>
                                        <td style={tdStyle}>
                                            <span style={{ backgroundColor: '#DBEAFE', color: '#1E40AF', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.85rem', fontWeight: 600 }}>
                                                {c.vehicleCount || 0} Vehicle(s)
                                            </span>
                                        </td>
                                        <td style={tdStyle}>{c['Address'] || c.address}</td>
                                        <td style={tdStyle}>
                                            <div style={{ fontSize: '0.85rem' }}>
                                                <div><strong>U:</strong> {c.username || '-'}</div>
                                                <div><strong>P:</strong> {c.password || '-'}</div>
                                            </div>
                                        </td>
                                        <td style={tdStyle}>
                                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                <button onClick={() => viewHistory(c)} className="btn btn-outline" style={{ padding: '0.3rem 0.8rem', fontSize: '0.85rem' }}>
                                                    History / Fleet
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(c._id || c.id)}
                                                    className="btn"
                                                    style={{
                                                        padding: '0.3rem 0.8rem',
                                                        fontSize: '0.85rem',
                                                        backgroundColor: '#fee2e2',
                                                        color: '#dc2626',
                                                        border: '1px solid #fecaca'
                                                    }}
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))

                            )}
                        </tbody>
                    </table>

                </div>
            </div>
            </div>
        </AdminLayout>
    );
};

const thStyle = {
    textAlign: 'left',
    padding: '1rem',
    fontSize: '0.875rem',
    fontWeight: 600,
    color: 'var(--text-secondary)',
    borderBottom: '1px solid #E2E8F0'
};

const tdStyle = {
    padding: '1rem',
    color: 'var(--text-primary)',
    verticalAlign: 'middle'
};

export default CustomerList;
