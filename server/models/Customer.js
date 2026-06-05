import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    nicNumber: { type: String, required: true, unique: true },
    dob: { type: String, required: true },
    phone: { type: String, required: true },
    tinNumber: { type: String },
    address: { type: String, required: true },
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    profilePhoto: { type: String, default: '' },
    role: { type: String, default: 'customer' }
}, { timestamps: true });

const Customer = mongoose.model('Customer', customerSchema);
export default Customer;
