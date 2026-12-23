// NexORA — completion-fix regression tests (2026-12-22 audit)
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-that-is-long-enough-for-validation';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const mongoose = require('mongoose');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

const app = require('../../src/app');
const User = require('../../src/models/User');
const Product = require('../../src/models/Product');
const Category = require('../../src/models/Category');
const Order = require('../../src/models/Order');
const Discount = require('../../src/models/Discount');
const SizeChart = require('../../src/models/SizeChart');
const NewsletterSubscriber = require('../../src/models/NewsletterSubscriber');
const Setting = require('../../src/models/Setting');
const Cart = require('../../src/models/Cart');

let replSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all([
    Product.createCollection(), Order.createCollection(), Discount.createCollection(),
    Setting.createCollection(), Cart.createCollection(),
  ]);
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  await replSet.stop();
});

afterEach(async () => {
  await Promise.all([
    User.deleteMany({}), Product.deleteMany({}), Category.deleteMany({}),
    Order.deleteMany({}), Discount.deleteMany({}), SizeChart.deleteMany({}),
    NewsletterSubscriber.deleteMany({}), Setting.deleteMany({}), Cart.deleteMany({}),
  ]);
});

const createUser = async (role = 'user') => {
  const user = await User.create({
    name: 'Completion Tester',
    email: `${role}-${Date.now()}-${Math.random()}@nexora.test`,
    password: 'Password123!',
    role,
  });
  return { user, token: jwt.sign({ id: user._id }, process.env.JWT_SECRET) };
};

const shippingAddress = { street: '1 Test St', city: 'Testville', state: 'TS', zip: '00000', country: 'India' };

describe('newsletter', () => {
  it('subscribes idempotently and rejects invalid email', async () => {
    const first = await request(app).post('/api/newsletter').send({ email: 'Reader@Example.com' });
    expect(first.status).toBe(201);
    const second = await request(app).post('/api/newsletter').send({ email: 'reader@example.com' });
    expect(second.status).toBe(200);
    expect(await NewsletterSubscriber.countDocuments()).toBe(1);
    const bad = await request(app).post('/api/newsletter').send({ email: 'not-an-email' });
    expect(bad.status).toBe(400);
  });

  it('rejects a cross-site Referer on a state-changing request (CSRF)', async () => {
    const res = await request(app)
      .post('/api/newsletter')
      .set('Referer', 'https://evil.example/form')
      .send({ email: 'victim@example.com' });
    expect(res.status).toBe(403);
    expect(await NewsletterSubscriber.countDocuments()).toBe(0);
  });
});

describe('size charts CRUD', () => {
  it('admin can create/list/update; public cannot create; delete blocked while in use', async () => {
    const { token } = await createUser('admin');
    const category = await Category.create({ name: 'Shirts', slug: 'shirts' });

    const denied = await request(app).post('/api/size-charts').send({
      name: 'Nope', category: category._id,
    });
    expect(denied.status).toBe(401);

    const created = await request(app)
      .post('/api/size-charts')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Mens Shirts - Standard',
        category: category._id,
        measurementType: 'clothing',
        columns: ['Size', 'Chest'],
        rows: [{ label: 'M', measurements: { Chest: '38' } }],
      });
    expect(created.status).toBe(201);
    const chartId = created.body.data._id;

    const list = await request(app).get('/api/size-charts');
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].category.name).toBe('Shirts');

    const updated = await request(app)
      .put(`/api/size-charts/${chartId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ brand: 'Global' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.brand).toBe('Global');
    expect(updated.body.data.rows).toHaveLength(1);

    await Product.create({
      name: 'Charted Shirt', description: 'Uses the chart', price: 1000,
      category: category._id, stock: 3, sizeChart: chartId,
    });
    const blocked = await request(app)
      .delete(`/api/size-charts/${chartId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(blocked.status).toBe(400);
  });
});

describe('catalog visibility', () => {
  it('public product list never exposes inactive products, admin can', async () => {
    const category = await Category.create({ name: 'Watches', slug: 'watches' });
    await Product.create({
      name: 'Draft Watch', description: 'hidden', price: 100,
      category: category._id, stock: 1, isActive: false,
    });
    await Product.create({
      name: 'Live Watch', description: 'visible', price: 100,
      category: category._id, stock: 1, isActive: true,
    });

    const pub = await request(app).get('/api/products?isActive=all');
    expect(pub.status).toBe(200);
    expect(pub.body.data.products.map((p) => p.name)).toEqual(['Live Watch']);

    const { token } = await createUser('admin');
    const admin = await request(app)
      .get('/api/products?isActive=all')
      .set('Authorization', `Bearer ${token}`);
    expect(admin.body.data.products).toHaveLength(2);
  });
});

describe('AI memory identity', () => {
  it('export and forget require a user or session identity', async () => {
    const exported = await request(app).post('/api/ai/memory/export').send({});
    expect(exported.status).toBe(400);
    const forgotten = await request(app).post('/api/ai/memory/forget').send({});
    expect(forgotten.status).toBe(400);
  });
});

describe('guest checkout contact', () => {
  it('rejects a guest order without name/phone and accepts with contact', async () => {
    const product = await Product.create({
      name: 'Guest Product', description: 'cod', price: 1000,
      category: new mongoose.Types.ObjectId(), stock: 5,
    });
    const base = {
      shippingAddress,
      paymentMethod: 'cod',
      deliveryMethod: 'standard',
      orderItems: [{ product: product._id, quantity: 1 }],
    };
    const rejected = await request(app).post('/api/orders').send(base);
    expect(rejected.status).toBe(400);
    expect(rejected.body.message).toMatch(/name and a valid phone/i);

    const accepted = await request(app).post('/api/orders').send({
      ...base,
      guestContact: { name: 'Guest Tester', phone: '+919999999999', email: 'guest@example.com' },
    });
    expect(accepted.status).toBe(201);
    expect(accepted.body.data.guestContact.phone).toBe('+919999999999');
    // Default 15% tax from settings default.
    expect(accepted.body.data.taxPrice).toBe(150);
  });
});

describe('discount hardening', () => {
  it('ignores mass-assigned usage counters and caps percentage on update', async () => {
    const { token } = await createUser('admin');
    const created = await request(app)
      .post('/api/discounts')
      .set('Authorization', `Bearer ${token}`)
      .send({
        code: 'SAVE10', discountType: 'percentage', discountValue: 10,
        timesUsed: 999, usedByUsers: [new mongoose.Types.ObjectId()],
      });
    expect(created.status).toBe(201);
    expect(created.body.data.timesUsed).toBe(0);
    expect(created.body.data.usedByUsers).toHaveLength(0);

    const capped = await request(app)
      .put(`/api/discounts/${created.body.data._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ discountValue: 150 });
    expect(capped.status).toBe(400);
  });
});

describe('cart quantity validation', () => {
  it('rejects fractional and negative quantities', async () => {
    const { token } = await createUser('user');
    const product = await Product.create({
      name: 'Cart Product', description: 'qty', price: 100,
      category: new mongoose.Types.ObjectId(), stock: 10,
    });
    for (const quantity of [1.5, -1, 0]) {
      const res = await request(app)
        .post('/api/cart/add')
        .set('Authorization', `Bearer ${token}`)
        .send({ productId: product._id, quantity });
      expect(res.status).toBe(400);
    }
  });
});
