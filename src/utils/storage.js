const API_BASE_URL = 'http://localhost:5001/api';

export const API_URL = API_BASE_URL;

const handleResponse = async (response) => {
    if (!response.ok) {
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
            const error = await response.json();
            throw new Error(error.message || 'API request failed');
        } else {
            const text = await response.text();
            console.error('API Non-JSON Error:', text);
            throw new Error(`API Request Failed (${response.status}): ${response.statusText}`);
        }
    }
    return response.json();
};

export const getCustomers = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/customers`);
        const customers = await handleResponse(response);

        // Fetch vehicles for each customer to get counts
        let vehicles = [];
        try {
            const vResponse = await fetch(`${API_BASE_URL}/vehicles`);
            vehicles = await handleResponse(vResponse);
        } catch (vErr) {
            console.warn('Failed to fetch vehicles for counts:', vErr);
            // Continue without vehicle counts (they will be 0)
        }

        return customers.map(c => ({
            ...c,
            vehicleCount: vehicles.filter(v =>
                (v.customerId && (v.customerId === c._id || v.customerId._id === c._id))
            ).length
        }));
    } catch (error) {
        console.error('Error fetching customers:', error);
        throw error; // Propagate error to UI
    }
};

export const deleteCustomer = async (customerId) => {
    try {
        const response = await fetch(`${API_BASE_URL}/customers/${customerId}`, {
            method: 'DELETE'
        });
        return handleResponse(response);
    } catch (error) {
        console.error('Error deleting customer:', error);
        throw error;
    }
};

export const saveCustomer = async (customer) => {
    try {
        // Create customer record
        const customerData = {
            fullName: customer.name,
            nicNumber: customer.nic,
            dob: customer.dob,
            phone: customer.phone,
            tinNumber: customer.tin,
            address: customer.address,
            username: customer.username,
            password: customer.password,
            profilePhoto: customer.profilePhoto || '',
            role: 'customer'
        };

        const response = await fetch(`${API_BASE_URL}/customers`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(customerData)
        });
        const savedCustomer = await handleResponse(response);

        // Add first vehicle only if vehicle data is provided
        if (customer.vehicleNumber) {
            await addVehicle({
                customerId: savedCustomer._id,
                vehicleName: customer.vehicleName,
                model: customer.model,
                vehicleNumber: customer.vehicleNumber,
                frameNumber: customer.frameNumber,
                engineNumber: customer.engineNumber,
                manufactureYear: customer.manufactureYear,
                registeredYear: customer.registeredYear
            });
        }

        return savedCustomer; // Return the full saved customer object (including _id)
    } catch (error) {
        console.error('Error saving customer:', error);
        throw error;
    }
};

export const getServiceCenters = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/service-centers`);
        return handleResponse(response);
    } catch (error) {
        console.error('Error fetching service centers:', error);
        return [];
    }
};

export const saveServiceCenter = async (center) => {
    try {
        const username = center.brNumber;
        const password = center.centerName.toLowerCase().replace(/\s+/g, '') + '123';

        const centerData = {
            name: center.centerName,
            ownerName: center.ownerName,
            brNumber: center.brNumber,
            tin: center.tin || null,
            isPartnership: center.isPartnership,
            username,
            password,
            role: 'service-center'
        };

        const response = await fetch(`${API_BASE_URL}/service-centers`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(centerData)
        });
        return handleResponse(response);
    } catch (error) {
        console.error('Error saving service center:', error);
        throw error;
    }
};

export const deleteServiceCenter = async (centerId) => {
    try {
        const response = await fetch(`${API_BASE_URL}/service-centers/${centerId}`, {
            method: 'DELETE'
        });
        return handleResponse(response);
    } catch (error) {
        console.error('Error deleting service center:', error);
        throw error;
    }
};

export const getJobs = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/jobs`);
        return handleResponse(response);
    } catch (error) {
        console.error('Error fetching jobs:', error);
        return [];
    }
};

export const getJobsByCenter = async (centerId) => {
    try {
        const response = await fetch(`${API_BASE_URL}/jobs/center/${centerId}`);
        return handleResponse(response);
    } catch (error) {
        console.error('Error fetching center jobs:', error);
        return [];
    }
};

export const saveJob = async (job) => {
    try {
        const response = await fetch(`${API_BASE_URL}/jobs`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(job)
        });
        return handleResponse(response);
    } catch (error) {
        console.error('Error saving job:', error);
        throw error;
    }
};

export const deleteJob = async (jobId) => {
    try {
        const response = await fetch(`${API_BASE_URL}/jobs/${jobId}`, {
            method: 'DELETE'
        });
        return handleResponse(response);
    } catch (error) {
        console.error('Error deleting job:', error);
        throw error;
    }
};

export const updateJob = async (jobId, jobData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/jobs/${jobId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(jobData)
        });
        return handleResponse(response);
    } catch (error) {
        console.error('Error updating job:', error);
        throw error;
    }
};


export const addVehicle = async (vehicleData) => {
    try {
        const data = {
            customerId: vehicleData.customerId,
            make: vehicleData.vehicleName,
            model: vehicleData.model,
            plateNumber: vehicleData.vehicleNumber,
            frameNumber: vehicleData.frameNumber,
            engineNumber: vehicleData.engineNumber,
            manufactureYear: vehicleData.manufactureYear,
            registeredYear: vehicleData.registeredYear
        };
        const response = await fetch(`${API_BASE_URL}/vehicles`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return handleResponse(response);
    } catch (error) {
        console.error('Error adding vehicle:', error);
        throw error;
    }
};

export const clearData = () => {
    localStorage.removeItem('vss_user');
};

export const updateCustomer = async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/customers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    return handleResponse(response);
};

export const updateVehicle = async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/vehicles/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    return handleResponse(response);
};

export const transferVehicle = async (vehicleId, newCustomerId, notes) => {
    try {
        const response = await fetch(`${API_BASE_URL}/vehicles/transfer/${vehicleId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ newCustomerId, notes })
        });
        return handleResponse(response);
    } catch (error) {
        console.error('Error transferring vehicle:', error);
        throw error;
    }
};

export const getComplaints = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/complaints`);
        return handleResponse(response);
    } catch (error) {
        console.error('Error fetching complaints:', error);
        return [];
    }
};

export const sendComplaint = async (complaintData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/complaints`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(complaintData)
        });
        return handleResponse(response);
    } catch (error) {
        console.error('Error sending complaint:', error);
        throw error;
    }
};

export const deleteComplaint = async (id) => {
    try {
        const response = await fetch(`${API_BASE_URL}/complaints/${id}`, {
            method: 'DELETE'
        });
        return handleResponse(response);
    } catch (error) {
        console.error('Error deleting complaint:', error);
        throw error;
    }
};

export const markComplaintAsRead = async (id) => {
    try {
        const response = await fetch(`${API_BASE_URL}/complaints/${id}/read`, {
            method: 'PUT'
        });
        return handleResponse(response);
    } catch (error) {
        console.error('Error marking complaint as read:', error);
        throw error;
    }
};

export const getMessagesForUser = async (userId) => {
    try {
        const response = await fetch(`${API_BASE_URL}/complaints/recipient/${userId}`);
        return handleResponse(response);
    } catch (error) {
        console.error('Error fetching user messages:', error);
        return [];
    }
};
