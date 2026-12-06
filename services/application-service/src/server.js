
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import prisma from './config/database.js';

// Load environment variables
dotenv.config();

// Create Express application
const app = express();

// Register middleware
app.use(cors());
app.use(express.json());

// Read configuration
const PORT = process.env.PORT || 3001;
const SERVICE_NAME = process.env.SERVICE_NAME;

// Health-check endpoint
// app.get('/health', (req, res) => {
//     res.status(200).json({
//         status: 'healthy',
//         service: SERVICE_NAME,
//         timestamp: new Date().toISOString()
//     });
// });

app.get('/health/db', async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;

        res.status(200).json({
            status: 'healthy',
            database: 'connected'
        });
    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            database: 'disconnected',
            error: error.message
        });
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`${SERVICE_NAME} running on port ${PORT}`);
});
