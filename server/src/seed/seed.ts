import { connectDB, disconnectDB } from '../config/db.js';
import { seedDatabase } from './seedData.js';

async function main() {
  try {
    await connectDB();
    const summary = await seedDatabase({ reset: true });
    console.log('QuickDine database seeded successfully:', summary);
    console.log('Demo accounts (password: Password123!):');
    console.log('  Admin:  admin@quickdine.io');
    console.log('  Owner:  marco@quickdine.io / kenji@quickdine.io');
    console.log('  Diner:  sophia@quickdine.io / liam@quickdine.io');
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

main();
