// Read-only release preflight. Never create orders, charge, refund, seed, or print credentials.
const path = require('node:path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function check(name, fn) {
  try {
    const result = await fn();
    console.log(name + ': ' + result);
  } catch (error) {
    console.error(name + ': unavailable (' + (error.statusCode || error.code || error.cause?.code || error.name) + ')');
    process.exitCode = 1;
  }
}

async function mongo() {
  const client = new mongoose.mongo.MongoClient(process.env.MONGO_URI, { serverSelectionTimeoutMS: 6000 });
  try {
    await client.connect();
    const db = client.db();
    const hello = await db.command({ hello: 1 });
    if ((!hello.setName && hello.msg !== 'isdbgrid') || !hello.isWritablePrimary) {
      throw Object.assign(new Error(), { code: 'transaction-capable-primary-required' });
    }
    const count = await db.collection('products').countDocuments({ isActive: true });
    return 'connected, transaction-capable, ' + count + ' active products';
  } finally {await client.close();}
}

async function razorpay() {
  const id = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!id || !secret || !process.env.RAZORPAY_WEBHOOK_SECRET) {
    throw Object.assign(new Error(), { code: 'required-payment-settings-missing' });
  }
  const response = await fetch('https://api.razorpay.com/v1/orders?count=1', {
    headers: { Authorization: 'Basic ' + Buffer.from(id + ':' + secret).toString('base64') },
    signal: AbortSignal.timeout(8000), redirect: 'error',
  });
  await response.body?.cancel();
  if (!response.ok) {throw Object.assign(new Error(), { statusCode: response.status });}
  return 'authenticated read succeeded (no payment attempted)';
}

Promise.all([check('MongoDB', mongo), check('Razorpay', razorpay)]);
