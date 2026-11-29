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

test('should calculate the subtotal correctly', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 2
  });

  const response = await api.get(`/carts/${cart.id}`);

  assert.equal(response.status, 200);
  assert.equal(response.data.subtotalCents, 3990);
});

test('should apply shipping fees when subtotal is below 5000 cents', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 2
  });

  const response = await api.get(`/carts/${cart.id}`);

  assert.equal(response.status, 200);
  assert.equal(response.data.shippingCents, 490);
});

test('should apply free shipping when subtotal is exactly 5000 cents', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 2,
    quantity: 4
  });

  const response = await api.get(`/carts/${cart.id}`);

  assert.equal(response.status, 200);
  assert.equal(response.data.subtotalCents, 5000);
  assert.equal(response.data.shippingCents, 0);
});

test('should apply free shipping to an empty cart', async () => {
  const cart = await createCart();

  const response = await api.get(`/carts/${cart.id}`);

  assert.equal(response.status, 200);
  assert.equal(response.data.shippingCents, 0);
});

test('should calculate the total correctly without a discount', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 2
  });

  const response = await api.get(`/carts/${cart.id}`);

  assert.equal(response.status, 200);
  assert.equal(response.data.subtotalCents, 3990);
  assert.equal(response.data.discountCents, 0);
  assert.equal(response.data.shippingCents, 490);
  assert.equal(response.data.totalCents, 4480);
});

test('should calculate a 10 percent discount correctly', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 2
  });

  await api.post(`/carts/${cart.id}/promo`, {
    code: 'WELCOME10'
  });

  const response = await api.get(`/carts/${cart.id}`);

  assert.equal(response.status, 200);
  assert.equal(response.data.subtotalCents, 3990);
  assert.equal(response.data.discountCents, 399);
  assert.equal(response.data.shippingCents, 490);
  assert.equal(response.data.totalCents, 4081);
});

test('should round percentage discounts half up to the nearest cent', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 7,
    quantity: 5
  });

  await api.post(`/carts/${cart.id}/promo`, {
    code: 'WELCOME10'
  });

  const response = await api.get(`/carts/${cart.id}`);

  assert.equal(response.status, 200);
  assert.equal(response.data.subtotalCents, 3995);
  assert.equal(response.data.discountCents, 400);
  assert.equal(response.data.totalCents, 4085);
});

test('should calculate the total with a discount and free shipping', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 2,
    quantity: 4
  });

  await api.post(`/carts/${cart.id}/promo`, {
    code: 'WELCOME10'
  });

  await api.post(`/carts/${cart.id}/promo`, {
    code: 'FREESHIP'
  });

  const response = await api.get(`/carts/${cart.id}`);

  assert.equal(response.status, 200);
  assert.equal(response.data.subtotalCents, 5000);
  assert.equal(response.data.discountCents, 500);
  assert.equal(response.data.shippingCents, 0);
  assert.equal(response.data.totalCents, 4500);
});

test('should round percentage discounts down when decimal part is below 0.5', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 7,
    quantity: 2
  });

  await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 1
  });

  await api.post(`/carts/${cart.id}/promo`, {
    code: 'WELCOME10'
  });

  const response = await api.get(`/carts/${cart.id}`);

  assert.equal(response.status, 200);
  assert.equal(response.data.subtotalCents, 3593);
  assert.equal(response.data.discountCents, 359);
});

test('should round percentage discounts up when decimal part is above 0.5', async () => {
  const cart = await createCart();

  await api.post(`/carts/${cart.id}/items`, {
    productId: 7,
    quantity: 2
  });

  await api.post(`/carts/${cart.id}/items`, {
    productId: 1,
    quantity: 2
  });

  await api.post(`/carts/${cart.id}/promo`, {
    code: 'WELCOME10'
  });

  const response = await api.get(`/carts/${cart.id}`);

  assert.equal(response.status, 200);
  assert.equal(response.data.subtotalCents, 5588);
  assert.equal(response.data.discountCents, 559);
});




