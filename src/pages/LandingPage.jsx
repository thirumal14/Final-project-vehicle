import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Users, Building2, Car, ChevronRight, Facebook, Instagram } from 'lucide-react';

const LandingPage = () => {
    const navigate = useNavigate();

    const portalCards = [
        {
            title: "Administrator",
            description: "Manage system operations, user registrations, and handle ecosystem oversight.",
            icon: <ShieldCheck size={32} color="#4f46e5" />,
            bgColor: "#eef2ff",
            borderColor: "#c7d2fe",
            hoverShadow: "rgba(79, 70, 229, 0.15)",
            path: "/login",
            buttonText: "Admin Login"
        },
        {
            title: "Vehicle Owner",
            description: "Track your vehicle's service history, book appointments, and monitor performance.",
            icon: <Users size={32} color="#0284c7" />,
            bgColor: "#e0f2fe",
            borderColor: "#bae6fd",
            hoverShadow: "rgba(2, 132, 199, 0.15)",
            path: "/customer/login",
            buttonText: "Owner Login"
        },
        {
            title: "Service Center",
            description: "Manage customer bookings, log service records, and track mechanics efficiently.",
            icon: <Building2 size={32} color="#059669" />,
            bgColor: "#d1fae5",
            borderColor: "#a7f3d0",
            hoverShadow: "rgba(5, 150, 105, 0.15)",
            path: "/service-center/login",
            buttonText: "Center Login"
        }
    ];

    return (
        <div style={{ 
            minHeight: '100vh', 
            width: '100%',
            backgroundColor: '#020024',
            background: 'radial-gradient(circle, rgba(2, 0, 36, 1) 0%, rgba(9, 9, 121, 1) 16%, rgba(7, 45, 145, 1) 37%, rgba(0, 212, 255, 1) 64%, rgba(255, 255, 255, 1) 87%)',
            fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
            display: 'flex',
            flexDirection: 'column'
        }}>


            {/* Main Content Area */}
            <main style={{ 
                flex: 1, 
                display: 'flex', 
                flexDirection: 'column', 
                alignItems: 'center', 
                padding: '4rem 1.5rem',
                boxSizing: 'border-box'
            }}>
                {/* Hero Header */}
                <div style={{ textAlign: 'center', maxWidth: '800px', marginBottom: '4rem', animation: 'fadeInDown 0.6s ease-out' }}>
                    <div style={{ 
                        display: 'inline-block',
                        padding: '0.5rem 1rem',
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                        color: 'white',
                        borderRadius: '2rem',
                        fontSize: '0.875rem',
                        fontWeight: 600,
                        marginBottom: '1.5rem',
                        border: '1px solid rgba(255, 255, 255, 0.2)'
                    }}>
                        Welcome to the Network
                    </div>
                    <h1 style={{ 
                        fontSize: '3rem', 
                        fontWeight: 900, 
                        color: 'white',
                        lineHeight: 1.2,
                        margin: '0 0 1.5rem 0',
                        letterSpacing: '-0.02em',
                        textShadow: '0 2px 4px rgba(0,0,0,0.2)'
                    }}>
                        Centralized Vehicle<br/>
                        <span style={{ color: '#a5f3fc' }}>Management System</span>
                    </h1>
                    <p style={{ 
                        fontSize: '1.125rem', 
                        color: '#cffafe', 
                        margin: 0, 
                        lineHeight: 1.6,
                        fontWeight: 400,
                        textShadow: '0 1px 2px rgba(0,0,0,0.1)'
                    }}>
                        A secure, unified platform connecting vehicle owners, certified service centers, and ecosystem administrators. Please select your portal below.
                    </p>
                </div>

                {/* Portal Cards */}
                <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
                    gap: '2rem',
                    width: '100%',
                    maxWidth: '1100px',
                    animation: 'fadeInUp 0.6s ease-out'
                }}>
                    {portalCards.map((card, idx) => (
                        <div 
                            key={idx}
                            onClick={() => navigate(card.path)}
                            style={{
                                backgroundColor: 'white',
                                borderRadius: '1.25rem',
                                padding: '2.5rem 2rem',
                                border: '1px solid #e2e8f0',
                                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'flex-start'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-6px)';
                                e.currentTarget.style.boxShadow = `0 20px 25px -5px ${card.hoverShadow}, 0 10px 10px -5px rgba(0, 0, 0, 0.04)`;
                                e.currentTarget.style.borderColor = card.borderColor;
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)';
                                e.currentTarget.style.borderColor = '#e2e8f0';
                            }}
                        >
                            <div style={{ 
                                backgroundColor: card.bgColor, 
                                padding: '1rem', 
                                borderRadius: '1rem', 
                                marginBottom: '1.5rem' 
                            }}>
                                {card.icon}
                            </div>
                            
                            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1e293b', margin: '0 0 0.75rem 0' }}>
                                {card.title}
                            </h2>
                            
                            <p style={{ color: '#64748b', fontSize: '1rem', lineHeight: 1.6, margin: '0 0 2rem 0', flex: 1 }}>
                                {card.description}
                            </p>
                            
                            <div style={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                gap: '0.5rem', 
                                color: '#0f172a', 
                                fontWeight: 700,
                                fontSize: '0.95rem'
                            }}>
                                {card.buttonText} 
                                <ChevronRight size={18} color="#94a3b8" />
                            </div>
                        </div>
                    ))}
                </div>
            </main>

            {/* Footer */}
            <footer style={{
                padding: '2rem',
                color: 'white',
                fontSize: '0.875rem',
                borderTop: '1px solid rgba(255,255,255,0.1)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '1rem'
            }}>
                <div style={{ textAlign: 'center', lineHeight: 1.6, fontWeight: 500, textShadow: '0 1px 2px rgba(0,0,0,0.2)' }}>
                    &copy; 2026 Centralized Vehicle Management System.
                    <br />
                    Developed and All rights reserved to @Thirumal
                </div>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.8)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700, textShadow: '0 1px 2px rgba(0,0,0,0.2)' }}>
                        Click here to view the social media page
                    </div>
                    <div style={{ display: 'flex', gap: '1.25rem', justifyContent: 'center' }}>
                    <a 
                        href="https://www.facebook.com/thirumal.gnanaruban" 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        style={{ color: 'white', transition: 'color 0.2s' }} 
                        onMouseOver={e => e.currentTarget.style.color = '#3b5998'} 
                        onMouseOut={e => e.currentTarget.style.color = 'white'}
                        aria-label="Facebook Profile"
                    >
                        <Facebook size={20} />
                    </a>
                    <a 
                        href="https://www.instagram.com/thirumal140600/" 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        style={{ color: 'white', transition: 'color 0.2s' }} 
                        onMouseOver={e => e.currentTarget.style.color = '#e1306c'} 
                        onMouseOut={e => e.currentTarget.style.color = 'white'}
                        aria-label="Instagram Profile"
                    >
                        <Instagram size={20} />
                    </a>
                </div>
            </div>
            </footer>

            <style dangerouslySetInnerHTML={{__html: `
                @keyframes fadeInDown {
                    from { opacity: 0; transform: translateY(-20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}} />
        </div>
    );
};

export default LandingPage;
