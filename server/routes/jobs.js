import express from 'express';

const router = express.Router();
import Job from '../models/Job.js';
import Vehicle from '../models/Vehicle.js';

// Get all jobs
router.get('/', async (req, res) => {
    try {
        const jobs = await Job.find()
            .populate('customerId')
            .populate('vehicleId')
            .populate('centerId');
        res.json(jobs);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get history by vehicle ID
router.get('/vehicle/:vehicleId', async (req, res) => {
    try {
        const jobs = await Job.find({ vehicleId: req.params.vehicleId })
            .populate('centerId')
            .populate('customerId')
            .populate('vehicleId')
            .sort({ date: -1 });
        res.json(jobs);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get jobs by Center ID
router.get('/center/:centerId', async (req, res) => {
    try {
        const jobs = await Job.find({ centerId: req.params.centerId })
            .populate('customerId')
            .populate('vehicleId')
            .sort({ date: -1 });
        res.json(jobs);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get history by vehicle Plate Number
router.get('/vehicle-plate/:plateNumber', async (req, res) => {
    try {
        // First find the vehicle
        // Escape special characters for regex manually and safely
        const escapedPlate = req.params.plateNumber.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        // Use a safer query construction
        const vehicle = await Vehicle.findOne({
            plateNumber: { $regex: `^${escapedPlate}$`, $options: 'i' }
        });

        if (!vehicle) {
            return res.json([]); // Return empty array if vehicle not found
        }

        const jobs = await Job.find({ vehicleId: vehicle._id })
            .populate('centerId')
            .sort({ date: -1 });
        res.json(jobs);
    } catch (err) {

        res.status(500).json({ message: err.message });
    }
});

// Record a job
router.post('/', async (req, res) => {
    try {
        const job = new Job(req.body);
        const newJob = await job.save();
        res.status(201).json(newJob);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Update a job
router.put('/:id', async (req, res) => {
    try {
        const updatedJob = await Job.findByIdAndUpdate(req.params.id, req.body, { new: true })
            .populate('centerId')
            .populate('customerId')
            .populate('vehicleId');
        res.json(updatedJob);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Delete a job
router.delete('/:id', async (req, res) => {
    try {
        const job = await Job.findByIdAndDelete(req.params.id);
        if (!job) return res.status(404).json({ message: 'Job not found' });
        res.json({ message: 'Job deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

export default router;
