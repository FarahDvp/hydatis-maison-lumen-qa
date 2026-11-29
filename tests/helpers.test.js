const test = require('node:test');
const assert = require('node:assert/strict');

const api = require('../helpers/api-client');
const resetApi = require('../helpers/reset');

test('GET /products should return 8 products', async () => {
  const response = await api.get('/products');

  assert.equal(response.status, 200);
  assert.equal(response.data.length, 8);
});

test('POST /reset should reset the API successfully', async () => {
  const result = await resetApi();

  assert.equal(result.ok, true);
});
