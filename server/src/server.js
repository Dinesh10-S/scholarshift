import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

import analysisRoutes from './routes/analysisRoutes.js';
import monitoringRoutes from './routes/monitoringRoutes.js';
import authRoutes from './routes/authRoutes.js';

import { runConfiguredSourceChecks } from './services/monitorService.js';

dotenv.config();

const app = express();

const port = Number(process.env.PORT || 5000);

const allowedOrigin =
  process.env.CLIENT_URL || 'http://localhost:5173';

app.use(cors({
  origin: allowedOrigin.split(',').map(v => v.trim())
}));

app.use(express.json({ limit: '1mb' }));

// DATABASE HEALTH
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'ScholarShift API',
    database: mongoose.connection.readyState === 1
      ? 'connected'
      : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

// API ROUTES
app.use('/api/auth', authRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/monitoring', monitoringRoutes);

app.use((req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.path}`
  });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    message: 'Unexpected server error.'
  });
});

async function startServer() {
  if (process.env.MONGODB_URI) {
    try {
      await mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 10000
      });

      console.log('ScholarShift MongoDB connected.');
    } catch (error) {
      console.error('MongoDB connection failed:', error.message);
    }
  } else {
    console.warn('MONGODB_URI is missing.');
  }

  app.listen(port, () => {
    console.log(
      `ScholarShift API listening on http://localhost:${port}`
    );
  });

  // Existing optional source monitoring
  const interval = Math.max(
    15,
    Number(process.env.MONITOR_INTERVAL_MINUTES || 60)
  );

  if (String(process.env.MONITORED_PDF_URLS || '').trim()) {
    const runMonitor = async () => {
      try {
        console.log(
          '[ScholarShift monitor]',
          JSON.stringify(await runConfiguredSourceChecks())
        );
      } catch (error) {
        console.error('Monitoring failed:', error.message);
      }
    };

    setTimeout(runMonitor, 5000);
    setInterval(runMonitor, interval * 60 * 1000);
  }
}

startServer();

export default app;