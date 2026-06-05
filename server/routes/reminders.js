
import express from 'express';
import Reminder from '../models/Reminder.js';

const router = express.Router();

// GET all reminders
router.get('/', async (req, res) => {
    try {
        const reminders = await Reminder.find().sort({ date: 1 });
        res.json(reminders);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST new reminder
router.post('/', async (req, res) => {
    try {
        const { title, description, date } = req.body;
        const newReminder = new Reminder({ title, description, date });
        const savedReminder = await newReminder.save();
        res.status(201).json(savedReminder);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Update reminder
router.put('/:id', async (req, res) => {
    try {
        const updatedReminder = await Reminder.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );
        res.json(updatedReminder);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE reminder
router.delete('/:id', async (req, res) => {
    try {
        await Reminder.findByIdAndDelete(req.params.id);
        res.json({ message: 'Reminder deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

export default router;
