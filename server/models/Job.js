import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema({
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    centerId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceCenter', required: true },
    odometer: { type: Number, required: true },
    jobDescription: { type: String, required: false }, // Made optional as detailed items might sufficient
    parts: [{
        qty: { type: Number, required: true },
        partNumber: { type: String, required: true },
        description: { type: String, required: true },
        amount: { type: Number, required: true }
    }],
    labors: [{
        description: { type: String, required: true },
        amount: { type: Number, required: true }
    }],
    amount: { type: Number, required: true },
    date: { type: String, required: true }
}, { timestamps: true });

const Job = mongoose.model('Job', jobSchema);
export default Job;
