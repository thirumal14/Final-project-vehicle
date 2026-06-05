import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { saveCustomer, addVehicle, API_URL } from '../../utils/storage';
import { ArrowLeft, Home } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';

const CustomerForm = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: '',
        nic: '',
        phone: '',
        countryCode: '+94',
        tin: '',
        address: '',
        vehicleName: '',
        model: '',
        vehicleNumber: '',
        frameNumber: '',
        engineNumber: '',
        manufactureYear: '',
        registeredYear: '',
        dob: '',
        profilePhoto: ''
    });
    const [isVerified, setIsVerified] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const [otpValue, setOtpValue] = useState('');
    const [verifying, setVerifying] = useState(false);
    const [loading, setLoading] = useState(false);
    const [lookupLoading, setLookupLoading] = useState(false);
    const [error, setError] = useState('');
    const [isExistingCustomer, setIsExistingCustomer] = useState(false);
    const [existingCustomerId, setExistingCustomerId] = useState(null);
    const [timeLeft, setTimeLeft] = useState(180); // 3 minutes in seconds
    const [sendingOtp, setSendingOtp] = useState(false);

    // Auto-lookup effect for NIC
    useEffect(() => {
        const lookupCustomer = async () => {
            const cleanNic = formData.nic.trim();
            if (cleanNic.length >= 8) {
                setLookupLoading(true);
                try {
                    const response = await fetch(`${API_URL}/customers/by-nic/${cleanNic}`);

                    if (response.ok) {
                        const data = await response.json();

                        let formattedDob = data['Date of Birth'] || data.dob || '';
                        if (formattedDob && formattedDob.includes('-')) {
                            // Assume YYYY-MM-DD
                        } else if (formattedDob.length === 8) {
                            const dd = formattedDob.substring(0, 2);
                            const mm = formattedDob.substring(2, 4);
                            const yyyy = formattedDob.substring(4, 8);
                            formattedDob = `${yyyy}-${mm}-${dd}`;
                        }

                        setFormData(prev => ({
                            ...prev,
                            name: data['Full Name'] || data.full_name || data.fullName || '',
                            phone: data['Telephone Number'] || data.telephone_number || data.phone || '',
                            tin: data['TIN Number'] || data.tin_number || data.tinNumber || '',
                            address: data['Address'] || data.address || '',
                            dob: formattedDob
                        }));
                        setIsExistingCustomer(true);
                        setExistingCustomerId(data._id);
                        setError('');
                    } else {
                        setIsExistingCustomer(false);
                        setExistingCustomerId(null);
                    }
                } catch (err) {
                    console.error('Lookup error:', err);
                } finally {
                    setLookupLoading(false);
                }
            } else {
                setIsExistingCustomer(false);
            }
        };

        const timer = setTimeout(() => {
            lookupCustomer();
        }, 500);

        return () => clearTimeout(timer);
    }, [formData.nic]);

    // Countdown Timer logic
    useEffect(() => {
        let timer;
        if (otpSent && timeLeft > 0) {
            timer = setInterval(() => {
                setTimeLeft(prev => prev - 1);
            }, 1000);
        } else if (timeLeft === 0) {
            setOtpSent(false);
            setTimeLeft(180);
            setError('Verification code expired. Please request a new one.');
        }
        return () => clearInterval(timer);
    }, [otpSent, timeLeft]);

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSendOTP = async () => {
        if (!formData.phone || formData.phone.length < 9) {
            setError('Please enter a valid mobile number first.');
            return;
        }
        
        setSendingOtp(true);
        setError('');
        
        try {
            const phone = `${formData.countryCode}${formData.phone}`;
            const res = await fetch(`${API_URL}/otp/send`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone })
            });
            
            if (res.ok) {
                setOtpSent(true);
                setTimeLeft(180); // Reset timer
            } else {
                const data = await res.json();
                setError(data.message || 'Failed to send OTP.');
            }
        } catch (err) {
            setError('Failed to connect to server.');
        } finally {
            setSendingOtp(false);
        }
    };

    const handleVerifyOTP = async () => {
        if (!otpValue) {
            setError('Please enter the verification code.');
            return;
        }

        setVerifying(true);
        setError('');
        
        try {
            const phone = `${formData.countryCode}${formData.phone}`;
            const res = await fetch(`${API_URL}/otp/verify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone, code: otpValue })
            });

            if (res.ok) {
                setIsVerified(true);
                setOtpSent(false);
            } else {
                const data = await res.json();
                setError(data.message || 'Invalid verification code.');
            }
        } catch (err) {
            setError('Failed to connect to server.');
        } finally {
            setVerifying(false);
        }
    };

    const validateNIC = (nic) => {
        if (nic.length < 8 || nic.length > 12) return false;
        if (nic.length === 8 && !nic.toLowerCase().endsWith('v')) return false;
        return true;
    };

    const handlePhotoUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onloadend = () => {
            setFormData(prev => ({ ...prev, profilePhoto: reader.result }));
        };
        reader.readAsDataURL(file);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!validateNIC(formData.nic)) {
            setError('NIC must be 8-12 characters. If 8 chars, must end with "V".');
            return;
        }

        if (!isVerified && !isExistingCustomer) {
            setError('Please verify the mobile number before registration.');
            return;
        }

        setLoading(true);
        try {
            if (isExistingCustomer && existingCustomerId) {
                await addVehicle({
                    customerId: existingCustomerId,
                    vehicleName: formData.vehicleName,
                    model: formData.model,
                    vehicleNumber: formData.vehicleNumber,
                    frameNumber: formData.frameNumber,
                    engineNumber: formData.engineNumber,
                    manufactureYear: formData.manufactureYear,
                    registeredYear: formData.registeredYear
                });
                navigate('/view/customers');
                return;
            }

            const firstLetter = formData.name.charAt(0).toUpperCase();
            const [yyyy, mm, dd] = formData.dob.split('-');
            const formattedDob = `${dd}${mm}${yyyy}`;

            const credentialData = {
                ...formData,
                phone: `${formData.countryCode}${formData.phone}`,
                username: formData.nic,
                password: `${firstLetter}${formattedDob}`
            };

            await saveCustomer(credentialData);
            navigate('/view/customers');
        } catch (err) {
            console.error('Save error:', err);
            setError(err.message || 'Failed to save customer.');
        } finally {
            setLoading(false);
        }
    };

    const inputBgColor = isExistingCustomer ? '#F0FDFA' : 'white';
    const inputBorder = isExistingCustomer ? '1px solid #5EEAD4' : '1px solid #CBD5E1';

    return (
        <AdminLayout>
            <div className="animate-fade-in" style={{ maxWidth: '600px', margin: '0 auto' }}>
            <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <button onClick={() => navigate(-1)} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <ArrowLeft size={18} /> Back
                </button>
                <button onClick={() => navigate('/')} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Home size={18} /> Main Menu
                </button>
            </div>

            <div className="card">
                {error && <div className="form-error" style={{ marginBottom: '1rem' }}>{error}</div>}
                {isExistingCustomer && (
                    <div style={{ padding: '0.75rem', backgroundColor: '#F0FDFA', color: '#0D9488', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.9rem', border: '1px solid #5EEAD4' }}>
                        ✨ Found existing customer details. Personal fields auto-populated.
                    </div>
                )}
                <form onSubmit={handleSubmit}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '1.5rem', gap: '1rem' }}>
                        <div style={{ position: 'relative', width: '100px', height: '100px', borderRadius: '50%', overflow: 'hidden', border: '2px dashed #CBD5E1', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8FAFC' }}>
                            {formData.profilePhoto ? (
                                <img src={formData.profilePhoto} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                                <div style={{ textAlign: 'center', color: '#64748B' }}>
                                    <span style={{ fontSize: '0.7rem', fontWeight: 600 }}>PHOTO</span>
                                </div>
                            )}
                            <input 
                                type="file" 
                                accept="image/*" 
                                onChange={handlePhotoUpload} 
                                style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                            />
                        </div>
                        <span style={{ fontSize: '0.8rem', color: '#64748B' }}>Click circle to upload profile photo</span>
                    </div>

                    <div className="form-group">
                        <label className="form-label">NIC Number {lookupLoading && <span style={{ fontSize: '0.8rem', color: 'var(--primary-color)' }}>(Checking...)</span>}</label>
                        <input
                            name="nic"
                            className="form-input"
                            value={formData.nic}
                            onChange={handleChange}
                            required
                            placeholder="8-12 chars (e.g., 1234567V)"
                            style={{ fontWeight: 600 }}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Full Name</label>
                        <input name="name" className="form-input" value={formData.name} onChange={handleChange} required style={{ backgroundColor: inputBgColor, border: inputBorder }} />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Date of Birth</label>
                        <input name="dob" className="form-input" type="date" value={formData.dob} onChange={handleChange} required style={{ backgroundColor: inputBgColor, border: inputBorder }} />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Telephone Number</label>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <select 
                                name="countryCode" 
                                className="form-input" 
                                value={formData.countryCode} 
                                onChange={handleChange}
                                style={{ width: '100px', backgroundColor: inputBgColor, border: inputBorder }}
                                disabled={isVerified || isExistingCustomer}
                            >
                                <option value="+94">+94 (SL)</option>
                                <option value="+1">+1 (US)</option>
                                <option value="+44">+44 (UK)</option>
                                <option value="+91">+91 (IN)</option>
                                <option value="+61">+61 (AU)</option>
                            </select>
                            <input 
                                name="phone" 
                                className="form-input" 
                                value={formData.phone} 
                                onChange={handleChange} 
                                required 
                                type="tel" 
                                placeholder="7XXXXXXXX"
                                style={{ flex: 1, backgroundColor: inputBgColor, border: inputBorder }}
                                disabled={isVerified || isExistingCustomer}
                            />
                            {!isVerified && !isExistingCustomer && (
                                <button 
                                    type="button" 
                                    className="btn btn-primary" 
                                    onClick={handleSendOTP}
                                    style={{ padding: '0 1rem', fontSize: '0.85rem', minWidth: '80px' }}
                                    disabled={otpSent || sendingOtp}
                                >
                                    {sendingOtp ? '...' : (otpSent ? 'Sent' : 'Verify')}
                                </button>
                            )}
                            {isVerified && (
                                <div style={{ display: 'flex', alignItems: 'center', color: '#10b981', fontWeight: 600, fontSize: '0.85rem' }}>
                                    ✓ Verified
                                </div>
                            )}
                        </div>

                        {otpSent && !isVerified && (
                            <div className="animate-fade-in" style={{ marginTop: '0.75rem', padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                                    <label style={{ fontSize: '0.85rem', fontWeight: 700, color: '#475569' }}>Enter 6-digit Code</label>
                                    <div style={{ fontSize: '0.85rem', fontWeight: 800, color: timeLeft < 30 ? '#ef4444' : '#0ea5e9', backgroundColor: timeLeft < 30 ? '#fee2e2' : '#e0f2fe', padding: '2px 8px', borderRadius: '6px' }}>
                                        {formatTime(timeLeft)}
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <input 
                                        type="text" 
                                        maxLength="6" 
                                        className="form-input" 
                                        placeholder="000000" 
                                        value={otpValue} 
                                        onChange={(e) => setOtpValue(e.target.value)}
                                        style={{ width: '130px', letterSpacing: '3px', textAlign: 'center', fontWeight: 'bold', fontSize: '1.1rem' }}
                                    />
                                    <button 
                                        type="button" 
                                        className="btn btn-primary" 
                                        onClick={handleVerifyOTP}
                                        disabled={verifying}
                                        style={{ padding: '0 1rem', flex: 1, fontWeight: 800 }}
                                    >
                                        {verifying ? 'Verifying...' : 'Check Code'}
                                    </button>
                                </div>
                                <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.75rem' }}>
                                    Didn't receive code? <button type="button" onClick={handleSendOTP} disabled={timeLeft > 150} style={{ color: '#0ea5e9', border: 'none', background: 'none', padding: 0, fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}>Resend</button>
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="form-group">
                        <label className="form-label">TIN Number</label>
                        <input name="tin" className="form-input" value={formData.tin} onChange={handleChange} required style={{ backgroundColor: inputBgColor, border: inputBorder }} />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Address</label>
                        <textarea name="address" className="form-input" value={formData.address} onChange={handleChange} required rows="3" style={{ backgroundColor: inputBgColor, border: inputBorder }} />
                    </div>

                    <div style={{ padding: '1.5rem', backgroundColor: '#F8FAFC', borderRadius: '12px', border: '1px solid #E2E8F0', marginBottom: '1.5rem', marginTop: '1rem' }}>
                        <h4 style={{ marginBottom: '1rem', color: 'var(--primary-color)' }}>Vehicle Details</h4>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div className="form-group">
                                <label className="form-label">Vehicle Name (Make)</label>
                                <input name="vehicleName" className="form-input" value={formData.vehicleName} onChange={handleChange} required placeholder="e.g. Toyota" />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Model</label>
                                <input name="model" className="form-input" value={formData.model} onChange={handleChange} required placeholder="e.g. Corolla" />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Vehicle Number (Plate)</label>
                            <input name="vehicleNumber" className="form-input" value={formData.vehicleNumber} onChange={handleChange} required placeholder="WP CAB-1234" />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div className="form-group">
                                <label className="form-label">Frame Number</label>
                                <input name="frameNumber" className="form-input" value={formData.frameNumber} onChange={handleChange} required placeholder="FRAME123" />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Engine Number</label>
                                <input name="engineNumber" className="form-input" value={formData.engineNumber} onChange={handleChange} required placeholder="ENG456" />
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div className="form-group">
                                <label className="form-label">Manufacture Year</label>
                                <input type="number" name="manufactureYear" className="form-input" value={formData.manufactureYear} onChange={handleChange} placeholder="YYYY" />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Registered Year</label>
                                <input type="number" name="registeredYear" className="form-input" value={formData.registeredYear} onChange={handleChange} placeholder="YYYY" />
                            </div>
                        </div>
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '1rem' }} disabled={loading || (!isVerified && !isExistingCustomer)}>
                        {loading ? 'Saving...' : (isExistingCustomer ? 'Add Vehicle to Fleet' : 'Register New Customer')}
                    </button>
                </form>
            </div>
            </div>
        </AdminLayout>
    );
};

export default CustomerForm;
