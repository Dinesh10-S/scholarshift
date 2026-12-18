
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import analysisRoutes from './routes/analysisRoutes.js';
import monitoringRoutes from './routes/monitoringRoutes.js';
import authRoutes from './routes/authRoutes.js';

import { runConfiguredSourceChecks } from './services/monitorService.js';

// Load environment variables from server/.env
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, '../.env')
});

const app = express();

const port = Number(process.env.PORT || 5000);

const allowedOrigin =
  process.env.CLIENT_URL || 'http://localhost:5173';

const databaseName =
  process.env.MONGODB_DB_NAME || 'scholarshift';

// Middleware
app.use(cors({
  origin: allowedOrigin.split(',').map(v => v.trim())
}));

app.use(express.json({ limit: '1mb' }));

// Database health check
app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;

  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'error',
    service: 'ScholarShift API',
    database: {
      status: connected ? 'connected' : 'disconnected',
      name: connected ? mongoose.connection.name : databaseName
    },
    timestamp: new Date().toISOString()
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/monitoring', monitoringRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.path}`
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);

  res.status(500).json({
    message: 'Unexpected server error.'
  });
});

// Start server after MongoDB connection
async function startServer() {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is missing in server/.env');
    }

    let mongoUri = process.env.MONGODB_URI;

    if (mongoUri) {
      await mongoose.connect(mongoUri, {
        dbName: databaseName,
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10
      });
    } else if (process.env.NODE_ENV === 'production') {
      throw new Error('MONGODB_URI is missing in server/.env');
    } else {
      console.warn(
        'MONGODB_URI is missing. Starting an in-memory development database.'
      );

      const memoryServer = await MongoMemoryServer.create({
        instance: { dbName: databaseName },
        binary: { version: '7.0.24' },
        timeoutMS: 60000
      });
      mongoUri = memoryServer.getUri();
      await mongoose.connect(mongoUri, {
        dbName: databaseName,
        maxPoolSize: 10
      });
    }

    console.log(
      'ScholarShift MongoDB connected to:',
      mongoose.connection.name
    );

    app.listen(port, () => {
      console.log(
        `ScholarShift API listening on http://localhost:${port}`
      );
    });

    // Existing optional PDF source monitoring
    const interval = Math.max(
      15,
      Number(process.env.MONITOR_INTERVAL_MINUTES || 60)
    );

    if (String(process.env.MONITORED_PDF_URLS || '').trim()) {
      const runMonitor = async () => {
        try {
          const result = await runConfiguredSourceChecks();

          console.log(
            '[ScholarShift monitor]',
            JSON.stringify(result)
          );
        } catch (error) {
          console.error(
            'Monitoring failed:',
            error.message
          );
        }
      };

      setTimeout(runMonitor, 5000);

      setInterval(
        runMonitor,
        interval * 60 * 1000
      );
    }

  } catch (error) {
    console.error(
      'ScholarShift startup failed:',
      error.message
    );

    process.exit(1);
  }
}

startServer();

export default app;
