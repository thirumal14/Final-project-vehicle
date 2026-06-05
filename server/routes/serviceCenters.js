import express from 'express';
const router = express.Router();
import ServiceCenter from '../models/ServiceCenter.js';

// Get all centers
router.get('/', async (req, res) => {
    try {
        const centers = await ServiceCenter.find();
        res.json(centers);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Create a center
router.post('/', async (req, res) => {
    try {
        const center = new ServiceCenter(req.body);
        const newCenter = await center.save();
        res.status(201).json(newCenter);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Login
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const center = await ServiceCenter.findOne({ username, password });
        if (!center) return res.status(401).json({ message: 'Invalid credentials' });
        res.json(center);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Delete a center
router.delete('/:id', async (req, res) => {
    try {
        const center = await ServiceCenter.findByIdAndDelete(req.params.id);
        if (!center) return res.status(404).json({ message: 'Service Center not found' });
        res.json({ message: 'Service Center deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

export default router;
