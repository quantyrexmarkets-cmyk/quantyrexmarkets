import app from '../server.js';
import connectDB from '../config/db.js';

export default async function handler(req, res) {
  try {
    await connectDB();
  } catch (err) {
    console.error('DB connect in handler error:', err.message);
  }
  return app(req, res);
}
