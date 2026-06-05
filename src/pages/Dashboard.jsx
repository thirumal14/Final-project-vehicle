import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '../utils/storage';
import { useAuth } from '../context/AuthContext';
import AdminLayout from '../components/AdminLayout';
import AdminCalendar from '../components/AdminCalendar';
import { Building2, Users, Car, UserPlus, Eye, ArrowRightLeft } from 'lucide-react';

const Dashboard = () => {
    const navigate = useNavigate();
    const { logout } = useAuth();
    const [stats, setStats] = useState({
        serviceCenters: 0,
        customers: 0,
        vehicles: 0
    });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const [centersRes, customersRes, vehiclesRes] = await Promise.all([
                    fetch(`${API_URL}/service-centers`),
                    fetch(`${API_URL}/customers`),
                    fetch(`${API_URL}/vehicles`)
                ]);

                const centers = centersRes.ok ? await centersRes.json() : [];
                const customers = customersRes.ok ? await customersRes.json() : [];
                const vehicles = vehiclesRes.ok ? await vehiclesRes.json() : [];

                setStats({
                    serviceCenters: Array.isArray(centers) ? centers.length : 0,
                    customers: Array.isArray(customers) ? customers.length : 0,
                    vehicles: Array.isArray(vehicles) ? vehicles.length : 0
                });
            } catch (error) {
                console.error("Failed to fetch dashboard stats:", error);
            }
        };
        fetchStats();
    }, []);

    const iconStyle = {
        color: 'var(--secondary-color)',
        marginBottom: '0.5rem'
    };

    return (
        <AdminLayout>
            <div className="animate-fade-in">
                {/* Stats Overview */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                    gap: '1.5rem',
                    marginBottom: '3rem'
                }}>
                    <div className="card" style={{ padding: '1.5rem', textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.5rem' }}>
                            <Building2 size={40} style={iconStyle} />
                        </div>
                        <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--primary-color)' }}>
                            {stats.serviceCenters}
                        </div>
                        <div style={{ color: '#64748B', fontWeight: 500 }}>Service Centers</div>
                    </div>
                    <div className="card" style={{ padding: '1.5rem', textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.5rem' }}>
                            <Users size={40} style={iconStyle} />
                        </div>
                        <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--primary-color)' }}>
                            {stats.customers}
                        </div>
                        <div style={{ color: '#64748B', fontWeight: 500 }}>Customers</div>
                    </div>
                    <div className="card" style={{ padding: '1.5rem', textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.5rem' }}>
                            <Car size={40} style={iconStyle} />
                        </div>
                        <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--primary-color)' }}>
                            {stats.vehicles}
                        </div>
                        <div style={{ color: '#64748B', fontWeight: 500 }}>Registered Vehicles</div>
                    </div>
                </div>



                {/* Calendar Section */}
                <AdminCalendar />
            </div>
        </AdminLayout>
    );
};

export default Dashboard;
