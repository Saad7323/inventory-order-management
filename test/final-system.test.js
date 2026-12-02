const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const { startTestServer } = require('./helpers');
const { createDatabase } = require('../src/database');
const { addProduct, adjustStock } = require('../src/inventory');
const { createPurchaseOrder, transitionPurchaseOrder } = require('../src/purchasing');
const { saveContact } = require('../src/contacts');
const { createUser } = require('../src/auth');
const { exportBackup, restoreBackup } = require('../src/backup');
const q = require('../src/queries');

test('FINAL-04 competing HTTP sales cannot oversell the last unit', async t => {
  const { db, client } = await startTestServer(t);
  const manager = await client().setup();
  const second = await client().login();
  const stock = db.prepare('SELECT stock_quantity n FROM products WHERE id=1').get().n;
  await manager.post('/products/1/adjust', { quantity: 1-stock, reason: 'Last-unit test' });
  const results = await Promise.all([manager, second].map(user => user.post('/orders', {
    customerName: 'Concurrent buyer', productId: 1, quantity: 1,
  })));
  assert.deepEqual(results.map(r => r.status).sort(), [302, 400]);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM orders').get().n, 1);
  assert.equal(db.prepare('SELECT stock_quantity n FROM products WHERE id=1').get().n, 0);
  assert.equal(db.prepare('SELECT SUM(change_quantity) n FROM stock_movements WHERE product_id=1').get().n, 0);
});

test('FINAL-05 a failed multi-line receipt rolls back stock, lifecycle and audit writes', t => {
  const db = createDatabase(':memory:'); t.after(() => db.close());
  const ids = [10, 100000000].map((stock, i) => addProduct(db, {
    sku: `REC-${i}`, name: `Receipt ${i}`, unitPrice: 1, stockQuantity: stock, reorderLevel: 0,
  }));
  const supplierId = saveContact(db, 'suppliers', { name: 'Receipt supplier', productIds: ids });
  const purchase = createPurchaseOrder(db, { supplierId, items: ids.map(productId => ({ productId, quantity: 1, unitCost: 1 })) });
  const movements = db.prepare('SELECT COUNT(*) n FROM stock_movements').get().n;
  const audit = db.prepare('SELECT COUNT(*) n FROM audit_logs').get().n;
  assert.throws(() => transitionPurchaseOrder(db, purchase, 'received'), /invalid quantity/);
  assert.equal(db.prepare('SELECT stock_quantity n FROM products WHERE id=?').get(ids[0]).n, 10);
  assert.equal(db.prepare('SELECT status FROM purchase_orders').get().status, 'pending');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM stock_movements').get().n, movements);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM audit_logs').get().n, audit);
});

test('FINAL-06 disk restore saves recoverable safety copy and refuses an unwritable destination', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stockpilot-recovery-'));
  const db = createDatabase(path.join(dir, 'workspace.db'));
  t.after(() => { db.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  createUser(db, { name: 'Recovery manager', email: 'recovery@example.test', password: 'recovery-test-only', role: 'manager' });
  const id = addProduct(db, { sku: 'RECOVERY', name: 'Recovery product', unitPrice: 1, stockQuantity: 5, reorderLevel: 0 });
  const backup = exportBackup(db);
  adjustStock(db, { productId: id, quantity: 2, reason: 'After snapshot' });
  const blocked = path.join(dir, 'file-not-directory'); fs.writeFileSync(blocked, 'test');
  assert.throws(() => restoreBackup(db, backup, null, { safetyDirectory: blocked }));
  assert.equal(db.prepare('SELECT stock_quantity n FROM products').get().n, 7);
  const safetyDirectory = path.join(dir, 'backups');
  restoreBackup(db, backup, null, { safetyDirectory });
  assert.equal(db.prepare('SELECT stock_quantity n FROM products').get().n, 5);
  const safety = fs.readFileSync(path.join(safetyDirectory, fs.readdirSync(safetyDirectory)[0]), 'utf8');
  restoreBackup(db, safety);
  assert.equal(db.prepare('SELECT stock_quantity n FROM products').get().n, 7);
});

test('FINAL-07 password changes revoke every session and expired sessions cannot mutate data', async t => {
  const { db, client } = await startTestServer(t);
  const first = await client().setup(); const second = await client().login();
  assert.equal((await first.post('/account/password', { currentPassword: 'test-password-123', password: 'new-test-password-456' })).status, 302);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM sessions').get().n, 0);
  assert.equal((await second.request('/')).location, '/login');
  await first.login('manager@example.test', 'new-test-password-456');
  db.prepare('UPDATE sessions SET expires_at=0').run();
  assert.equal((await first.request('/')).location, '/login');
  assert.notEqual((await first.post('/orders', { customerName: 'Expired', productId: 1, quantity: 1 })).status, 200);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM orders').get().n, 0);
});

test('FINAL-08 malformed forms, missing CSRF and unknown records return controlled errors', async t => {
  const { client } = await startTestServer(t); const user = await client().setup();
  assert.equal((await user.post('/products/1/adjust', { quantity: 1, reason: 'No token' }, { omitCsrf: true })).status, 403);
  for (const url of ['/orders/99999', '/purchases/99999', '/customers/99999', '/missing'])
    assert.equal((await user.request(url)).status, 404);
  const bad = await user.request('/orders', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: Array.from({ length: 1001 }, (_, i) => `a${i}=1`).join('&') });
  assert.equal(bad.status, 413);
  assert.doesNotMatch(bad.body, /ReferenceError|node_modules|SqliteError/);
  assert.equal((await user.request('/')).status, 200);
});

test('FINAL-09 ten-thousand-product pagination is bounded and preserves filtered results', t => {
  const db = createDatabase(':memory:'); t.after(() => db.close());
  db.transaction(() => {
    const insert = db.prepare('INSERT INTO products (sku,name,unit_price,stock_quantity,reorder_level) VALUES (?,?,1,0,0)');
    for (let i = 0; i < 10000; i++) insert.run(`LOAD-${i}`, `Load product ${String(i).padStart(5, '0')}`);
  })();
  const start = performance.now();
  const result = q.products(db, { q: 'LOAD-', page: '200', limit: '50', sort: 'name' });
  const duration = performance.now() - start;
  assert.equal(result.total, 10000); assert.equal(result.rows.length, 50);
  assert.equal(result.page, 200); assert.equal(result.rows[49].sku, 'LOAD-9999');
  assert.ok(duration < 5000, `Local bounded-list smoke budget exceeded: ${duration}ms`);
  t.diagnostic(`10000 products, page 200, 50 rows: ${duration.toFixed(2)}ms; local smoke check, not a production benchmark.`);
});
