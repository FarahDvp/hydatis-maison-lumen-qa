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

test('should reject a request with missing productId', async () => {
  const cart = await createCart();

  const response = await api.post(`/carts/${cart.id}/items`, {
    quantity: 2
  });

  assert.equal(response.status, 400);
});

test('should reject a request with missing quantity', async () => {
  const cart = await createCart();

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 1
  });

  assert.equal(response.status, 400);
});

test('should reject productId when it is a string instead of an integer', async () => {
  const cart = await createCart();

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 'one',
    quantity: 2
  });

  assert.equal(response.status, 400);
});

test('should reject quantity when it is a string instead of an integer', async () => {
  const cart = await createCart();

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 'two'
  });

  assert.equal(response.status, 400);
});

test('should reject quantity equal to zero when adding a cart item', async () => {
  const cart = await createCart();

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 0
  });

  assert.equal(response.status, 400);
});

test('should reject a negative quantity when adding a cart item', async () => {
  const cart = await createCart();

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: -1
  });

  assert.equal(response.status, 400);
});

test('should reject a decimal quantity when adding a cart item', async () => {
  const cart = await createCart();

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 1.5
  });

  assert.equal(response.status, 400);
});

test('should reject a PATCH request with missing quantity', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 2
  });

  const response = await api.patch(
    `/carts/${cart.id}/items/1`,
    {}
  );

  assert.equal(response.status, 400);
});

test('should reject a PATCH request with a string quantity', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 2
  });

  const response = await api.patch(
    `/carts/${cart.id}/items/1`,
    { quantity: 'five' }
  );

  assert.equal(response.status, 400);
});

test('should reject a decimal quantity in a PATCH request', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 2
  });

  const response = await api.patch(
    `/carts/${cart.id}/items/1`,
    { quantity: 1.5 }
  );

  assert.equal(response.status, 400);
});

test('should reject a promo request with missing code', async () => {
  const cart = await createCart();

  const response = await api.post(
    `/carts/${cart.id}/promo`,
    {}
  );

  assert.equal(response.status, 400);
});

test('should reject a promo code when it is not a string', async () => {
  const cart = await createCart();

  const response = await api.post(
    `/carts/${cart.id}/promo`,
    { code: 123 }
  );

  assert.equal(response.status, 400);
});

test('should return 404 when the product does not exist', async () => {
  const cart = await createCart();

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 999,
    quantity: 1
  });

  assert.equal(response.status, 404);
});

test('should return 404 when the cart does not exist', async () => {
  const response = await api.post('/carts/unknown-cart/items', {
    productId: 1,
    quantity: 1
  });

  assert.equal(response.status, 404);
});
