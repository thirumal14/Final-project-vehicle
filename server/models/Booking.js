import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    centerId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceCenter', required: true },
    vehiclePlate: { type: String, required: true },
    jobType: { type: String, required: true },   // e.g. "General Service", "Electrical Repair"
    description: { type: String, required: true },
    preferredDate: { type: String, required: true },   // YYYY-MM-DD
    status: { type: String, enum: ['pending', 'confirmed', 'declined'], default: 'pending' },
    centerNote: { type: String, default: '' },      // Note from service center on confirm/decline
    bookedBy: { type: String, enum: ['customer', 'center'], default: 'customer' },

}, { timestamps: true });

const Booking = mongoose.model('Booking', bookingSchema);
export default Booking;
