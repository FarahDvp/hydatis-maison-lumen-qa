# Maison Lumen – QA Test Automation

## 1. Project Overview

This project contains a black-box API testing solution for the Maison Lumen e-commerce application.

The objective is to validate the cart and promotional-code API against the requirements described in `qa/SPEC.md`, identify defects, and report the test results.

The existing API server is treated as the **System Under Test (SUT)**. Its implementation has not been modified.

## 2. Prerequisites

Before running the project, make sure you have:

- Node.js 22 or a compatible version.
- npm (included with Node.js).
- Git (optional, for repository operations).

No external testing dependencies are required.

## 3. How to Start the API Server Locally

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

## 4. How to Run the Tests

Open a **second terminal** at the project root directory (not inside `qa`).

Run the complete test suite:

```bash
npm test
```

The `test` script in `package.json` is configured as follows:

```json
"test": "node --test --test-concurrency=1"
```

The `--test-concurrency=1` option configures Node.js to execute test files sequentially, one at a time, instead of running them simultaneously.

This helps prevent interference between tests that share API state, such as product stock, carts, and orders.

### Running an Individual Test File

For example:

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

The API server must also be running when executing an individual test file.

## 5. How to Read the Results

The Node.js test runner displays the execution results:

- **✔ Passed:** The actual API behavior matches the expected result.
- **✖ Failed:** The actual API behavior differs from the expected result.

The final summary provides:

- `tests`: Total number of executed test cases.
- `pass`: Number of successful tests.
- `fail`: Number of failed tests.
- `duration_ms`: Total execution time.

For failed tests, compare the expected and actual values to identify the problem.

### Property-Based Testing

The `totals-property.test.js` file generates 100 scenarios inside a single Node.js test.

These generated scenarios are reported separately and must not be added to the total number of Node.js test cases.

A fixed seed ensures that the generated scenarios are repeatable.

## 6. Continuous Integration – GitHub Actions

The project includes a GitHub Actions workflow located at:

```text
.github/workflows/ci.yml
```

The workflow automates the API testing process whenever code is pushed to the `main` branch or a pull request targeting `main` is created.

### CI Workflow Steps

1. **Checkout repository:** Retrieves the project source code.
2. **Setup Node.js:** Configures Node.js 22 in the GitHub Actions environment.
3. **Start API server:** Starts the Maison Lumen API in the background.
4. **Wait for API readiness:** Checks whether the API is available before executing the tests.
5. **Run automated tests:** Executes the test suite using `npm test`.
6. **Stop API server:** Stops the API server after execution, including when the test step fails.

### Local Execution vs. CI Execution

| Local execution | GitHub Actions |
|---|---|
| API server started manually | API server started automatically |
| Tests executed from a terminal | Tests executed by the workflow |
| Results displayed locally | Results displayed in GitHub Actions |
| Server stopped manually | Server stopped automatically |

The workflow provides automated test execution and reporting. It does not include an application deployment step.

## 7. What Is Not Covered

The current test suite does not provide exhaustive coverage of:

- All possible combinations of cart items and promotional codes.
- Every possible invalid request and malformed JSON input.
- Load, stress, and performance testing.
- Security testing and vulnerability assessment.
- Frontend, browser compatibility, and accessibility testing.
- Production environment and database behavior.
- All possible concurrency scenarios.

The tests focus primarily on the API's functional requirements described in `qa/SPEC.md`.

## 8. Technical Choices

The test solution uses the following technologies and approaches:

- **Node.js built-in `node:test`:** Chosen instead of an external testing framework such as Jest to keep the setup lightweight and avoid unnecessary dependencies.
- **Native `fetch`:** Used to send HTTP requests to the running API.
- **HTTP-based testing:** Tests interact with the API through its endpoints instead of importing server functions directly. This allows verification of HTTP status codes, response bodies, and actual business behavior.
- **Separate test files:** Tests are organised by functional area to make execution, maintenance, and defect investigation easier.
- **Fixed-seed property-based testing:** Used to generate 100 repeatable calculation scenarios and explore a wider range of monetary values.
- **GitHub Actions:** Used to automate the test execution process through a CI workflow.

## 9. Test Scope and Known Defects

Test failures are not automatically considered test implementation errors. They may reveal differences between the expected behavior defined in the specification and the actual API behavior.

Identified defects are documented in the `bug-reports/` directory.

The CI workflow intentionally preserves these test results. A failed assertion causes the test command, and consequently the CI job, to report failure. This makes existing issues visible rather than hiding them.
