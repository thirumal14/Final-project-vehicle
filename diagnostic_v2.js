
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from server/
const envPath = path.join(__dirname, 'server', '.env');
console.log('Loading .env from:', envPath);
const result = dotenv.config({ path: envPath });

if (result.error) {
    console.error('Error loading .env:', result.error);
} else {
    console.log('Parsed .env:', JSON.stringify(result.parsed).substring(0, 50) + '...');
}

const mongoURI = process.env.MONGO_URI;
console.log('MONGO_URI is:', mongoURI ? 'defined (starts with ' + mongoURI.substring(0, 20) + '...)' : 'UNDEFINED!');

if (!mongoURI) {
    process.exit(1);
}

try {
    console.log('Attempting Mongoose connection (timeout 20s)...');
    await mongoose.connect(mongoURI, {
        serverSelectionTimeoutMS: 20000,
        connectTimeoutMS: 20000,
    });
    console.log('SUCCESS! MongoDB connected to host:', mongoose.connection.host);
    process.exit(0);
} catch (err) {
    console.error('FAILED! Connection error:', err.message);
    console.error('Stack trace:', err.stack);
    process.exit(1);
}
