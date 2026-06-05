import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Users, ArrowLeft, CreditCard, KeyRound, Eye, EyeOff } from 'lucide-react';

const CustomerLogin = () => {
    const [nic, setNic] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        try {
            const result = await login(nic, password);
            if (result.success && result.role === 'customer') {
                navigate('/customer/dashboard');
            } else if (result.success && result.role === 'admin') {
                setError('This is the customer login area. Please use the administrative portal.');
            } else {
                setError(result.message);
            }
        } catch (err) {
            setError('An unexpected error occurred');
        }
    };

    return (
        <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            minHeight: '100vh',
            backgroundColor: '#f8fafc',
            fontFamily: "'Inter', sans-serif"
        }}>
            <div style={{ width: '100%', maxWidth: '420px', padding: '1rem' }}>
                <button 
                    onClick={() => navigate('/welcome')}
                    style={{ 
                        background: 'none', 
                        border: 'none', 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '0.5rem',
                        color: '#64748b',
                        fontSize: '0.9rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        marginBottom: '2rem',
                        padding: 0,
                        transition: 'color 0.2s'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.color = '#0f172a'}
                    onMouseOut={(e) => e.currentTarget.style.color = '#64748b'}
                >
                    <ArrowLeft size={16} /> Return to Portal
                </button>

                <div className="card animate-fade-in" style={{ 
                    backgroundColor: 'white', 
                    borderRadius: '1.25rem', 
                    padding: '2.5rem', 
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.01)',
                    border: '1px solid #e2e8f0'
                }}>
                    <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                        <div style={{ 
                            display: 'inline-flex',
                            backgroundColor: '#e0f2fe',
                            padding: '1rem',
                            borderRadius: '1rem',
                            marginBottom: '1rem'
                        }}>
                            <Users size={32} color="#0284c7" />
                        </div>
                        <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem 0' }}>Owner Login</h2>
                        <p style={{ color: '#64748b', margin: 0, fontSize: '0.95rem' }}>Access your personalized vehicle dashboard</p>
                    </div>

                    {error && (
                        <div style={{ 
                            marginBottom: '1.5rem', 
                            padding: '1rem', 
                            backgroundColor: '#fef2f2', 
                            border: '1px solid #fecaca', 
                            borderRadius: '0.75rem', 
                            color: '#aa1010ff',
                            fontSize: '0.9rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 500
                        }}>
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div style={{ marginBottom: '1.25rem' }}>
                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#334155', marginBottom: '0.5rem' }}>NIC Number (Username)</label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    type="text"
                                    value={nic}
                                    onChange={(e) => setNic(e.target.value)}
                                    placeholder="Enter your NIC"
                                    required
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem 1rem 0.75rem 2.5rem',
                                        borderRadius: '0.75rem',
                                        border: '1px solid #cbd5e1',
                                        outline: 'none',
                                        fontSize: '0.95rem',
                                        color: '#0f172a',
                                        boxSizing: 'border-box',
                                        transition: 'border-color 0.2s'
                                    }}
                                    onFocus={(e) => e.target.style.borderColor = '#0284c7'}
                                    onBlur={(e) => e.target.style.borderColor = '#cbd5e1'}
                                />
                                <CreditCard size={18} color="#94a3b8" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
                            </div>
                        </div>

                        <div style={{ marginBottom: '2rem' }}>
                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#334155', marginBottom: '0.5rem' }}>Password</label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    required
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem 2.5rem 0.75rem 2.5rem',
                                        borderRadius: '0.75rem',
                                        border: '1px solid #cbd5e1',
                                        outline: 'none',
                                        fontSize: '0.95rem',
                                        color: '#0f172a',
                                        boxSizing: 'border-box',
                                        transition: 'border-color 0.2s'
                                    }}
                                    onFocus={(e) => e.target.style.borderColor = '#0284c7'}
                                    onBlur={(e) => e.target.style.borderColor = '#cbd5e1'}
                                />
                                <KeyRound size={18} color="#94a3b8" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
                                <button 
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    style={{ 
                                        position: 'absolute', 
                                        right: '0.75rem', 
                                        top: '50%', 
                                        transform: 'translateY(-50%)', 
                                        background: 'none', 
                                        border: 'none', 
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        padding: 0
                                    }}
                                >
                                    {showPassword ? <EyeOff size={18} color="#94a3b8" /> : <Eye size={18} color="#94a3b8" />}
                                </button>
                            </div>
                            <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.75rem', lineHeight: 1.4 }}>
                                Hint: First letter of your name (Uppercase) + Date of Birth (DDMMYYYY)
                            </p>
                        </div>

                        <button 
                            type="submit" 
                            style={{ 
                                width: '100%', 
                                padding: '0.875rem', 
                                backgroundColor: '#0284c7', 
                                color: 'white', 
                                border: 'none', 
                                borderRadius: '0.75rem', 
                                fontWeight: 700, 
                                fontSize: '1rem',
                                cursor: 'pointer',
                                transition: 'background-color 0.2s',
                                boxShadow: '0 4px 6px -1px rgba(2, 132, 199, 0.2)'
                            }}
                            onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#0369a1'}
                            onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#0284c7'}
                        >
                            Log Into Dashboard
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default CustomerLogin;
