import React, { createContext, useState, useContext, useEffect } from 'react';
import { API_URL } from '../utils/storage';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const storedUser = localStorage.getItem('vss_user');
        if (storedUser) {
            try {
                setUser(JSON.parse(storedUser));
            } catch (error) {
                console.error("Failed to parse user from localStorage:", error);
                localStorage.removeItem('vss_user');
            }
        }
        setLoading(false);
    }, []);

    const login = async (username, password) => {
        // Admin Login
        if (username === 'Admin' && password === 'Admin123') {
            const userData = { username, role: 'admin' };
            setUser(userData);
            localStorage.setItem('vss_user', JSON.stringify(userData));
            return { success: true, role: 'admin' };
        }

        // Customer Login - Call API
        try {
            const response = await fetch(`${API_URL}/customers/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            if (response.ok) {
                const customer = await response.json();

                // Fetch vehicles for this customer
                const vResponse = await fetch(`${API_URL}/vehicles/customer/${customer._id}`);
                const vehicles = await vResponse.json();

                const userData = {
                    username: customer.fullName,
                    role: 'customer',
                    id: customer._id,
                    profilePhoto: customer.profilePhoto || '',
                    vehicles: vehicles
                };
                setUser(userData);
                localStorage.setItem('vss_user', JSON.stringify(userData));
                return { success: true, role: 'customer', id: customer._id };
            } else {
                return { success: false, message: 'Invalid username or password' };
            }
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, message: 'Database connection failed' };
        }
    };

    const serviceCenterLogin = async (username, password) => {
        try {
            const response = await fetch(`${API_URL}/service-centers/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            if (response.ok) {
                const center = await response.json();
                const userData = {
                    username: center.name,
                    role: 'service-center',
                    id: center._id
                };
                setUser(userData);
                localStorage.setItem('vss_user', JSON.stringify(userData));
                return { success: true, role: 'service-center' };
            } else {
                return { success: false, message: 'Invalid credentials' };
            }
        } catch (error) {
            console.error('Service Center Login error:', error);
            return { success: false, message: 'Database connection failed' };
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('vss_user');
    };

    const updateUser = (newUserData) => {
        const merged = { ...user, ...newUserData };
        setUser(merged);
        localStorage.setItem('vss_user', JSON.stringify(merged));
    };

    return (
        <AuthContext.Provider value={{ user, login, serviceCenterLogin, logout, updateUser, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
