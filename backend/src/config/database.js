import mongoose from 'mongoose';
import env from './env.js';

let supportsTransactions = false;

export const connectDatabase = async (uri = env.MONGODB_URI) => {
  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    autoIndex: env.NODE_ENV !== 'production' ? true : false
  });

  try {
    const admin = conn.connection.db.admin();
    const hello = await admin.command({ hello: 1 });
    supportsTransactions = Boolean(hello.setName || hello.msg === 'isdbgrid');
  } catch {
    supportsTransactions = false;
  }

  return conn;
};

export const isTransactionSupported = () => supportsTransactions;

export const disconnectDatabase = async () => {
  await mongoose.disconnect();
};
