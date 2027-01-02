import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

dotenv.config();

const PORT = Number(process.env.PORT || 5000);

async function start() {
  await connectDB();
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`[Siddhi Kabel API] Listening on http://localhost:${PORT}/api`);
  });
}

start().catch((err) => {
  console.error('[Startup Failed]', err.message);
  process.exit(1);
});
