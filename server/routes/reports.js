import express from 'express';
const router = express.Router();
import PDFDocument from 'pdfkit';
import Customer from '../models/Customer.js';
import ServiceCenter from '../models/ServiceCenter.js';
import Job from '../models/Job.js';
import Vehicle from '../models/Vehicle.js';

// Helper to format date strings
const formatDate = (date) => {
  return date.toISOString().split('T')[0];
};

// Customer report – includes customer details, their vehicles, and associated service centers from jobs
router.get('/customer/:id', async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id).lean();
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    const vehicles = await Vehicle.find({ customerId: customer._id }).lean();
    // Gather distinct service center IDs from jobs linked to this customer's vehicles
    const vehicleIds = vehicles.map(v => v._id);
    const jobs = await Job.find({ vehicleId: { $in: vehicleIds } }).populate('serviceCenterId').lean();
    const serviceCenters = [...new Map(jobs.map(j => [j.serviceCenterId?._id?.toString(), j.serviceCenterId])).values()].filter(sc => sc);
    res.json({ customer, vehicles, serviceCenters });
  } catch (err) {
    console.error('Report error:', err);
    res.status(500).json({ message: err.message });
  }
});

// Customer PDF report endpoint
router.get('/customer/:id/pdf', async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id).lean();
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    const vehicles = await Vehicle.find({ customerId: customer._id }).lean();
    const vehicleIds = vehicles.map(v => v._id);
    const jobs = await Job.find({ vehicleId: { $in: vehicleIds } }).populate('serviceCenterId').lean();
    const serviceCenters = [...new Map(jobs.map(j => [j.serviceCenterId?._id?.toString(), j.serviceCenterId])).values()].filter(sc => sc);

    // Generate PDF
    const doc = new PDFDocument();
    const buffers = [];
    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => {
      const pdfData = Buffer.concat(buffers);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="customer_${customer._id}_report.pdf"`);
      res.send(pdfData);
    });

    doc.fontSize(20).text('Customer Service Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(14).text(`Name: ${customer.fullName || ''}`);
    doc.text(`NIC: ${customer.nicNumber || ''}`);
    doc.text(`Phone: ${customer.telephoneNumber || ''}`);
    doc.moveDown();

    doc.fontSize(16).text('Vehicles:', { underline: true });
    vehicles.forEach(v => {
      doc.fontSize(14).list([
        `Plate: ${v.vehicleNumberPlate || ''}`,
        `Model: ${v.make || ''} ${v.model || ''}`,
        `Year: ${v.year || ''}`
      ]);
      doc.moveDown();
    });

    doc.fontSize(16).text('Service Centers Visited:', { underline: true });
    serviceCenters.forEach(sc => {
      doc.fontSize(14).text(`${sc.name || ''} - ${sc.address || ''}`);
    });

    doc.end();
  } catch (err) {
    console.error('PDF report error:', err);
    res.status(500).json({ message: err.message });
  }
});

// Service center daily report – jobs created today
router.get('/service-center/:id/daily', async (req, res) => {
  try {
    const today = new Date();
    const start = new Date(today.setHours(0,0,0,0));
    const end = new Date(today.setHours(23,59,59,999));
    const jobs = await Job.find({
      serviceCenterId: req.params.id,
      createdAt: { $gte: start, $lte: end }
    }).populate('vehicleId customerId').lean();
    res.json({ date: formatDate(start), jobs });
  } catch (err) {
    console.error('Daily report error:', err);
    res.status(500).json({ message: err.message });
  }
});

// Service center monthly report – jobs for current month
router.get('/service-center/:id/monthly', async (req, res) => {
  try {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    const jobs = await Job.find({
      serviceCenterId: req.params.id,
      createdAt: { $gte: start, $lte: end }
    }).populate('vehicleId customerId').lean();
    res.json({ month: `${now.getFullYear()}-${now.getMonth() + 1}`, jobs });
  } catch (err) {
    console.error('Monthly report error:', err);
    res.status(500).json({ message: err.message });
  }
});

export default router;
