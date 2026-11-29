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

test('should apply WELCOME10 discount correctly', async () => {
  const cart = await createCart();

  await addProduct(cart.id, 1, 2);

  const promoResponse = await api.post(
    `/carts/${cart.id}/promo`,
    { code: 'WELCOME10' }
  );

  assert.equal(promoResponse.status, 200);

  const cartResponse = await api.get(`/carts/${cart.id}`);

  assert.equal(cartResponse.data.subtotalCents, 3990);
  assert.equal(cartResponse.data.discountCents, 399);
});

test('should not apply the same promo code twice', async () => {
  const cart = await createCart();

  await addProduct(cart.id, 1, 2);

  await api.post(`/carts/${cart.id}/promo`, {
    code: 'WELCOME10'
  });

  const secondResponse = await api.post(
    `/carts/${cart.id}/promo`,
    { code: 'WELCOME10' }
  );

  assert.equal(secondResponse.status, 200);

  const cartResponse = await api.get(`/carts/${cart.id}`);

  assert.equal(cartResponse.data.discountCents, 399);
});

test('should apply FIVEOFF when subtotal is at least 3000 cents', async () => {
  const cart = await createCart();

  await addProduct(cart.id, 1, 2);

  const promoResponse = await api.post(
    `/carts/${cart.id}/promo`,
    { code: 'FIVEOFF' }
  );

  assert.equal(promoResponse.status, 200);

  const cartResponse = await api.get(`/carts/${cart.id}`);

  assert.equal(cartResponse.data.subtotalCents, 3990);
  assert.equal(cartResponse.data.discountCents, 500);
});

test('should reject FIVEOFF when subtotal is below 3000 cents', async () => {
  const cart = await createCart();

  await addProduct(cart.id, 7, 1);

  const promoResponse = await api.post(
    `/carts/${cart.id}/promo`,
    { code: 'FIVEOFF' }
  );

  assert.equal(promoResponse.status, 422);
});

test('should apply FREESHIP and set shipping to zero', async () => {
  const cart = await createCart();

  await addProduct(cart.id, 1, 1);

  const promoResponse = await api.post(
    `/carts/${cart.id}/promo`,
    { code: 'FREESHIP' }
  );

  assert.equal(promoResponse.status, 200);

  const cartResponse = await api.get(`/carts/${cart.id}`);

  assert.equal(cartResponse.data.shippingCents, 0);
});

test('should reject an unknown promo code with 404', async () => {
  const cart = await createCart();

  const response = await api.post(
    `/carts/${cart.id}/promo`,
    { code: 'UNKNOWN' }
  );

  assert.equal(response.status, 404);
});

test('should reject a second discount code with 409', async () => {
  const cart = await createCart();

  await addProduct(cart.id, 1, 2);

  await api.post(`/carts/${cart.id}/promo`, {
    code: 'WELCOME10'
  });

  const secondResponse = await api.post(
    `/carts/${cart.id}/promo`,
    { code: 'FIVEOFF' }
  );

  assert.equal(secondResponse.status, 409);
});

test('should allow a discount code combined with FREESHIP', async () => {
  const cart = await createCart();

  await addProduct(cart.id, 1, 2);

  const discountResponse = await api.post(
    `/carts/${cart.id}/promo`,
    { code: 'WELCOME10' }
  );

  const shippingResponse = await api.post(
    `/carts/${cart.id}/promo`,
    { code: 'FREESHIP' }
  );

  assert.equal(discountResponse.status, 200);
  assert.equal(shippingResponse.status, 200);

  const cartResponse = await api.get(`/carts/${cart.id}`);

  assert.equal(cartResponse.data.discountCents, 399);
  assert.equal(cartResponse.data.shippingCents, 0);
});

test('should reject SUMMER25 because it expired on 31 August 2026', async () => {
  const cart = await createCart();

  await addProduct(cart.id, 1, 2);

  const response = await api.post(
    `/carts/${cart.id}/promo`,
    { code: 'SUMMER25' }
  );

  assert.equal(response.status, 422);
});
