
const test = require('node:test');
const assert = require('node:assert/strict');

const api = require('../helpers/api-client');
const resetApi = require('../helpers/reset');

function createRandom(seed) {
  let state = seed >>> 0;

  return function () {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

async function createCart() {
  const response = await api.post('/carts');

  assert.equal(response.status, 201);

  return response.data;
}

test('should calculate totals correctly for 100 generated scenarios with a fixed seed', async () => {
  await resetApi();

  const random = createRandom(12345);

  const products = [
    { id: 1, priceCents: 1995 },
    { id: 2, priceCents: 1250 },
    { id: 3, priceCents: 2490 },
    { id: 7, priceCents: 799 }
  ];

  const failures = [];
  let passed = 0;

  for (let i = 0; i < 100; i++) {
    const scenario = i + 1;

    const productIndex = Math.floor(random() * products.length);
    const product = products[productIndex];

    const quantity = 1 + Math.floor(random() * 10);

    const expectedSubtotal = product.priceCents * quantity;

    const expectedDiscount = Math.floor(
      (expectedSubtotal * 10 + 50) / 100
    );

    const discountedSubtotal =
      expectedSubtotal - expectedDiscount;

    const expectedShipping =
      discountedSubtotal >= 5000 ? 0 : 490;

    const expectedTotal =
      discountedSubtotal + expectedShipping;

    try {
      const cart = await createCart();

      const addResponse = await api.post(
        `/carts/${cart.id}/items`,
        {
          productId: product.id,
          quantity
        }
      );

      assert.ok(
        addResponse.status === 200 ||
        addResponse.status === 201,
        'Failed to add product'
      );

      const promoResponse = await api.post(
        `/carts/${cart.id}/promo`,
        { code: 'WELCOME10' }
      );

      assert.equal(
        promoResponse.status,
        200,
        'Failed to apply WELCOME10'
      );

      const response = await api.get(`/carts/${cart.id}`);

      assert.equal(response.status, 200);

      assert.equal(
        response.data.subtotalCents,
        expectedSubtotal,
        'Incorrect subtotal'
      );

      assert.equal(
        response.data.discountCents,
        expectedDiscount,
        'Incorrect discount'
      );

      assert.equal(
        response.data.shippingCents,
        expectedShipping,
        'Incorrect shipping'
      );

      assert.equal(
        response.data.totalCents,
        expectedTotal,
        'Incorrect total'
      );

      passed++;

    } catch (error) {
      failures.push({
        scenario,
        productId: product.id,
        quantity,
        subtotal: expectedSubtotal,
        expectedDiscount,
        error: error.message
      });
    }
  }

  console.log('\n========== PROPERTY TEST SUMMARY ==========');
  console.log(`Seed: 12345`);
  console.log(`Total scenarios: 100`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failures.length}`);

  if (failures.length > 0) {
    console.log('\nFailed scenarios:');

    for (const failure of failures) {
      console.log(
        `Scenario ${failure.scenario} | ` +
        `Product ${failure.productId} | ` +
        `Quantity ${failure.quantity} | ` +
        `Subtotal ${failure.subtotal} | ` +
        `Expected discount ${failure.expectedDiscount} | ` +
        `Error: ${failure.error}`
      );
    }
  }

  console.log('===========================================\n');

  assert.equal(
    failures.length,
    0,
    `${failures.length} out of 100 scenarios failed.`
  );
});
