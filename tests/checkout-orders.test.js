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

async function createOrder(productId = 1, quantity = 2) {
  const cart = await createCart();

  const addResponse = await addProduct(
    cart.id,
    productId,
    quantity
  );

  assert.ok(
    addResponse.status === 201 || addResponse.status === 200
  );

  const checkoutResponse = await api.post(
    `/carts/${cart.id}/checkout`
  );

  assert.equal(checkoutResponse.status, 201);

  return {
    cart,
    order: checkoutResponse.data
  };
}

test('should reject checkout of an empty cart', async () => {
  const cart = await createCart();

  const response = await api.post(
    `/carts/${cart.id}/checkout`
  );

  assert.equal(response.status, 422);
});

test('should create an order when checking out a valid cart', async () => {
  const cart = await createCart();

  await addProduct(cart.id, 1, 2);

  const response = await api.post(
    `/carts/${cart.id}/checkout`
  );

  assert.equal(response.status, 201);
  assert.equal(response.data.status, 'pending_payment');
});

test('should decrease product stock after checkout', async () => {
  const productBefore = await api.get('/products/1');
  const cart = await createCart();

  await addProduct(cart.id, 1, 2);

  const checkoutResponse = await api.post(
    `/carts/${cart.id}/checkout`
  );

  assert.equal(checkoutResponse.status, 201);

  const productAfter = await api.get('/products/1');

  assert.equal(
    productAfter.data.stock,
    productBefore.data.stock - 2
  );
});

test('should mark the cart as checked_out after checkout', async () => {
  const cart = await createCart();

  await addProduct(cart.id, 1, 2);

  const checkoutResponse = await api.post(
    `/carts/${cart.id}/checkout`
  );

  assert.equal(checkoutResponse.status, 201);

  const cartResponse = await api.get(`/carts/${cart.id}`);

  assert.equal(cartResponse.data.status, 'checked_out');
});

test('should reject cart modification after checkout', async () => {
  const { cart } = await createOrder();

  const response = await addProduct(cart.id, 1, 1);

  assert.equal(response.status, 409);
});

test('should allow payment of a pending_payment order', async () => {
  const { order } = await createOrder();

  const response = await api.post(
    `/orders/${order.id}/pay`
  );

  assert.equal(response.status, 200);

  const orderResponse = await api.get(
    `/orders/${order.id}`
  );

  assert.equal(orderResponse.data.status, 'paid');
});

test('should allow shipping of a paid order', async () => {
  const { order } = await createOrder();

  await api.post(`/orders/${order.id}/pay`);

  const response = await api.post(
    `/orders/${order.id}/ship`
  );

  assert.equal(response.status, 200);

  const orderResponse = await api.get(
    `/orders/${order.id}`
  );

  assert.equal(orderResponse.data.status, 'shipped');
});

test('should allow cancellation of a pending_payment order', async () => {
  const { order } = await createOrder();

  const response = await api.post(
    `/orders/${order.id}/cancel`
  );

  assert.equal(response.status, 200);

  const orderResponse = await api.get(
    `/orders/${order.id}`
  );

  assert.equal(orderResponse.data.status, 'cancelled');
});

test('should restore product stock after order cancellation', async () => {
  const productBefore = await api.get('/products/1');

  const { order } = await createOrder(1, 2);

  const cancelResponse = await api.post(
    `/orders/${order.id}/cancel`
  );

  assert.equal(cancelResponse.status, 200);

  const productAfter = await api.get('/products/1');

  assert.equal(
    productAfter.data.stock,
    productBefore.data.stock
  );
});

test('should allow cancellation of a paid order', async () => {
  const { order } = await createOrder();

  await api.post(`/orders/${order.id}/pay`);

  const response = await api.post(
    `/orders/${order.id}/cancel`
  );

  assert.equal(response.status, 200);

  const orderResponse = await api.get(
    `/orders/${order.id}`
  );

  assert.equal(orderResponse.data.status, 'cancelled');
});

test('should reject shipping of a pending_payment order', async () => {
  const { order } = await createOrder();

  const response = await api.post(
    `/orders/${order.id}/ship`
  );

  assert.equal(response.status, 409);
});

test('should reject payment of an already paid order', async () => {
  const { order } = await createOrder();

  await api.post(`/orders/${order.id}/pay`);

  const secondPayment = await api.post(
    `/orders/${order.id}/pay`
  );

  assert.equal(secondPayment.status, 409);
});

test('should reject cancellation of a shipped order', async () => {
  const { order } = await createOrder();

  await api.post(`/orders/${order.id}/pay`);
  await api.post(`/orders/${order.id}/ship`);

  const response = await api.post(
    `/orders/${order.id}/cancel`
  );

  assert.equal(response.status, 409);
});
