const test = require('node:test');
const assert = require('node:assert/strict');

const api = require('../helpers/api-client');
const resetApi = require('../helpers/reset');

test.beforeEach(async () => {
  await resetApi();
});

async function createCart() {
  const response = await api.post('/carts');

  assert.equal(response.status, 201, 'Cart should be created');

  return response.data;
}

test('should add a new product to an empty cart', async () => {
  const cart = await createCart();

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 2
  });

  assert.equal(response.status, 201);

  assert.equal(response.data.items.length, 1);
  assert.equal(response.data.items[0].productId, 1);
  assert.equal(response.data.items[0].quantity, 2);
});

test('should increase quantity when adding an existing product', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 2
  });

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 3
  });

  assert.equal(response.status, 200);

  assert.equal(response.data.items.length, 1);
  assert.equal(response.data.items[0].quantity, 5);
});

test('should reject quantity 0 when adding a product', async () => {
  const cart = await createCart();

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 0
  });

  assert.equal(response.status, 400);
});

test('should reject negative quantity', async () => {
  const cart = await createCart();

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: -1
  });

  assert.equal(response.status, 400);
});

test('should reject more than 10 units of the same product', async () => {
  const cart = await createCart();

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 11
  });

  assert.equal(response.status, 422);
});

test('should allow exactly 10 units of the same product', async () => {
  const cart = await createCart();

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 10
  });

  assert.equal(response.status, 201);
  assert.equal(response.data.items[0].quantity, 10);
});

test('should allow adding a quantity equal to available stock', async () => {
  const cart = await createCart();

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 4,
    quantity: 3
  });

  assert.equal(response.status, 201);
  assert.equal(response.data.items[0].quantity, 3);
});

test('should reject a quantity greater than available stock', async () => {
  const cart = await createCart();

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 4,
    quantity: 4
  });

  assert.equal(response.status, 409);
});

test('should update the quantity of an existing cart item', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 2
  });

  const response = await api.patch(`/carts/${cart.id}/items/1`, {
    quantity: 5
  });

  assert.equal(response.status, 200);
  assert.equal(response.data.items.length, 1);
  assert.equal(response.data.items[0].quantity, 5);
});

test('should remove a cart item when quantity is set to zero', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 2
  });

  const response = await api.patch(`/carts/${cart.id}/items/1`, {
    quantity: 0
  });

  assert.equal(response.status, 200);
  assert.equal(response.data.items.length, 0);
});

test('should reject a negative quantity when updating a cart item', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 2
  });

  const response = await api.patch(`/carts/${cart.id}/items/1`, {
    quantity: -1
  });

  assert.equal(response.status, 400);

  const cartResponse = await api.get(`/carts/${cart.id}`);

  assert.equal(cartResponse.data.items[0].quantity, 2);
});

test('should return 404 when adding an unknown product', async () => {
  const cart = await createCart();

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 999,
    quantity: 1
  });

  assert.equal(response.status, 404);
});

test('should return 404 when retrieving an unknown cart', async () => {
  const response = await api.get('/carts/unknown-cart');

  assert.equal(response.status, 404);
});

test('should return 404 when adding an item to an unknown cart', async () => {
  const response = await api.post('/carts/unknown-cart/items', {
    productId: 1,
    quantity: 1
  });

  assert.equal(response.status, 404);
});

test('should reject adding a product with zero stock', async () => {
  const cart = await createCart();

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 8,
    quantity: 1
  });

  assert.equal(response.status, 409);
});

test('should reject adding items to a checked-out cart', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 2
  });

  const checkoutResponse = await api.post(
    `/carts/${cart.id}/checkout`
  );

  assert.equal(checkoutResponse.status, 201);

  const response = await api.post(`/carts/${cart.id}/items`, {
    productId: 2,
    quantity: 1
  });

  assert.equal(response.status, 409);
});

test('should reject updating items in a checked-out cart', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 2
  });

  const checkoutResponse = await api.post(
    `/carts/${cart.id}/checkout`
  );

  assert.equal(checkoutResponse.status, 201);

  const response = await api.patch(
    `/carts/${cart.id}/items/1`,
    { quantity: 3 }
  );

  assert.equal(response.status, 409);
});


