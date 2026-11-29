const api = require('./api-client');

async function resetApi() {
  const response = await api.post('/reset');

  if (!response.ok) {
    throw new Error(
      `API reset failed. HTTP status: ${response.status}`
    );
  }

  return response.data;
}

module.exports = resetApi;
