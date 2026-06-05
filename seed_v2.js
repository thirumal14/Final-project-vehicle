import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, 'server', '.env') });

import Customer from './server/models/Customer.js';
import ServiceCenter from './server/models/ServiceCenter.js';
import Vehicle from './server/models/Vehicle.js';

const seedData = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('CONNECTED TO DB.');

        await Customer.deleteMany();
        await ServiceCenter.deleteMany();
        await Vehicle.deleteMany();
        console.log('Cleared existing data.');

        const centers = await ServiceCenter.create([
            {
                name: "Raks Auto Service",
                ownerName: "Raks Owner",
                brNumber: "SLBR001",
                username: "SLBR001",
                password: "raksautoservice123",
                role: 'service-center'
            },
            {
                name: "AVM Motors",
                ownerName: "AVM Owner",
                brNumber: "SLBR002",
                username: "SLBR002",
                password: "avmmotors123",
                role: 'service-center'
            }
        ]);
        console.log('Seeded 2 Service Centers.');

        const customer = await Customer.create({
            fullName: "Thirumal Test",
            nicNumber: "123456789V",
            dob: "1990-01-01",
            phone: "0771234567",
            address: "123 Main St, Colombo",
            username: "thirumal",
            password: "user123",
            role: 'customer'
        });
        console.log('Seeded 1 Customer.');

        const vehicle = await Vehicle.create({
            customerId: customer._id,
            plateNumber: "CBO-7387",
            make: "Honda",
            model: "Civic",
            frameNumber: "ZH1FD1860B",
            engineNumber: "R18A-123456",
            manufactureYear: 2018,
            registeredYear: 2019
        });
        console.log('Seeded 1 Vehicle.');

        console.log('SEEDING COMPLETE!');
        process.exit(0);
    } catch (err) {
        console.error('SEEDING FAILED:', err);
        process.exit(1);
    }
};

seedData();
