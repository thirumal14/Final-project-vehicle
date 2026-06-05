import mongoose from 'mongoose';

const serviceCenterSchema = new mongoose.Schema({
    name: { type: String, required: true },
    ownerName: { type: String, required: true },
    brNumber: { type: String, required: true, unique: true },
    tin: { type: String },
    isPartnership: { type: Boolean, default: false },
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, default: 'service-center' }
}, { timestamps: true });

const ServiceCenter = mongoose.model('ServiceCenter', serviceCenterSchema);
export default ServiceCenter;
