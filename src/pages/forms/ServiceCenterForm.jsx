import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { saveServiceCenter } from '../../utils/storage';
import { ArrowLeft, Home } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';

const ServiceCenterForm = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        centerName: '',
        ownerName: '',
        brNumber: '',
        tin: '',
        isPartnership: false
    });
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e) => {
        const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
        setFormData({
            ...formData,
            [e.target.name]: value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        // Validation: If not partnership, TIN is required
        if (!formData.isPartnership && !formData.tin.trim()) {
            setError('TIN is required for non-partnership businesses.');
            return;
        }

        setLoading(true);
        try {
            // Save logic: If partnership, empty TIN as per user request
            const dataToSave = {
                ...formData,
                tin: formData.isPartnership ? '' : formData.tin
            };
            await saveServiceCenter(dataToSave);
            setSuccess('Service Center registered successfully!');

            // Wait a moment to show success message before redirecting
            setTimeout(() => {
                navigate('/view/service-centers');
            }, 2000);
        } catch (err) {
            console.error('Registration error:', err);
            const msg = err.message || '';
            if (msg.includes('YOUR_API_KEY') || msg.includes('API key')) {
                setError('Database Error: Firebase API Key is missing or invalid. Please check src/firebase/config.js.');
            } else {
                setError(err.message || 'Failed to save service center.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <AdminLayout>
            <div className="animate-fade-in" style={{ maxWidth: '600px', margin: '0 auto' }}>
            <div style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <button onClick={() => navigate(-1)} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <ArrowLeft size={18} /> Back
                </button>
                <button onClick={() => navigate('/')} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Home size={18} /> Main Menu
                </button>
            </div>
            <div className="card">

                {error && <div className="form-error" style={{ marginBottom: '1rem', textAlign: 'center' }}>{error}</div>}
                {success && <div style={{ marginBottom: '1rem', padding: '1rem', backgroundColor: '#dcfce7', color: '#166534', borderRadius: 'var(--radius-md)', textAlign: 'center', border: '1px solid #bbf7d0' }}>{success}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Name of Service Station / Shop</label>
                        <input name="centerName" className="form-input" value={formData.centerName} onChange={handleChange} required />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Owner Name</label>
                        <input name="ownerName" className="form-input" value={formData.ownerName} onChange={handleChange} required />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Business Registration (BR) Number</label>
                        <input name="brNumber" className="form-input" value={formData.brNumber} onChange={handleChange} required />
                    </div>

                    <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input
                            type="checkbox"
                            id="isPartnership"
                            name="isPartnership"
                            checked={formData.isPartnership}
                            onChange={handleChange}
                            style={{ width: '1.2rem', height: '1.2rem', accentColor: 'var(--primary-color)' }}
                        />
                        <label htmlFor="isPartnership" className="form-label" style={{ marginBottom: 0, cursor: 'pointer' }}>
                            This business is a Partnership
                        </label>
                    </div>

                    {!formData.isPartnership && (
                        <div className="form-group animate-fade-in">
                            <label className="form-label">Owner TIN Number</label>
                            <input name="tin" className="form-input" value={formData.tin} onChange={handleChange} required />
                        </div>
                    )}

                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
                        {loading ? 'Registering...' : 'Register Service Center'}
                    </button>
                </form>
            </div>
            </div>
        </AdminLayout>
    );
};

export default ServiceCenterForm;
