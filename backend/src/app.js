import express from 'express';
import cors from 'cors';
import publicRoutes from './routes/publicRoutes.js';
import authRoutes from './routes/authRoutes.js';
import dataRoutes from './routes/dataRoutes.js';

export function createApp() {
  const app = express();
  const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000,http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, cb) {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          return cb(null, true);
        }
        return cb(new Error(`Origin ${origin} not allowed by CORS.`));
      },
      credentials: true
    })
  );
  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '15mb' }));

  app.use('/api', publicRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api', dataRoutes);

  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    console.error('[API Error]', err.message);
    res.status(status).json({ error: err.message || 'Internal server error.' });
  });

  return app;
}
