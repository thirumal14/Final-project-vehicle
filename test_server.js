import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';

console.log('Imports successful');
const app = express();
console.log('Express initialized');
app.use(cors());
app.use(express.json());
console.log('Middleware initialized');
const PORT = 5001;
app.listen(PORT, () => {
    console.log('Listening on ' + PORT);
    process.exit(0);
});
