const mongoose = require('mongoose');
const Payment = require('../../src/models/Payment');
const Order = require('../../src/models/Order');
const recordCapture = require('../../src/services/recordCapture');

const entity = { id: 'pay_a', order_id: 'order_a', amount: 10000, currency: 'INR', status: 'captured' };
let payment, order;
beforeEach(() => {
  payment = { amount: 100, currency: 'INR', status: 'pending', razorpayOrderId: 'order_a', save: jest.fn() };
  order = { status: 'pending', paymentInfo: { status: 'pending' }, save: jest.fn() };
  jest.spyOn(mongoose.connection, 'transaction').mockImplementation(fn => fn({}));
  jest.spyOn(Payment, 'findById').mockReturnValue({ session: async () => payment });
  jest.spyOn(Order, 'findById').mockReturnValue({ session: async () => order });
});
afterEach(() => jest.restoreAllMocks());

it.each(['card', 'upi', 'netbanking', 'wallet'])('records one capture for %s across repeated notifications', async method => {
  await recordCapture('attempt', { ...entity, method });
  await recordCapture('attempt', { ...entity, method });
  expect(payment.save).toHaveBeenCalledTimes(1);
  expect(order.save).toHaveBeenCalledTimes(1);
  expect(order.paymentInfo.status).toBe('paid');
});
it.each([{ amount: 1 }, { currency: 'USD' }, { status: 'authorized' }, { order_id: 'other' }])(
  'refuses unmatched or uncaptured funds %o', async change => {
    await expect(recordCapture('attempt', { ...entity, ...change })).rejects.toThrow('not been confirmed');
    expect(payment.save).not.toHaveBeenCalled();
    expect(order.save).not.toHaveBeenCalled();
  });
