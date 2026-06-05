
import React, { useState, useEffect } from 'react';
import { API_URL } from '../utils/storage';

const AdminCalendar = () => {
    const [currentTime, setCurrentTime] = useState(new Date());
    const [viewDate, setViewDate] = useState(new Date()); // Month being viewed
    const [selectedDate, setSelectedDate] = useState(null); // Day clicked
    const [reminders, setReminders] = useState([]);
    const [modalOpen, setModalOpen] = useState(false);
    const [currentReminder, setCurrentReminder] = useState({ title: '', description: '', time: '' });
    const [selectedReminderId, setSelectedReminderId] = useState(null);

    // Clock
    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    // Fetch Reminders
    const fetchReminders = async () => {
        try {
            const res = await fetch(`${API_URL}/reminders`);
            if (res.ok) {
                setReminders(await res.json());
            }
        } catch (err) {
            console.error('Error fetching reminders:', err);
        }
    };

    useEffect(() => {
        fetchReminders();
    }, []);

    // Calendar logic
    const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
    const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

    const daysInMonth = getDaysInMonth(viewDate.getFullYear(), viewDate.getMonth());
    const firstDay = getFirstDayOfMonth(viewDate.getFullYear(), viewDate.getMonth());

    const handlePrevMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
    const handleNextMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));

    const handleDateClick = (day) => {
        const date = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
        setSelectedDate(date);
        setCurrentReminder({ title: '', description: '', time: '09:00' });
        setSelectedReminderId(null);
        setModalOpen(true);
    };

    const handleSave = async () => {
        if (!currentReminder.title) return;

        const reminderData = {
            ...currentReminder,
            date: selectedDate
        };

        try {
            const method = selectedReminderId ? 'PUT' : 'POST';
            const url = selectedReminderId ? `${API_URL}/reminders/${selectedReminderId}` : `${API_URL}/reminders`;

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(reminderData)
            });

            if (res.ok) {
                setModalOpen(false);
                fetchReminders();
            }
        } catch (err) {
            console.error('Error saving reminder:', err);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Delete this reminder?')) {
            await fetch(`${API_URL}/reminders/${id}`, { method: 'DELETE' });
            fetchReminders();
        }
    };

    // Filter reminders for the selected date
    const remindersForDate = (date) => {
        return reminders.filter(r => {
            const rDate = new Date(r.date);
            return rDate.getDate() === date.getDate() &&
                rDate.getMonth() === date.getMonth() &&
                rDate.getFullYear() === date.getFullYear();
        });
    };

    return (
        <div className="card" style={{ padding: '1.5rem', marginTop: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h3 style={{ margin: 0 }}>Calendar & Reminders</h3>
                <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--secondary-color)' }}>
                    {currentTime.toLocaleTimeString()}
                </div>
            </div>

            {/* Calendar Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', backgroundColor: '#f8fafc', padding: '0.5rem', borderRadius: '8px' }}>
                <button onClick={handlePrevMonth} className="btn btn-outline" style={{ padding: '0.25rem 0.5rem' }}>&lt;</button>
                <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
                    {viewDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                </div>
                <button onClick={handleNextMonth} className="btn btn-outline" style={{ padding: '0.25rem 0.5rem' }}>&gt;</button>
            </div>

            {/* Calendar Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '0.5rem', textAlign: 'center' }}>
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                    <div key={d} style={{ fontWeight: 600, color: '#64748b', fontSize: '0.85rem' }}>{d}</div>
                ))}

                {Array.from({ length: firstDay }).map((_, i) => <div key={`empty-${i}`} />)}

                {Array.from({ length: daysInMonth }).map((_, i) => {
                    const day = i + 1;
                    const date = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
                    const isToday = new Date().toDateString() === date.toDateString();
                    const dayReminders = remindersForDate(date);

                    return (
                        <div
                            key={day}
                            onClick={() => handleDateClick(day)}
                            style={{
                                border: '1px solid #e2e8f0',
                                borderRadius: '8px',
                                padding: '0.5rem',
                                minHeight: '80px',
                                cursor: 'pointer',
                                backgroundColor: isToday ? '#e0f2fe' : 'white',
                                position: 'relative',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'flex-start',
                                transition: 'all 0.2s'
                            }}
                            className="calendar-day"
                        >
                            <span style={{ fontWeight: isToday ? 'bold' : 'normal', color: isToday ? '#0284c7' : 'inherit' }}>{day}</span>

                            {/* Dots/Indicators for reminders */}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px', marginTop: 'auto', width: '100%' }}>
                                {dayReminders.slice(0, 3).map((r, idx) => (
                                    <div key={idx} style={{
                                        width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#ef4444',
                                        title: r.title
                                    }} />
                                ))}
                                {dayReminders.length > 3 && <span style={{ fontSize: '0.6rem', color: '#64748b' }}>+</span>}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Selected Date Modal / View */}
            {modalOpen && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
                }}>
                    <div className="card" style={{ width: '90%', maxWidth: '500px', backgroundColor: 'white', padding: '1.5rem' }}>
                        <h3 style={{ marginBottom: '1rem' }}>
                            {selectedDate?.toLocaleDateString()}
                        </h3>

                        {/* List existing reminders for this day */}
                        <div style={{ maxHeight: '200px', overflowY: 'auto', marginBottom: '1.5rem', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '0.5rem' }}>
                            {remindersForDate(selectedDate).length === 0 ? (
                                <p style={{ color: '#94a3b8', textAlign: 'center' }}>No reminders for this day.</p>
                            ) : (
                                remindersForDate(selectedDate).map(r => (
                                    <div key={r._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', borderBottom: '1px solid #f1f5f9' }}>
                                        <div>
                                            <div style={{ fontWeight: 600 }}>{r.title}</div>
                                            <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{r.description}</div>
                                            {r.time && <div style={{ fontSize: '0.8rem', color: '#0ea5e9' }}>{r.time}</div>}
                                        </div>
                                        <div>
                                            <button onClick={() => {
                                                setCurrentReminder({ title: r.title, description: r.description, time: r.time || '' });
                                                setSelectedReminderId(r._id);
                                            }} style={{ marginRight: '0.5rem', color: '#0ea5e9', background: 'none', border: 'none', cursor: 'pointer' }}>Edit</button>
                                            <button onClick={() => handleDelete(r._id)} style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer' }}>✕</button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Add/Edit Form */}
                        <h4 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>{selectedReminderId ? 'Edit Reminder' : 'Add New Reminder'}</h4>
                        <input
                            type="text"
                            placeholder="Title"
                            className="form-input"
                            value={currentReminder.title}
                            onChange={(e) => setCurrentReminder({ ...currentReminder, title: e.target.value })}
                            style={{ marginBottom: '0.5rem' }}
                        />
                        <textarea
                            placeholder="Description"
                            className="form-input"
                            value={currentReminder.description}
                            onChange={(e) => setCurrentReminder({ ...currentReminder, description: e.target.value })}
                            style={{ marginBottom: '0.5rem', minHeight: '60px' }}
                        />
                        <input
                            type="time"
                            className="form-input"
                            value={currentReminder.time}
                            onChange={(e) => setCurrentReminder({ ...currentReminder, time: e.target.value })}
                            style={{ marginBottom: '1rem' }}
                        />

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                            <button onClick={() => setModalOpen(false)} className="btn btn-outline">Close</button>
                            <button onClick={handleSave} className="btn btn-primary">{selectedReminderId ? 'Update' : 'Save'}</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminCalendar;
