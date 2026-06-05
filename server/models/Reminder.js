
import mongoose from 'mongoose';

const ReminderSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String },
    date: { type: Date, required: true }, // Stores the date of the reminder
    createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Reminder', ReminderSchema);
