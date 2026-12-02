const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const v = require('../src/validation');
const { startTestServer } = require('./helpers');
const { exportBackup, restoreBackup } = require('../src/backup');

test('FINAL-01 numeric and text validation rejects structured and blank values', () => {
  for (const value of [true, false, [], [1], {}, ' ', '\t', null, undefined]) {
    assert.throws(() => v.integer(value, 'Quantity', 0));
    assert.throws(() => v.money(value));
  }
  for (const value of [{}, ['Name'], true]) assert.throws(() => v.text(value, 'Name'));
  assert.equal(v.money('0'), 0);
  assert.equal(v.integer('100000000', 'Stock'), 100000000);
  assert.throws(() => v.integer('100000001', 'Stock'));
  assert.throws(() => v.money('1.001'));
});

test('FINAL-02 unusual sort names and inverted price ranges are handled safely', async t => {
  const { client } = await startTestServer(t);
  const user = await client().setup();
  for (const sort of ['__proto__', 'constructor', 'toString', 'price;DROP TABLE products']) {
    const result = await user.request('/?sort=' + encodeURIComponent(sort));
    assert.equal(result.status, 200, sort);
    assert.match(result.body, /Braided USB-C Cable/);
  }
  for (const url of ['/?minPrice=20&maxPrice=10', '/orders?minTotal=20&maxTotal=10', '/export/inventory?minPrice=2&maxPrice=1']) {
    const result = await user.request(url);
    assert.equal(result.status, 400);
    assert.match(result.body, /must not exceed/);
  }
});

test('FINAL-03 restore rejects empty orders and invalid monetary precision without changing live data', async t => {
  const { db, client } = await startTestServer(t);
  const user = await client().setup();
  await user.post('/orders', { customerName: 'Recovery test', productId: 1, quantity: 1 });
  const original = exportBackup(db);
  for (const mutate of [
    b => { b.tables.order_items = []; b.tables.orders[0].total_amount = 0; },
    b => { b.tables.products[0].unit_price = 1.001; },
    b => { b.tables.products[0].reorder_level = 100000001; },
    b => { b.tables.order_items[0].quantity = 100000001; },
  ]) {
    const backup = JSON.parse(original);
    mutate(backup);
    backup.checksum = crypto.createHash('sha256').update(JSON.stringify(backup.tables)).digest('hex');
    assert.throws(() => restoreBackup(db, JSON.stringify(backup)));
    assert.equal(exportBackup(db).replace(/"createdAt": "[^"]+"/, ''), original.replace(/"createdAt": "[^"]+"/, ''));
  }
});
