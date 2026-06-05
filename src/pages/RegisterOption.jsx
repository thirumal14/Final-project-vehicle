import React from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, Wrench, Home, ArrowLeft } from 'lucide-react';

import AdminLayout from '../components/AdminLayout';

const RegisterOption = () => {
    const navigate = useNavigate();

    return (
        <AdminLayout>
            <div className="animate-fade-in">
                <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button onClick={() => navigate(-1)} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <ArrowLeft size={18} /> Back
                    </button>
                    <button onClick={() => navigate('/')} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Home size={18} /> Main Menu
                    </button>
                </div>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                    gap: '2.5rem',
                    marginTop: '1rem'
                }}>
                    <div 
                        className="card" 
                        style={{ 
                            textAlign: 'center', 
                            cursor: 'pointer', 
                            padding: '3.5rem 2rem',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '1.5rem',
                            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                        }} 
                        onClick={() => navigate('/register/customer')}
                    >
                        <div style={{ 
                            padding: '1.5rem', 
                            background: 'rgba(0,0,0,0.03)', 
                            borderRadius: '24px',
                            color: 'var(--primary-color)'
                        }}>
                            <UserPlus size={48} />
                        </div>
                        <div>
                            <h3 style={{ fontSize: '1.5rem', marginBottom: '0.75rem' }}>Customer</h3>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: '1.5' }}>Create a new vehicle owner profile and setup access credentials.</p>
                        </div>
                    </div>

                    <div 
                        className="card" 
                        style={{ 
                            textAlign: 'center', 
                            cursor: 'pointer', 
                            padding: '3.5rem 2rem',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '1.5rem',
                            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                        }} 
                        onClick={() => navigate('/register/service-center')}
                    >
                        <div style={{ 
                            padding: '1.5rem', 
                            background: 'rgba(3, 105, 161, 0.05)', 
                            borderRadius: '24px',
                            color: 'var(--secondary-color)'
                        }}>
                            <Wrench size={48} />
                        </div>
                        <div>
                            <h3 style={{ fontSize: '1.5rem', marginBottom: '0.75rem' }}>Service Center</h3>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: '1.5' }}>Onboard a new mechanic shop or authorized service station.</p>
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
};

export default RegisterOption;
