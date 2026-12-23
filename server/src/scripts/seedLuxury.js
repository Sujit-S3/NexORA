const mongoose = require('mongoose');
require('dotenv').config();
const { seedLuxuryProducts } = require('../data/luxurySeed');
const User = require('../models/User');

const ensureAdminUser = async () => {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in the environment to seed an admin user. No default credential is used.');
  }
  if (password.length < 12) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters.');
  }
  const existing = await User.findOne({ email });
  if (!existing) {
    await User.create({
      name: 'NexORA Admin',
      email,
      password,
      role: 'admin',
      mobile: '9999999999',
      countryCode: '+91',
      currency: 'INR',
      isActive: true,
    });
    console.log(`Admin user created: ${email}`);
  } else if (existing.role !== 'admin') {
    // Never auto-promote a pre-existing account: whoever registered that
    // email first would otherwise gain admin on the next seed run.
    throw new Error(`An account already exists for ${email} and is not an admin. Refusing to promote it automatically; promote it manually after verifying ownership.`);
  } else {
    console.log(`Admin user verified: ${email}`);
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
