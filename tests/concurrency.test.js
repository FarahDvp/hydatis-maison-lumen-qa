const test = require('node:test');
const assert = require('node:assert/strict');

const api = require('../helpers/api-client');
const resetApi = require('../helpers/reset');

test.beforeEach(async () => {
  await resetApi();
});

async function createCart() {
  const response = await api.post('/carts');

  assert.equal(response.status, 201);

  return response.data;
}

async function addProduct(cartId, productId, quantity) {
  return api.post(`/carts/${cartId}/items`, {
    productId,
    quantity
  });
}

test('should prevent overselling when two carts check out simultaneously', async () => {
  const productBefore = await api.get('/products/4');

  assert.equal(productBefore.status, 200);
  assert.equal(productBefore.data.stock, 3);

  const cartA = await createCart();
  const cartB = await createCart();

  const addA = await addProduct(cartA.id, 4, 2);
  const addB = await addProduct(cartB.id, 4, 2);

  assert.ok([200, 201].includes(addA.status));
  assert.ok([200, 201].includes(addB.status));

  const checkoutResults = await Promise.all([
    api.post(`/carts/${cartA.id}/checkout`),
    api.post(`/carts/${cartB.id}/checkout`)
  ]);

  const statuses = checkoutResults
    .map(response => response.status)
    .sort((a, b) => a - b);

  assert.deepEqual(statuses, [201, 409]);

  const productAfter = await api.get('/products/4');

  assert.equal(productAfter.status, 200);
  assert.equal(productAfter.data.stock, 1);
  assert.ok(productAfter.data.stock >= 0);

  const cartAAfter = await api.get(`/carts/${cartA.id}`);
  const cartBAfter = await api.get(`/carts/${cartB.id}`);

  const cartStatuses = [
    cartAAfter.data.status,
    cartBAfter.data.status
  ].sort();

  assert.deepEqual(cartStatuses, ['checked_out', 'open']);
});
