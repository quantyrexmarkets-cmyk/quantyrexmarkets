import mongoose from 'mongoose';

let isConnected = false;

const connectDB = async () => {
  if (isConnected || mongoose.connection.readyState === 1) {
    return;
  }

  if (!process.env.MONGODB_URI) {
    console.warn('?? MONGODB_URI environment variable is missing.');
    return;
  }

  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    isConnected = true;
    console.log(`? MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`? MongoDB Connection Error: ${error.message}`);
    // Do NOT call process.exit(1) on serverless platforms!
  }
};

export default connectDB;
