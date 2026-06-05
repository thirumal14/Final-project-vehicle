import express from 'express';
const router = express.Router();
import Booking from '../models/Booking.js';
import ServiceCenter from '../models/ServiceCenter.js';

// Customer: Create a new booking
router.post('/', async (req, res) => {
    try {
        const booking = new Booking(req.body);
        const saved = await booking.save();
        const populated = await Booking.findById(saved._id)
            .populate('customerId', 'fullName phone')
            .populate('centerId', 'name');
        res.status(201).json(populated);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Customer: Get all bookings for a customer
router.get('/customer/:customerId', async (req, res) => {
    try {
        const bookings = await Booking.find({ customerId: req.params.customerId })
            .populate('centerId', 'name')
            .sort({ createdAt: -1 });
        res.json(bookings);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Service Center: Get all bookings for a center
router.get('/center/:centerId', async (req, res) => {
    try {
        const bookings = await Booking.find({ centerId: req.params.centerId })
            .populate('customerId', 'fullName phone')
            .sort({ createdAt: -1 });
        res.json(bookings);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Service Center: Confirm or decline a booking
router.patch('/:id/status', async (req, res) => {
    try {
        const { status, centerNote } = req.body;
        if (!['confirmed', 'declined'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }
        const booking = await Booking.findByIdAndUpdate(
            req.params.id,
            { status, centerNote: centerNote || '' },
            { new: true }
        ).populate('customerId', 'fullName phone').populate('centerId', 'name');

        if (!booking) return res.status(404).json({ message: 'Booking not found' });
        res.json(booking);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get all service centers (for customer dropdown)
router.get('/centers', async (req, res) => {
    try {
        const centers = await ServiceCenter.find({}, 'name _id');
        res.json(centers);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

export default router;
