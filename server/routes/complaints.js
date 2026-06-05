import express from 'express';
import Complaint from '../models/Complaint.js';

const router = express.Router();

// Get all complaints (Admin View)
router.get('/', async (req, res) => {
    try {
        const complaints = await Complaint.find().sort({ date: -1 });
        res.json(complaints);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Create a new complaint (Customer/Service Center/Admin)
router.post('/', async (req, res) => {
    const { senderId, senderRole, senderName, subject, message, recipientId, recipientRole, recipientName } = req.body;
    try {
        const newComplaint = new Complaint({
            senderId,
            senderRole,
            senderName,
            subject,
            message,
            recipientId: recipientId || 'admin',
            recipientRole: recipientRole || 'admin',
            recipientName: recipientName || 'System Administrator'
        });
        await newComplaint.save();
        res.status(201).json(newComplaint);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Mark as read
router.put('/:id/read', async (req, res) => {
    try {
        const complaint = await Complaint.findById(req.params.id);
        if (complaint) {
            complaint.read = true;
            await complaint.save();
            res.json(complaint);
        } else {
            res.status(404).json({ message: 'Complaint not found' });
        }
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Delete complaint
router.delete('/:id', async (req, res) => {
    try {
        await Complaint.findByIdAndDelete(req.params.id);
        res.json({ message: 'Complaint deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get messages for a specific recipient (Customer/Service Center)
router.get('/recipient/:userId', async (req, res) => {
    try {
        const messages = await Complaint.find({ recipientId: req.params.userId }).sort({ date: -1 });
        res.json(messages);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

export default router;
