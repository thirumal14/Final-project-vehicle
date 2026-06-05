
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Long Form Atlas URI (Bypasses SRV records)
const LONG_URI = "mongodb://gnanarubanthirumal14_db_user:GWjwr0Vhx1w7fDVt@ac-jxsqlq0-shard-00-00.uskwfov.mongodb.net:27017,ac-jxsqlq0-shard-00-01.uskwfov.mongodb.net:27017,ac-jxsqlq0-shard-00-02.uskwfov.mongodb.net:27017/?ssl=true&replicaSet=atlas-jxsqlq0-shard-0&authSource=admin&retryWrites=true&w=majority&appName=Cluster0";

console.log('Attempting connection via DIRECT Shard URI (Bypassing SRV)...');

try {
    await mongoose.connect(LONG_URI, {
        serverSelectionTimeoutMS: 20000,
        connectTimeoutMS: 20000,
    });
    console.log('SUCCESS! MongoDB connected directly to shards!');
    process.exit(0);
} catch (err) {
    console.error('FAILED directly too! Error:', err.message);
    process.exit(1);
}
