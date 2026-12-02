const mongoose = require('mongoose');
const connectDB = require('../../src/config/db');

afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });

it('recovers from initial database outages without terminating the store', async () => {
  jest.useFakeTimers();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'log').mockImplementation(() => {});
  const connect = jest.spyOn(mongoose, 'connect').mockRejectedValueOnce(new Error('DNS unavailable'))
    .mockRejectedValueOnce(new Error('no primary')).mockResolvedValueOnce(mongoose);
  const ready = connectDB();
  await jest.advanceTimersByTimeAsync(1000);
  expect(connect).toHaveBeenCalledTimes(2);
  await jest.advanceTimersByTimeAsync(2000);
  await ready;
  expect(connect).toHaveBeenCalledTimes(3);
});
