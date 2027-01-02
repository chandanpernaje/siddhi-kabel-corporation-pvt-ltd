import { connectDB } from '../backend/src/config/db.js';
import { createApp } from '../backend/src/app.js';

const app = createApp();

export default async function handler(req, res) {
  if (!process.env.MONGODB_URI) {
    const path = String(req.url || '');
    if (path === '/api/health' || path.startsWith('/api/health?')) {
      return res.status(200).json({
        ok: true,
        service: 'siddhi-kabel-api',
        database: 'not_configured',
        message: 'Set MONGODB_URI (MongoDB Atlas) and JWT_SECRET in Vercel Environment Variables.'
      });
    }
    return res.status(503).json({
      error: 'MONGODB_URI is not configured yet. Add your MongoDB Atlas URI in Vercel Environment Variables.'
    });
  }

  try {
    await connectDB(process.env.MONGODB_URI);
    return app(req, res);
  } catch (err) {
    console.error('[Vercel API Error]', err.message);
    return res.status(500).json({ error: 'Database connection failed.' });
  }
}
