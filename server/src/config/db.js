// NexORA — MongoDB Connection

const mongoose = require('mongoose');

const connectDB = async () => {
  let delay = 1000;
  // The driver reconnects after a successful first connection. Initial DNS
  // and primary-election failures need an explicit retry.
  for (;;) {
    try {
      await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
      console.log('MongoDB connected');
      return;
    } catch {
      console.error(`MongoDB unavailable; retrying in ${delay / 1000}s. Check database access and DNS.`);
      await new Promise(resolve => setTimeout(resolve, delay));
      delay = Math.min(delay * 2, 30000);
    }
  }
};

// Graceful shutdown
mongoose.connection.on('disconnected', () => {
  console.warn('⚠️   MongoDB disconnected');
});

process.on('SIGINT', async () => {
  await mongoose.connection.close();
  console.log('MongoDB connection closed (SIGINT)');
  process.exit(0);
});

module.exports = connectDB;
