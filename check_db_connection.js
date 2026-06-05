
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const logFile = path.join(__dirname, 'debug_db.txt');

const log = (msg) => {
    fs.appendFileSync(logFile, msg + '\n');
    console.log(msg);
};

// Reset log file
fs.writeFileSync(logFile, '');

log('Starting DB connection test...');
dotenv.config({ path: path.join(__dirname, 'server', '.env') });

const checkConnection = async () => {
    const uri = process.env.MONGO_URI;
    log(`Attempting to connect to MongoDB...`);
    log(`URI start: ${uri ? uri.substring(0, 20) + '...' : 'undefined'}`);

    if (!uri) {
        log('MONGO_URI is not defined in .env file.');
        process.exit(1);
    }

    try {
        await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 5000
        });
        log('Successfully connected to MongoDB!');
        await mongoose.disconnect();
        process.exit(0);
    } catch (error) {
        log(`Failed to connect to MongoDB.`);
        log(`Error: ${error.message}`);
        log(`Reason: ${JSON.stringify(error)}`);
        process.exit(1);
    }
};

checkConnection();
