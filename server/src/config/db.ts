import mongoose from 'mongoose';
import { env } from './env.js';

type GlobalWithMongoose = typeof globalThis & {
  __quickdineMongoosePromise?: Promise<typeof mongoose>;
  __quickdineMemoryServer?: { stop: () => Promise<boolean>; getUri: () => string };
};

const g = globalThis as GlobalWithMongoose;

export async function connectDB(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (!g.__quickdineMongoosePromise) {
    g.__quickdineMongoosePromise = (async () => {
      let uri = env.mongodbUri;

      if (env.useInMemoryDb && !env.isProduction) {
        const { MongoMemoryServer } = await import('mongodb-memory-server');
        const memServer = await MongoMemoryServer.create();
        g.__quickdineMemoryServer = memServer;
        uri = memServer.getUri();
        console.log(`[db] Connected to in-memory MongoDB at ${uri}`);
      }

      return mongoose.connect(uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 8000,
      });
    })();
  }

  try {
    return await g.__quickdineMongoosePromise;
  } catch (err) {
    g.__quickdineMongoosePromise = undefined;
    throw err;
  }
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
  g.__quickdineMongoosePromise = undefined;
  if (g.__quickdineMemoryServer) {
    await g.__quickdineMemoryServer.stop();
    g.__quickdineMemoryServer = undefined;
  }
}
