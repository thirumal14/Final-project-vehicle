import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Check root .env
dotenv.config();
console.log('Root MONGO_URI:', process.env.MONGO_URI ? 'Defined' : 'Undefined');

// Check server/.env
dotenv.config({ path: path.join(__dirname, 'server', '.env') });
console.log('Server .env MONGO_URI:', process.env.MONGO_URI ? 'Defined' : 'Undefined');

if (process.env.MONGO_URI) {
    console.log('Final URI:', process.env.MONGO_URI);
}
