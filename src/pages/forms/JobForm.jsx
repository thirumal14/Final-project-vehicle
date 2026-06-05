import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getServiceCenters, saveJob, API_URL } from '../../utils/storage';
import { ArrowLeft, Home } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';

const JobForm = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [vehicles, setVehicles] = useState([]);
    const [centers, setCenters] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [formData, setFormData] = useState({
        customerId: '',
        vehicleId: '',
        centerId: '', // Logic moved to useEffect to be safer
        jobDescription: '',
        odometer: '',
        amount: '',
        date: new Date().toLocaleDateString('en-CA')
    });
    const [parts, setParts] = useState([]);
    const [labors, setLabors] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Safe initialization of centerId
    useEffect(() => {
        if (user?.role === 'service-center' && user?.id) {
            setFormData(prev => ({ ...prev, centerId: user.id }));
        }
    }, [user]);

    useEffect(() => {
        const partsTotal = Array.isArray(parts) ? parts.reduce((sum, part) => sum + (Number(part.amount) || 0), 0) : 0;
        const laborsTotal = Array.isArray(labors) ? labors.reduce((sum, labor) => sum + (Number(labor.amount) || 0), 0) : 0;
        setFormData(prev => ({ ...prev, amount: (partsTotal + laborsTotal).toFixed(2) }));
    }, [parts, labors]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch vehicles from MongoDB API
                const vehicleResponse = await fetch(`${API_URL}/vehicles`);
                if (vehicleResponse.ok) {
                    const vehicleData = await vehicleResponse.json();
                    if (Array.isArray(vehicleData)) {
                        setVehicles(vehicleData);
                    } else {
                        console.error('Vehicle data is not an array:', vehicleData);
                        setVehicles([]);
                    }
                } else {
                    console.error('Failed to fetch vehicles', vehicleResponse.status);
                    setVehicles([]);
                }

                const centerData = await getServiceCenters();
                setCenters(Array.isArray(centerData) ? centerData : []);
            } catch (err) {
                console.error('Error fetching data:', err);
                setError('Failed to fetch initial data from server.');
            }
        };
        fetchData();
    }, []);

    // Initialize with one row if desired, or keep empty. 
    useEffect(() => {
        if (parts.length === 0 && labors.length === 0 && !loading) {
            setParts([{ qty: 1, partNumber: '', description: '', amount: '' }]);
            setLabors([{ description: '', amount: '' }]);
        }
    }, [loading]);

    // Safe Filtering
    const filteredVehicles = Array.isArray(vehicles) ? vehicles.filter(v =>
        (v?.plateNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (v?.customerId?.fullName || '').toLowerCase().includes(searchTerm.toLowerCase())
    ) : [];

    const handleChange = (e) => {
        const { name, value } = e.target;
        if (name === 'vehicleId') {
            const selectedV = vehicles.find(v => v._id === value);
            setFormData({
                ...formData,
                vehicleId: value,
                customerId: selectedV ? selectedV.customerId?._id : ''
            });
        } else {
            setFormData({ ...formData, [name]: value });
        }
    };

    // Parts Handlers
    const handlePartChange = (index, field, value) => {
        const newParts = [...parts];
        if (newParts[index]) {
            newParts[index][field] = value;
            setParts(newParts);
        }
    };

    const addPart = () => {
        setParts([...parts, { qty: 1, partNumber: '', description: '', amount: '' }]);
    };

    const removePart = (index) => {
        const newParts = parts.filter((_, i) => i !== index);
        setParts(newParts);
    };

    // Labor Handlers
    const handleLaborChange = (index, field, value) => {
        const newLabors = [...labors];
        if (newLabors[index]) {
            newLabors[index][field] = value;
            setLabors(newLabors);
        }
    };

    const addLabor = () => {
        setLabors([...labors, { description: '', amount: '' }]);
    };

    const removeLabor = (index) => {
        const newLabors = labors.filter((_, i) => i !== index);
        setLabors(newLabors);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!formData.vehicleId || !formData.centerId) {
            setError('Please select both a vehicle and a service center.');
            return;
        }

        setLoading(true);
        try {
            await saveJob({
                ...formData,
                parts,
                labors
            });
            if (user?.role === 'service-center') {
                navigate('/service-center/dashboard');
            } else {
                navigate('/');
            }
        } catch (err) {
            console.error('Job save error:', err);
            setError(err.message || 'Failed to record job.');
        } finally {
            setLoading(false);
        }
    };

    const content = (
        <div className="animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
            <div style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <button onClick={() => navigate(-1)} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <ArrowLeft size={18} /> Back
                </button>
                <button onClick={() => navigate(user?.role === 'service-center' ? '/service-center/dashboard' : '/')} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Home size={18} /> Main Menu
                </button>
            </div>

            <div className="card">
                {error && <div className="form-error" style={{ marginBottom: '1rem' }}>{error}</div>}
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Search Vehicle (Plate No or Owner Name)</label>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Type plate number or name..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{ marginBottom: '0.5rem' }}
                        />
                        <label className="form-label">Select Vehicle</label>
                        <select name="vehicleId" className="form-input" value={formData.vehicleId} onChange={handleChange} required>
                            <option value="">-- {filteredVehicles.length} vehicles found --</option>
                            {filteredVehicles.map(v => (
                                <option key={v._id} value={v._id}>
                                    {v?.plateNumber || 'N/A'} ({v?.customerName || v?.customerId?.fullName || 'Unknown'}) - {v?.make || ''} {v?.model || ''}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Select Service Center</label>
                        <select
                            name="centerId"
                            className="form-input"
                            value={formData.centerId}
                            onChange={handleChange}
                            required
                            disabled={user?.role === 'service-center'}
                        >
                            <option value="">-- Select Center --</option>
                            {Array.isArray(centers) && centers.map(c => (
                                <option key={c._id} value={c._id}>{c.name || c['Name of Service Station / Shop'] || c.centerName || 'Unknown Center'}</option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Service Date</label>
                        <input type="date" name="date" className="form-input" value={formData.date} onChange={handleChange} required />
                    </div>
                    
                    <div className="form-group">
                        <label className="form-label">Odometer Reading (KM)</label>
                        <input type="number" name="odometer" className="form-input" placeholder="Current mileage (e.g. 12500)" value={formData.odometer} onChange={handleChange} required min="0" />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Job Description</label>
                        <textarea name="jobDescription" className="form-input" value={formData.jobDescription} onChange={handleChange} required rows="2" placeholder="Describe the work done..." />
                    </div>

                    {/* Parts Section */}
                    <div className="form-group">
                        <label className="form-label">Parts / Materials</label>
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', marginBottom: '0.5rem', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ background: '#f1f5f9', textAlign: 'left' }}>
                                        <th style={{ padding: '0.5rem' }}>Qty</th>
                                        <th style={{ padding: '0.5rem' }}>Part No</th>
                                        <th style={{ padding: '0.5rem' }}>Description</th>
                                        <th style={{ padding: '0.5rem' }}>Amount</th>
                                        <th style={{ padding: '0.5rem' }}></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {Array.isArray(parts) && parts.map((part, index) => (
                                        <tr key={index}>
                                            <td style={{ padding: '0.25rem' }}>
                                                <input type="number" className="form-input" value={part.qty} onChange={(e) => handlePartChange(index, 'qty', e.target.value)} required min="1" style={{ width: '60px' }} />
                                            </td>
                                            <td style={{ padding: '0.25rem' }}>
                                                <input type="text" className="form-input" value={part.partNumber} onChange={(e) => handlePartChange(index, 'partNumber', e.target.value)} required />
                                            </td>
                                            <td style={{ padding: '0.25rem' }}>
                                                <input type="text" className="form-input" value={part.description} onChange={(e) => handlePartChange(index, 'description', e.target.value)} required />
                                            </td>
                                            <td style={{ padding: '0.25rem' }}>
                                                <input type="number" className="form-input" value={part.amount} onChange={(e) => handlePartChange(index, 'amount', e.target.value)} required min="0" step="0.01" />
                                            </td>
                                            <td style={{ padding: '0.25rem' }}>
                                                <button type="button" onClick={() => removePart(index)} className="btn btn-outline" style={{ color: 'red', borderColor: 'red', padding: '0.25rem 0.5rem' }}>×</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <button type="button" onClick={addPart} className="btn btn-outline" style={{ fontSize: '0.8rem' }}>+ Add Part</button>
                    </div>

                    {/* Labor Section */}
                    <div className="form-group">
                        <label className="form-label">Labor / Work Done</label>
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', marginBottom: '0.5rem', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ background: '#f1f5f9', textAlign: 'left' }}>
                                        <th style={{ padding: '0.5rem' }}>Description of Work</th>
                                        <th style={{ padding: '0.5rem' }}>Amount</th>
                                        <th style={{ padding: '0.5rem' }}></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {Array.isArray(labors) && labors.map((labor, index) => (
                                        <tr key={index}>
                                            <td style={{ padding: '0.25rem' }}>
                                                <input type="text" className="form-input" value={labor.description} onChange={(e) => handleLaborChange(index, 'description', e.target.value)} required />
                                            </td>
                                            <td style={{ padding: '0.25rem' }}>
                                                <input type="number" className="form-input" value={labor.amount} onChange={(e) => handleLaborChange(index, 'amount', e.target.value)} required min="0" step="0.01" />
                                            </td>
                                            <td style={{ padding: '0.25rem' }}>
                                                <button type="button" onClick={() => removeLabor(index)} className="btn btn-outline" style={{ color: 'red', borderColor: 'red', padding: '0.25rem 0.5rem' }}>×</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <button type="button" onClick={addLabor} className="btn btn-outline" style={{ fontSize: '0.8rem' }}>+ Add Labor</button>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Total Invoice Amount (LKR)</label>
                        <input
                            type="number"
                            name="amount"
                            className="form-input"
                            value={formData.amount}
                            readOnly
                            style={{ backgroundColor: '#f1f5f9', fontWeight: 'bold' }}
                        />
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
                        {loading ? 'Saving...' : 'Record Job'}
                    </button>
                </form>
            </div>
        </div>
    );

    if (user?.role === 'admin') {
        return <AdminLayout>{content}</AdminLayout>;
    }

    return content;
};

export default JobForm;
