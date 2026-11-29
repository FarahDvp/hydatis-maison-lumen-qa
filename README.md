# README

## 1. How to Start the API Server

Open a terminal at the project root and navigate to the `qa` directory:

```bash
cd qa
```

Start the API server:

```bash
node server.js
```

The API should be available at:

```text
http://localhost:3002
```

Keep this terminal open while running the tests.

## 2. How to Run the Tests

Open a **second terminal** at the project root directory (not inside `qa`).

Run the complete test suite:

```bash
npm test
```

The `test` script in `package.json` is configured as follows:

```json
"test": "node --test --test-concurrency=1"
```

The `--test-concurrency=1` option configures Node.js to execute test files sequentially, one at a time, instead of running them simultaneously. This helps prevent interference between tests that share API state, such as product stock, carts, and orders.

To run an individual test file:

```bash
node --test tests/input-validation.test.js
```

Other available test files:

```bash
node --test tests/quantities-stock.test.js
node --test tests/totals-rounding.test.js
node --test tests/totals-property.test.js
node --test tests/promo-codes.test.js
node --test tests/checkout-orders.test.js
node --test tests/concurrency.test.js
```

## 3. How to Read the Results

The Node.js test runner displays the execution results:

- **✔ Passed:** The actual API behavior matches the expected result.
- **✖ Failed:** The actual API behavior differs from the expected result.

The final summary provides:

- `tests`: Total number of executed test cases.
- `pass`: Number of successful tests.
- `fail`: Number of failed tests.
- `duration_ms`: Total execution time.

For failed tests, compare the expected and actual values to identify the problem.

**Property-based testing:**

The `totals-property.test.js` file generates 100 scenarios inside a single Node.js test.

Its generated scenarios are reported separately and must not be added to the total number of Node.js test cases.

## 4. What Is Not Covered

The current test suite does not provide exhaustive coverage of:

- All possible combinations of cart items and promotional codes.
- Every possible invalid request and malformed JSON input.
- Load, stress, and performance testing.
- Security testing and vulnerability assessment.
- Frontend, browser compatibility, and accessibility testing.
- Production environment and database behavior.
- All possible concurrency scenarios.

The tests focus primarily on the API's functional requirements described in `qa/SPEC.md`.

## 5. Technical Choices

The test solution uses the following technologies and approaches:

- **Node.js built-in `node:test`:** Chosen instead of an external testing framework such as Jest to keep the setup lightweight and avoid unnecessary dependencies.
- **Native `fetch`:** Used to send HTTP requests to the running API.
- **HTTP-based testing:** Tests interact with the API through its endpoints instead of importing server functions directly. This allows verification of HTTP status codes, response bodies, and actual business behavior.
- **Separate test files:** Tests are organised by functional area to make execution, maintenance, and defect investigation easier.
- **Fixed-seed property-based testing:** Used to generate 100 repeatable calculation scenarios and explore a wider range of monetary values.

The existing API server was treated as the System Under Test. Its implementation was not modified.