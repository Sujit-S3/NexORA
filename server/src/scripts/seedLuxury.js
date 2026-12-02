const mongoose = require('mongoose');
require('dotenv').config();
const { seedLuxuryProducts } = require('../data/luxurySeed');
const User = require('../models/User');

const ensureAdminUser = async () => {
  const email = (process.env.ADMIN_EMAIL || 'admin@nexora.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin@NexORA2026';
  let admin = await User.findOne({ email });
  if (!admin) {
    admin = await User.create({
      name: 'NexORA Admin',
      email,
      password,
      role: 'admin',
      mobile: '9999999999',
      countryCode: '+91',
      currency: 'INR',
      isActive: true,
    });
    console.log(`👑 Admin user created: ${email}`);
  } else if (admin.role !== 'admin') {
    admin.role = 'admin';
    await admin.save();
    console.log(`👑 Existing user promoted to admin: ${email}`);
  } else {
    console.log(`👑 Admin user verified: ${email}`);
  }
};

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected.');
    await seedLuxuryProducts();
    await ensureAdminUser();
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

run();
