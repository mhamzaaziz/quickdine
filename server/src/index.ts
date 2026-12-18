import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { seedDatabaseIfEmpty } from './seed/seedData.js';

async function startServer() {
  try {
    await connectDB();
    if (env.useInMemoryDb) {
      await seedDatabaseIfEmpty();
    }
    app.listen(env.port, () => {
      console.log(`QuickDine API listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start QuickDine API:', err);
    process.exit(1);
  }
}

startServer();
