import express from 'express';
const router = express.Router();
import Vehicle from '../models/Vehicle.js';

// Get all vehicles
router.get('/', async (req, res) => {
    try {
        const vehicles = await Vehicle.find()
            .populate('customerId')
            .populate('ownershipHistory.customerId');
        res.json(vehicles);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get vehicles by customer ID
router.get('/customer/:customerId', async (req, res) => {
    try {
        const vehicles = await Vehicle.find({ customerId: req.params.customerId })
            .populate('ownershipHistory.customerId');
        res.json(vehicles);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get vehicle by plate number
router.get('/plate/:plateNumber', async (req, res) => {
    try {
        console.log(`[DEBUG] Search Request for Plate: '${req.params.plateNumber}'`);
        const escapedPlate = req.params.plateNumber.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const vehicle = await Vehicle.findOne({
            plateNumber: { $regex: `^${escapedPlate}$`, $options: 'i' }
        }).populate('customerId')
            .populate('ownershipHistory.customerId');

        console.log(`[DEBUG] Result:`, vehicle ? `Found: ${vehicle.plateNumber}` : 'Not Found');

        if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });
        res.json(vehicle);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Add a vehicle
router.post('/', async (req, res) => {
    try {
        const vehicle = new Vehicle(req.body);
        const newVehicle = await vehicle.save();
        res.status(201).json(newVehicle);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Update vehicle details
router.put('/:id', async (req, res) => {
    try {
        console.log(`[DEBUG] Update Vehicle Request - ID: ${req.params.id}`);
        console.log(`[DEBUG] Request Body:`, req.body);
        const updatedVehicle = await Vehicle.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updatedVehicle) return res.status(404).json({ message: 'Vehicle not found' });
        res.json(updatedVehicle);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Transfer vehicle ownership
router.put('/transfer/:id', async (req, res) => {
    const { newCustomerId, notes } = req.body;
    try {
        const vehicle = await Vehicle.findById(req.params.id);
        if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });

        // Add current owner to history
        vehicle.ownershipHistory.push({
            customerId: vehicle.customerId,
            transferDate: new Date(),
            notes: notes || 'Ownership transfer'
        });

        // Update to new customer
        vehicle.customerId = newCustomerId;

        await vehicle.save();

        const updatedVehicle = await Vehicle.findById(req.params.id)
            .populate('customerId')
            .populate('ownershipHistory.customerId');

        res.json(updatedVehicle);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

export default router;
