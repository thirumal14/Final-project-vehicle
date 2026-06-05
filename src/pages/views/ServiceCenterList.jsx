import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getServiceCenters, deleteServiceCenter } from '../../utils/storage';
import { ArrowLeft, Home } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';

const ServiceCenterList = () => {
    const navigate = useNavigate();
    const [centers, setCenters] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchCenters();
    }, []);

    const fetchCenters = async () => {
        const data = await getServiceCenters();
        setCenters(data);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this service center?')) {
            try {
                await deleteServiceCenter(id);
                fetchCenters();
                alert('Service center deleted successfully');
            } catch (err) {
                console.error(err);
                alert('Failed to delete service center');
            }
        }
    };

    const filteredCenters = centers.filter(center =>
        (center['Business Registration (BR) Number'] || center.br_number || center.brNumber || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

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
                <button onClick={() => navigate('/register/service-center')} className="btn btn-primary">+ New Center</button>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
                <input
                    type="text"
                    placeholder="Search by BR Number..."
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
                                <th style={thStyle}>Center Name</th>
                                <th style={thStyle}>Owner Name</th>
                                <th style={thStyle}>BR Number</th>
                                <th style={thStyle}>Type</th>
                                <th style={thStyle}>TIN</th>
                                <th style={thStyle}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredCenters.length === 0 ? (
                                <tr>
                                    <td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                                        {searchTerm ? 'No service centers found matching this BR number.' : 'No service centers registered yet.'}
                                    </td>
                                </tr>
                            ) : (
                                filteredCenters.map((center, i) => (
                                    <tr key={i} style={{ borderBottom: '1px solid #E2E8F0' }}>
                                        <td style={tdStyle}>{center.name || center['Name of Service Station / Shop'] || center.center_name || center.centerName}</td>
                                        <td style={tdStyle}>{center['Owner Name'] || center.owner_name || center.ownerName}</td>
                                        <td style={tdStyle}><span style={{ fontFamily: 'monospace' }}>{center['Business Registration (BR) Number'] || center.br_number || center.brNumber}</span></td>
                                        <td style={tdStyle}>
                                            <span style={{
                                                backgroundColor: (center['This business is a Partnership'] || center.is_partnership || center.isPartnership) ? '#F3E8FF' : '#DCFCE7',
                                                color: (center['This business is a Partnership'] || center.is_partnership || center.isPartnership) ? '#6B21A8' : '#166534',
                                                padding: '0.2rem 0.5rem',
                                                borderRadius: '4px',
                                                fontSize: '0.8rem',
                                                fontWeight: 600
                                            }}>
                                                {(center['This business is a Partnership'] || center.is_partnership || center.isPartnership) ? 'Partnership' : 'Sole Proprietor'}
                                            </span>
                                        </td>
                                        <td style={tdStyle}>{center['Owner TIN Number'] || center.tin}</td>
                                        <td style={tdStyle}>
                                            <button 
                                                onClick={() => handleDelete(center._id || center.id)}
                                                className="btn"
                                                style={{ padding: '0.3rem 0.8rem', fontSize: '0.85rem', backgroundColor: '#fee2e2', color: '#dc2626' }}
                                            >
                                                Delete
                                            </button>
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

export default ServiceCenterList;
