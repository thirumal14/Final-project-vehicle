import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getServiceCenters, deleteJob, updateJob, addVehicle, updateCustomer, updateVehicle, API_URL } from '../../utils/storage';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, Home, Trash2, Edit2, History, FileText, Download } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import AdminLayout from '../../components/AdminLayout';

const VehicleHistory = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [customer, setCustomer] = useState(null);
    const [vehicles, setVehicles] = useState([]);
    const [selectedVehicle, setSelectedVehicle] = useState(null);
    const [jobs, setJobs] = useState([]);
    const [isAddingVehicle, setIsAddingVehicle] = useState(false);
    const [newVehicle, setNewVehicle] = useState({
        vehicleName: '',
        model: '',
        vehicleNumber: '',
        frameNumber: '',
        engineNumber: '',
        manufactureYear: '',
        registeredYear: ''
    });
    const [regError, setRegError] = useState('');
    const [regSuccess, setRegSuccess] = useState('');
    const [error, setError] = useState('');

    const isAdmin = user?.role === 'admin';
    const isOwner = user?.role === 'customer' && user.id === id;
    const canView = isAdmin || isOwner;

    useEffect(() => {
        const fetchBaseData = async () => {
            setError('');
            try {
                // Fetch customer info from MongoDB API
                const cResponse = await fetch(`${API_URL}/customers/${id}`);
                if (!cResponse.ok) throw new Error(`Failed to fetch customer: ${cResponse.statusText}`);

                const cData = await cResponse.json();
                setCustomer(cData);

                // Fetch vehicles for this customer
                const vResponse = await fetch(`${API_URL}/vehicles/customer/${id}`);
                if (!vResponse.ok) throw new Error(`Failed to fetch vehicles: ${vResponse.statusText}`);

                const vData = await vResponse.json();

                setVehicles(vData);
                if (vData.length > 0) {
                    setSelectedVehicle(vData[0]);
                }
            } catch (err) {
                console.error('Error fetching base data:', err);
                setError(err.message);
            }
        };
        fetchBaseData();
    }, [id]);

    useEffect(() => {
        const fetchHistory = async () => {
            if (selectedVehicle?._id) {
                try {
                    const response = await fetch(`${API_URL}/jobs/vehicle/${selectedVehicle._id}`);
                    if (response.ok) {
                        const history = await response.json();
                        setJobs(history);
                    } else {
                        console.error('Error fetching job history:', response.statusText);
                    }
                } catch (err) {
                    console.error('Error fetching history:', err);
                }
            }
        };
        fetchHistory();
    }, [selectedVehicle]);

    const handleDelete = async (jobId) => {
        if (window.confirm('Are you sure you want to delete this service log?')) {
            try {
                // Assuming deleteJob utility is updated to use API
                await deleteJob(jobId);
                setJobs(prevJobs => prevJobs.filter(j => (j._id || j.id) !== jobId));
            } catch (err) {
                console.error('Delete error:', err);
                alert(`Failed to delete log: ${err.message}`);
            }
        }
    };

    const handleAddVehicle = async (e) => {
        e.preventDefault();
        setRegError('');
        setRegSuccess('');
        try {
            // Assuming addVehicle utility is updated to use API
            await addVehicle({
                customerId: id,
                ...newVehicle
            });
            setRegSuccess('Vehicle registered successfully!');

            // Refresh vehicles list
            const vResponse = await fetch(`${API_URL}/vehicles/customer/${id}`);
            if (vResponse.ok) {
                const vData = await vResponse.json();
                setVehicles(vData);
            } else {
                console.error('Error refreshing vehicles:', vResponse.statusText);
            }

            setIsAddingVehicle(false);
            setNewVehicle({
                vehicleName: '',
                model: '',
                vehicleNumber: '',
                frameNumber: '',
                engineNumber: '',
                manufactureYear: '',
                registeredYear: ''
            });
        } catch (err) {
            setRegError(err.message || 'Failed to register vehicle');
        }
    };

    // Edit Job Logic
    const [editingJob, setEditingJob] = useState(null);
    const [editForm, setEditForm] = useState({
        jobDescription: '',
        amount: '',
        odometer: '',
        date: ''
    });
    const [editError, setEditError] = useState('');

    const startEdit = (job) => {
        setEditingJob(job);
        setEditForm({
            jobDescription: job.jobDescription || '',
            amount: job.amount || '',
            odometer: job.odometer || '',
            date: job.date || ''
        });
        setEditError('');
    };

    const cancelEdit = () => {
        setEditingJob(null);
        setEditForm({});
        setEditError('');
    };

    const handleUpdateJob = async (e) => {
        e.preventDefault();
        setEditError('');
        try {
            const jobId = editingJob._id || editingJob.id;
            const updated = await updateJob(jobId, {
                jobDescription: editForm.jobDescription,
                amount: editForm.amount,
                odometer: editForm.odometer,
                date: editForm.date
            });

            // Update local state
            setJobs(jobs.map(j => (j._id === jobId || j.id === jobId) ? { ...j, ...updated } : j));
            setEditingJob(null);
        } catch (err) {
            setEditError(err.message || 'Failed to update job');
        }
    };

    // Edit Customer Logic
    const [isEditingCustomer, setIsEditingCustomer] = useState(false);
    const [customerForm, setCustomerForm] = useState({});
    const [customerError, setCustomerError] = useState('');

    const startEditCustomer = () => {
        setCustomerForm({
            name: customer.fullName || customer['Full Name'] || customer.full_name || customer.name || '',
            nic: customer.nicNumber || customer['NIC Number'] || customer.nic_number || customer.nic || '',
            phone: customer.telephoneNumber || customer['Telephone Number'] || customer.telephone_number || customer.phone || '',
            address: customer.address || customer['Address'] || '',
            tin: customer.tinNumber || customer['TIN Number'] || customer.tin_number || customer.tin || '',
            dob: customer.dob || customer['Date of Birth'] || customer.date_of_birth || ''
        });
        setIsEditingCustomer(true);
        setCustomerError('');
    };

    const handleUpdateCustomer = async (e) => {
        e.preventDefault();
        setCustomerError('');
        try {
            const updated = await updateCustomer(id, {
                fullName: customerForm.name,
                nicNumber: customerForm.nic,
                phone: customerForm.phone, // Changed from telephoneNumber to phone to match Schema
                address: customerForm.address,
                tinNumber: customerForm.tin,
                dob: customerForm.dob
            });

            // Map the backend response fields to the frontend state structure
            const updatedState = {
                ...customer,
                ...updated,
                'Full Name': updated.fullName || customerForm.name,
                'NIC Number': updated.nicNumber || customerForm.nic,
                'Telephone Number': updated.phone || customerForm.phone,
                'Address': updated.address || customerForm.address,
                'TIN Number': updated.tinNumber || customerForm.tin,
                'Date of Birth': updated.dob || customerForm.dob
            };

            setCustomer(updatedState);
            setIsEditingCustomer(false);
            alert("Customer details updated successfully!"); // Feedback to user
        } catch (err) {
            setCustomerError(err.message);
        }
    };

    // Edit Vehicle Logic
    const [isEditingVehicle, setIsEditingVehicle] = useState(false);
    const [vehicleForm, setVehicleForm] = useState({});
    const [vehicleError, setVehicleError] = useState('');

    const startEditVehicle = () => {
        if (!selectedVehicle) return;
        setVehicleForm({
            make: selectedVehicle.make || '',
            model: selectedVehicle.model || '',
            plate: selectedVehicle.plateNumber || '',
            frame: selectedVehicle.frameNumber || '',
            engine: selectedVehicle.engineNumber || '',
            manufactureYear: selectedVehicle.manufactureYear || '',
            registeredYear: selectedVehicle.registeredYear || ''
        });
        setIsEditingVehicle(true);
        setVehicleError('');
    };

    const handleUpdateVehicle = async (e) => {
        e.preventDefault();
        setVehicleError('');
        try {
            const vehicleId = selectedVehicle._id || selectedVehicle.id;
            if (!vehicleId) {
                throw new Error("Vehicle ID is missing. Cannot update.");
            }
            const updated = await updateVehicle(vehicleId, {
                make: vehicleForm.make,
                model: vehicleForm.model,
                plateNumber: vehicleForm.plate,
                frameNumber: vehicleForm.frame,
                engineNumber: vehicleForm.engine,
                manufactureYear: vehicleForm.manufactureYear,
                registeredYear: vehicleForm.registeredYear
            });

            // Update local state
            const updatedList = vehicles.map(v => (v.id === updated.id || v._id === updated._id) ? updated : v);
            setVehicles(updatedList);
            setSelectedVehicle(updated);
            setIsEditingVehicle(false);
        } catch (err) {
            setVehicleError(err.message);
        }
    };
    const generatePDF = () => {
        if (!selectedVehicle || !customer) return;

        const doc = new jsPDF();
        const plateNumber = selectedVehicle.plateNumber;
        const customerName = customer.fullName || customer['Full Name'];

        // Add Logo or Header
        doc.setFontSize(22);
        doc.setTextColor(2, 132, 199); // primary color
        doc.text('CVMS - Service History Report', 105, 20, { align: 'center' });

        doc.setFontSize(10);
        doc.setTextColor(100, 116, 139);
        doc.text(`Generated on: ${new Date().toLocaleString()}`, 105, 28, { align: 'center' });

        // Vehicle & Owner Info Section
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.5);
        doc.line(20, 35, 190, 35);

        doc.setFontSize(14);
        doc.setTextColor(30, 41, 59);
        doc.text('Vehicle & Owner Information', 20, 45);

        doc.setFontSize(10);
        doc.text(`Owner Name: ${customerName}`, 20, 55);
        doc.text(`NIC Number: ${customer.nicNumber || 'N/A'}`, 20, 62);
        doc.text(`Vehicle Plate: ${plateNumber}`, 120, 55);
        doc.text(`Make/Model: ${selectedVehicle.make} ${selectedVehicle.model}`, 120, 62);
        doc.text(`Frame Number: ${selectedVehicle.frameNumber}`, 20, 69);
        doc.text(`Engine Number: ${selectedVehicle.engineNumber}`, 120, 69);

        doc.line(20, 75, 190, 75);

        // Service History Table
        doc.setFontSize(14);
        doc.text('Detailed Service History', 20, 85);

        const tableColumn = ["Date", "Service Center", "KM Reading", "Description", "Amount (LKR)"];
        const tableRows = jobs.map(job => [
            job.date ? new Date(job.date).toLocaleDateString() : 'N/A',
            job.centerId?.name || 'N/A',
            job.odometer ? `${job.odometer} KM` : 'N/A',
            job.jobDescription || 'N/A',
            Number(job.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })
        ]);

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: 90,
            theme: 'striped',
            headStyles: { fillColor: [2, 132, 199], textColor: 255 },
            styles: { fontSize: 9, cellPadding: 4 },
            alternateRowStyles: { fillColor: [248, 250, 252] }
        });

        // Calculate and add Total Expenditure section
        const totalExpenditure = jobs.reduce((sum, job) => sum + Number(job.amount || 0), 0);
        const finalY = doc.lastAutoTable.finalY + 10;

        // Draw summary box
        doc.setDrawColor(2, 132, 199);
        doc.setFillColor(248, 250, 252);
        doc.rect(130, finalY, 60, 15, 'FD');
        
        doc.setFontSize(10);
        doc.setTextColor(100, 116, 139);
        doc.text('TOTAL EXPENDITURE', 160, finalY + 6, { align: 'center' });
        
        doc.setFontSize(12);
        doc.setTextColor(30, 41, 59);
        doc.setFont('helvetica', 'bold');
        doc.text(`LKR ${totalExpenditure.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, 160, finalY + 12, { align: 'center' });
        doc.setFont('helvetica', 'normal');

        // Add Footer
        const pageCount = doc.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(148, 163, 184);
            doc.text(`Page ${i} of ${pageCount}`, 105, 285, { align: 'center' });
            doc.text('Centralized Vehicle Management System (CVMS)', 20, 285);
        }

        doc.save(`Service_History_${plateNumber}.pdf`);
    };



    if (!canView) return (
        <div className="animate-fade-in" style={{ padding: '2rem', textAlign: 'center' }}>
            <h2>Access Denied</h2>
            <p>You do not have permission to view this history.</p>
            <button onClick={() => navigate('/login')} className="btn btn-primary" style={{ marginTop: '1rem' }}>Back to Login</button>
        </div>
    );

    if (error) return (
        <div className="animate-fade-in" style={{ padding: '2rem', textAlign: 'center', color: 'red' }}>
            <h3>Error Loading History</h3>
            <p>{error}</p>
            <button onClick={() => navigate(-1)} className="btn btn-primary" style={{ marginTop: '1rem' }}>Go Back</button>
        </div>
    );

    if (!customer) return <div className="animate-fade-in" style={{ padding: '2rem' }}><h3>Loading history...</h3></div>;

    const content = (
        <div className="animate-fade-in">
            <div style={{
                marginBottom: '2rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1.5rem',
                flexWrap: 'wrap',
                backgroundColor: 'white',
                padding: '1.5rem',
                borderRadius: '16px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button onClick={() => navigate(-1)} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <ArrowLeft size={18} /> Back
                        </button>
                        <button onClick={() => navigate(user?.role === 'customer' ? '/customer/dashboard' : '/')} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Home size={18} /> Main Menu
                        </button>
                    </div>
                </div>

                {isAdmin && (
                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                        <button
                            onClick={generatePDF}
                            className="btn btn-outline"
                            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderColor: '#0284c7', color: '#0284c7' }}
                        >
                            <Download size={18} /> Generate PDF Report
                        </button>
                        <button
                            onClick={() => setIsAddingVehicle(!isAddingVehicle)}
                            className={`btn ${isAddingVehicle ? 'btn-outline' : 'btn-primary'}`}
                            style={{ minWidth: '160px' }}
                        >
                            {isAddingVehicle ? 'Cancel Registration' : '+ Register New Vehicle'}
                        </button>
                    </div>
                )}
            </div>

            {isAdmin && isAddingVehicle && (
                <div className="card animate-fade-in" style={{
                    marginBottom: '2rem',
                    border: 'none',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
                    padding: '2rem',
                    borderRadius: '16px',
                    background: 'linear-gradient(to bottom right, #ffffff, #f8fafc)'
                }}>
                    <h3 style={{ marginBottom: '2rem', fontSize: '1.25rem', color: '#334155', borderBottom: '2px solid #E2E8F0', paddingBottom: '1rem' }}>
                        Register New Vehicle for <span style={{ color: 'var(--primary-color)' }}>{customer['Full Name']}</span>
                    </h3>
                    <form onSubmit={handleAddVehicle} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
                        <div className="form-group">
                            <label className="form-label" style={{ fontWeight: 600, color: '#475569', marginBottom: '0.5rem', display: 'block' }}>Make</label>
                            <input
                                type="text" className="form-input" required
                                value={newVehicle.vehicleName}
                                onChange={e => setNewVehicle({ ...newVehicle, vehicleName: e.target.value })}
                                placeholder="e.g. Toyota"
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label" style={{ fontWeight: 600, color: '#475569', marginBottom: '0.5rem', display: 'block' }}>Model</label>
                            <input
                                type="text" className="form-input" required
                                value={newVehicle.model}
                                onChange={e => setNewVehicle({ ...newVehicle, model: e.target.value })}
                                placeholder="e.g. Corolla"
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label" style={{ fontWeight: 600, color: '#475569', marginBottom: '0.5rem', display: 'block' }}>Plate Number</label>
                            <input
                                type="text" className="form-input" required
                                value={newVehicle.vehicleNumber}
                                onChange={e => setNewVehicle({ ...newVehicle, vehicleNumber: e.target.value })}
                                placeholder="ABC-1234"
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label" style={{ fontWeight: 600, color: '#475569', marginBottom: '0.5rem', display: 'block' }}>Frame Number</label>
                            <input
                                type="text" className="form-input" required
                                value={newVehicle.frameNumber}
                                onChange={e => setNewVehicle({ ...newVehicle, frameNumber: e.target.value })}
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label" style={{ fontWeight: 600, color: '#475569', marginBottom: '0.5rem', display: 'block' }}>Engine Number</label>
                            <input
                                type="text" className="form-input" required
                                value={newVehicle.engineNumber}
                                onChange={e => setNewVehicle({ ...newVehicle, engineNumber: e.target.value })}
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label" style={{ fontWeight: 600, color: '#475569', marginBottom: '0.5rem', display: 'block' }}>Manufacture Year</label>
                            <input
                                type="number" className="form-input"
                                value={newVehicle.manufactureYear}
                                onChange={e => setNewVehicle({ ...newVehicle, manufactureYear: e.target.value })}
                                placeholder="YYYY"
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label" style={{ fontWeight: 600, color: '#475569', marginBottom: '0.5rem', display: 'block' }}>Registered Year</label>
                            <input
                                type="number" className="form-input"
                                value={newVehicle.registeredYear}
                                onChange={e => setNewVehicle({ ...newVehicle, registeredYear: e.target.value })}
                                placeholder="YYYY"
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                            />
                        </div>
                        <div style={{ gridColumn: '1 / -1', marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {regError && <div style={{ padding: '0.75rem', backgroundColor: '#FEE2E2', color: '#DC2626', borderRadius: '8px', fontSize: '0.9rem' }}>{regError}</div>}
                            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '1rem', fontSize: '1.1rem', fontWeight: 600, boxShadow: '0 4px 6px -1px rgba(var(--primary-rgb), 0.4)' }}>
                                Register New Vehicle
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {regSuccess && <div style={{ padding: '1rem', backgroundColor: '#D1FAE5', color: '#065F46', borderRadius: '8px', marginBottom: '2rem' }}>{regSuccess}</div>}

            <div style={{ marginBottom: '4rem' }}>
                {isAdmin && (
                    <div style={{ marginBottom: '2.5rem', display: 'flex', justifyContent: 'flex-start' }}>
                        <button onClick={startEditCustomer} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Edit2 size={16} /> Edit Customer Details
                        </button>
                    </div>
                )}
                <h4 style={{ marginBottom: '1rem' }}>Select Vehicle to View History:</h4>
                <div style={{ display: 'flex', gap: '1.5rem', overflowX: 'auto', paddingBottom: '1rem' }}>
                    {vehicles.length === 0 ? <p>No vehicles registered for this customer.</p> :
                        vehicles.map(v => (
                            <button
                                key={v.id}
                                onClick={() => setSelectedVehicle(v)}
                                style={{
                                    padding: '0.75rem 1.5rem',
                                    borderRadius: '10px',
                                    border: selectedVehicle?.id === v.id ? '2px solid var(--primary-color)' : '1px solid #E2E8F0',
                                    backgroundColor: selectedVehicle?.id === v.id ? '#EFF6FF' : 'white',
                                    color: selectedVehicle?.id === v.id ? 'var(--primary-color)' : 'var(--text-primary)',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    whiteSpace: 'nowrap'
                                }}
                            >
                                {v.plateNumber}
                            </button>
                        ))}
                </div>
            </div>

            {selectedVehicle && (
                <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                        <div className="card">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #eee', paddingBottom: '0.5rem' }}>
                                <h4 style={{ margin: 0 }}>Vehicle Information</h4>
                                {isAdmin && <button onClick={startEditVehicle} className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Edit2 size={14} /> Edit</button>}
                            </div>
                            <div style={infoGrid}>
                                <span style={labelStyle}>Make/Model:</span> <span>{selectedVehicle.make} {selectedVehicle.model}</span>
                                <span style={labelStyle}>Plate No:</span> <span style={{ fontWeight: 600 }}>{selectedVehicle.plateNumber}</span>
                                <span style={labelStyle}>Frame No:</span> <span style={{ fontFamily: 'monospace' }}>{selectedVehicle.frameNumber}</span>
                                <span style={labelStyle}>Engine No:</span> <span style={{ fontFamily: 'monospace' }}>{selectedVehicle.engineNumber}</span>
                                <span style={labelStyle}>Manufactured:</span> <span>{selectedVehicle.manufactureYear || 'N/A'}</span>
                                <span style={labelStyle}>Registered:</span> <span>{selectedVehicle.registeredYear || 'N/A'}</span>
                            </div>

                            {/* Previous Owners Section */}
                            {selectedVehicle.ownershipHistory && selectedVehicle.ownershipHistory.length > 0 && (
                                <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #E2E8F0' }}>
                                    <h5 style={{ margin: '0 0 0.5rem 0', color: '#64748B', fontSize: '0.95rem' }}>Ownership History</h5>
                                    <table style={{ width: '100%', fontSize: '0.9rem', borderCollapse: 'collapse' }}>
                                        <thead>
                                            <tr style={{ textAlign: 'left', color: '#94A3B8', borderBottom: '1px solid #E2E8F0' }}>
                                                <th style={{ padding: '0.5rem 0', fontWeight: 600 }}>Previous Owner</th>
                                                <th style={{ padding: '0.5rem 0', fontWeight: 600, textAlign: 'right' }}>Transfer Date</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {[...selectedVehicle.ownershipHistory].reverse().map((history, idx) => (
                                                <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                    <td style={{ padding: '0.5rem 0', color: '#475569', fontWeight: 500 }}>
                                                        {history.customerId?.fullName || history.customerId?.name || 'Unknown'}
                                                    </td>
                                                    <td style={{ padding: '0.5rem 0', color: '#64748B', textAlign: 'right' }}>
                                                        {new Date(history.transferDate).toLocaleDateString()}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>

                    <div style={{ marginTop: '3rem' }}>
                        <h3 style={{ marginBottom: '1.5rem', fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <History size={24} color="var(--primary-color)" />
                            Service Logs ({jobs.length})
                        </h3>
                    <div className="card" style={{ padding: '0', overflow: 'hidden', marginTop: '1rem' }}>
                        {jobs.length === 0 ? (
                            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                                No service history recorded for this vehicle.
                            </div>
                        ) : (
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead style={{ backgroundColor: '#F8FAFC' }}>
                                    <tr>
                                        <th style={thStyle}>Date</th>
                                        <th style={thStyle}>Service Center</th>
                                        <th style={thStyle}>KM Reading</th>
                                        <th style={thStyle}>Job Description</th>
                                        <th style={thStyle}>Invoice Amount</th>
                                        {isAdmin && <th style={{ ...thStyle, textAlign: 'center' }}>Action</th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {jobs.map((job, i) => (
                                        <tr key={i} style={{ borderBottom: '1px solid #E2E8F0' }}>
                                            <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                                                {job.date ? new Date(job.date).toLocaleDateString() : 'N/A'}
                                            </td>
                                            <td style={{ ...tdStyle, fontWeight: 600 }}>{job.centerId?.name || 'N/A'}</td>
                                            <td style={{ ...tdStyle, fontWeight: 700, color: '#475569' }}>{job.odometer ? `${job.odometer} KM` : 'N/A'}</td>
                                            <td style={tdStyle}>{job.jobDescription}</td>
                                            <td style={{ ...tdStyle, fontWeight: 600, color: 'var(--primary-color)' }}>
                                                LKR {Number(job.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                            </td>
                                            {isAdmin && (
                                                <td style={{ ...tdStyle, textAlign: 'center' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                                                        <button onClick={() => startEdit(job)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary-color)' }} title="Edit Log">
                                                            <Edit2 size={20} />
                                                        </button>
                                                        <button onClick={() => handleDelete(job.id || job._id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }} title="Delete Log">
                                                            <Trash2 size={20} />
                                                        </button>
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                    </div>

                    {/* Edit Job Modal */}
                    {editingJob && (
                        <div style={{
                            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                            backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
                        }}>
                            <div className="card animate-fade-in" style={{ width: '90%', maxWidth: '500px', backgroundColor: 'white' }}>
                                <h3 style={{ marginBottom: '1.5rem' }}>Edit Service Log</h3>
                                {editError && <div className="form-error" style={{ marginBottom: '1rem' }}>{editError}</div>}
                                <form onSubmit={handleUpdateJob}>
                                    <div className="form-group">
                                        <label className="form-label">Job Description</label>
                                        <textarea
                                            className="form-input"
                                            rows="3"
                                            value={editForm.jobDescription}
                                            onChange={e => setEditForm({ ...editForm, jobDescription: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                        <div className="form-group">
                                            <label className="form-label">KM Reading</label>
                                            <input
                                                type="number"
                                                className="form-input"
                                                value={editForm.odometer}
                                                onChange={e => setEditForm({ ...editForm, odometer: e.target.value })}
                                                required
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Service Date</label>
                                            <input
                                                type="date"
                                                className="form-input"
                                                value={editForm.date}
                                                onChange={e => setEditForm({ ...editForm, date: e.target.value })}
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Invoice Amount (LKR)</label>
                                        <input
                                            type="number"
                                            className="form-input"
                                            value={editForm.amount}
                                            onChange={e => setEditForm({ ...editForm, amount: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
                                        <button type="button" onClick={cancelEdit} className="btn btn-outline">Cancel</button>
                                        <button type="submit" className="btn btn-primary">Save Changes</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Edit Customer Modal */}
            {isEditingCustomer && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
                }}>
                    <div className="card animate-fade-in" style={{ width: '90%', maxWidth: '500px', backgroundColor: 'white', maxHeight: '90vh', overflowY: 'auto' }}>
                        <h3 style={{ marginBottom: '1.5rem' }}>Edit Customer Details</h3>
                        {customerError && <div className="form-error" style={{ marginBottom: '1rem' }}>{customerError}</div>}
                        <form onSubmit={handleUpdateCustomer}>
                            <div className="form-group">
                                <label className="form-label">Full Name</label>
                                <input className="form-input" value={customerForm.name || ''} onChange={e => setCustomerForm({ ...customerForm, name: e.target.value })} required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Address</label>
                                <textarea className="form-input" rows="2" value={customerForm.address || ''} onChange={e => setCustomerForm({ ...customerForm, address: e.target.value })} required />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div className="form-group">
                                    <label className="form-label">Phone</label>
                                    <input className="form-input" value={customerForm.phone || ''} onChange={e => setCustomerForm({ ...customerForm, phone: e.target.value })} required />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">NIC</label>
                                    <input className="form-input" value={customerForm.nic || ''} onChange={e => setCustomerForm({ ...customerForm, nic: e.target.value })} required />
                                </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div className="form-group">
                                    <label className="form-label">TIN</label>
                                    <input className="form-input" value={customerForm.tin || ''} onChange={e => setCustomerForm({ ...customerForm, tin: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">DOB</label>
                                    <input className="form-input" type="date" value={customerForm.dob || ''} onChange={e => setCustomerForm({ ...customerForm, dob: e.target.value })} />
                                </div>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
                                <button type="button" onClick={() => setIsEditingCustomer(false)} className="btn btn-outline">Cancel</button>
                                <button type="submit" className="btn btn-primary">Save Changes</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Vehicle Modal */}
            {isEditingVehicle && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
                }}>
                    <div className="card animate-fade-in" style={{ width: '90%', maxWidth: '500px', backgroundColor: 'white', maxHeight: '90vh', overflowY: 'auto' }}>
                        <h3 style={{ marginBottom: '1.5rem' }}>Edit Vehicle Details</h3>
                        {vehicleError && <div className="form-error" style={{ marginBottom: '1rem' }}>{vehicleError}</div>}
                        <form onSubmit={handleUpdateVehicle}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div className="form-group">
                                    <label className="form-label">Make</label>
                                    <input className="form-input" value={vehicleForm.make} onChange={e => setVehicleForm({ ...vehicleForm, make: e.target.value })} required />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Model</label>
                                    <input className="form-input" value={vehicleForm.model} onChange={e => setVehicleForm({ ...vehicleForm, model: e.target.value })} required />
                                </div>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Plate Number</label>
                                <input className="form-input" value={vehicleForm.plate} onChange={e => setVehicleForm({ ...vehicleForm, plate: e.target.value })} required />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div className="form-group">
                                    <label className="form-label">Frame No</label>
                                    <input className="form-input" value={vehicleForm.frame} onChange={e => setVehicleForm({ ...vehicleForm, frame: e.target.value })} required />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Engine No</label>
                                    <input className="form-input" value={vehicleForm.engine} onChange={e => setVehicleForm({ ...vehicleForm, engine: e.target.value })} required />
                                </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div className="form-group">
                                    <label className="form-label">Manufactured</label>
                                    <input className="form-input" type="number" value={vehicleForm.manufactureYear} onChange={e => setVehicleForm({ ...vehicleForm, manufactureYear: e.target.value })} placeholder="YYYY" />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Registered</label>
                                    <input className="form-input" type="number" value={vehicleForm.registeredYear} onChange={e => setVehicleForm({ ...vehicleForm, registeredYear: e.target.value })} placeholder="YYYY" />
                                </div>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
                                <button type="button" onClick={() => setIsEditingVehicle(false)} className="btn btn-outline">Cancel</button>
                                <button type="submit" className="btn btn-primary">Save Changes</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );

    if (isAdmin) {
        return <AdminLayout>{content}</AdminLayout>;
    }

    return (
        <div className="animate-fade-in" style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
            {content}
        </div>
    );
};

const infoGrid = {
    display: 'grid',
    gridTemplateColumns: '120px 1fr',
    gap: '0.75rem',
    fontSize: '0.95rem'
};

const labelStyle = {
    fontWeight: 600,
    color: 'var(--text-secondary)'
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
    verticalAlign: 'top'
};

export default VehicleHistory;
