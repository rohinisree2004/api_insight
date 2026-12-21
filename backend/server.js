import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { requestLogger } from './middleware/requestLogger.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import testerRoutes from './routes/testerRoutes.js';
import savedRequestRoutes from './routes/savedRequestRoutes.js';
import historyRoutes from './routes/historyRoutes.js';
import endpointRoutes from './routes/endpointRoutes.js';
import monitoringRoutes from './routes/monitoringRoutes.js';
import {
  startMonitorScheduler,
  stopMonitorScheduler,
} from './jobs/monitorScheduler.js';
import { logger } from './utils/logger.js';

export function createApp() {
  const app = express();

  const corsOptions = {
    origin(origin, callback) {
      // Allow non-browser clients (curl, Postman) and configured local origins
      if (!origin || env.clientOrigins.includes(origin)) {
        return callback(null, true);
      }
      const corsError = new Error(`Origin not allowed by CORS: ${origin}`);
      corsError.statusCode = 403;
      return callback(corsError);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };

  app.use(cors(corsOptions));
  app.use(express.json({ limit: '1mb' }));
  app.use(requestLogger);

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/tester', testerRoutes);
  app.use('/api/saved-requests', savedRequestRoutes);
  app.use('/api/history', historyRoutes);
  app.use('/api/endpoints', endpointRoutes);
  app.use('/api/monitoring', monitoringRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();

async function startServer() {
  await connectDB();
  startMonitorScheduler();

  const server = app.listen(env.port, () => {
    logger.info(
      `API Insight backend running at http://localhost:${env.port} (${env.nodeEnv})`
    );
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}. Shutting down gracefully...`);
    stopMonitorScheduler();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  startServer();
}

export default app;
