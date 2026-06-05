import express from 'express';
const router = express.Router();
import Customer from '../models/Customer.js';
import Vehicle from '../models/Vehicle.js';

// Get all customers
router.get('/', async (req, res) => {
    try {
        const customers = await Customer.find();
        res.json(customers);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get customer by NIC
router.get('/by-nic/:nic', async (req, res) => {
    try {
        const customer = await Customer.findOne({ nicNumber: req.params.nic });
        if (!customer) return res.status(404).json({ message: 'Customer not found' });
        res.json(customer);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get customer by ID
router.get('/:id', async (req, res) => {
    try {
        const customer = await Customer.findById(req.params.id);
        if (!customer) return res.status(404).json({ message: 'Customer not found' });
        res.json(customer);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Create a customer
router.post('/', async (req, res) => {
    try {
        const customer = new Customer(req.body);
        const newCustomer = await customer.save();
        res.status(201).json(newCustomer);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Update customer details
router.put('/:id', async (req, res) => {
    try {
        const updatedCustomer = await Customer.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updatedCustomer) return res.status(404).json({ message: 'Customer not found' });
        res.json(updatedCustomer);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Login
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const customer = await Customer.findOne({ username, password });
        if (!customer) return res.status(401).json({ message: 'Invalid credentials' });
        res.json(customer);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Delete customer
router.delete('/:id', async (req, res) => {
    try {
        const customer = await Customer.findByIdAndDelete(req.params.id);
        if (!customer) return res.status(404).json({ message: 'Customer not found' });

        // Delete associated vehicles
        await Vehicle.deleteMany({ customerId: req.params.id });

        res.json({ message: 'Customer and associated vehicles deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

export default router;
