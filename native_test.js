
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, 'server/.env') });

async function testNative() {
    console.log('Native Test start...');
    const client = new MongoClient(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 5000,
    });
    
    try {
        await client.connect();
        console.log('Connected natively!');
        await client.db('admin').command({ ping: 1 });
        console.log('Ping successful!');
    } catch (err) {
        console.error('Native connection error:', err);
    } finally {
        await client.close();
    }
}

testNative();
