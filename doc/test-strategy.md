# QA Test Strategy — Maison Lumen

**Project:** Cart and Promo Codes API  
**Role:** QA / Test Engineer  
**Version:** 1.0

## 1. Understanding the Need & Assumptions

The objective was to assess the functional reliability of Maison Lumen's cart and promotional code API and identify defects that could affect customers, payments, stock integrity, and order consistency.

The provided `SPEC.md` was treated as the single source of truth. The existing Node.js server was considered the System Under Test (SUT), and its implementation was not modified.

Main assumptions:
- Monetary values are represented as integer cents.
- The API runs locally on port `3002`.
- Test data can be reset using `POST /reset`.
- Tests must verify HTTP status codes, response bodies, and resulting business state.
- The specification defines the expected behavior, including business rules and order transitions.

## 2. Architecture & Technical Choices

The test architecture uses **Node.js, the built-in `node:test` framework, and native `fetch`**.

Tests communicate with the running API through HTTP requests. Seven test files cover input validation, quantities and stock, totals and rounding, property-based calculations, promotional codes, checkout and orders, and concurrency.

Two choices were considered:

1. **Jest vs. `node:test`:** I chose `node:test` to avoid additional dependencies and keep the test setup lightweight.
2. **Direct function testing vs. HTTP testing:** I chose HTTP testing to validate the actual API contract, including endpoints, status codes, responses, and business behavior.

## 3. Test Scope & Risk Prioritisation

Testing focused on the highest-risk business requirements:

| Priority | Risk | Testing focus |
|---|---|---|
| P1 | Stock integrity | Stock boundaries, checkout, concurrent purchases |
| P1 | Financial accuracy | Totals, discounts, shipping, rounding |
| P1 | Order consistency | Checkout, payment, shipping, cancellation |
| P1 | Promotion abuse | Eligibility, expiration, discount combinations |
| P2 | Input validation | Invalid quantities and request values |
| P2 | Cart rules | Quantity limits and cart modifications |

The suite contains **67 automated test cases: 54 passed and 13 failed**. Eight defects were documented. Property-based testing also evaluated 100 generated calculation scenarios, of which 74 passed and 26 failed.

Manual API verification was also performed using Postman.

Out of scope: exhaustive input combinations, full security assessment, production database behavior, frontend testing, accessibility, extensive load and stress testing, and all possible concurrency scenarios.

## 4. What I Cut & Why

Given the available time, I prioritised functional correctness and business-critical risks over broader testing activities.

The following were excluded:
- Full CI/CD pipeline implementation.
- Extensive performance and stress testing.
- Security and penetration testing.
- Frontend and browser compatibility testing.
- Exhaustive testing of every possible input combination.

These activities were cut to focus on the API's core business rules and provide reproducible evidence for the most important defects.

## 5. AI Usage & Verification

AI assistance was used to clarify technical questions, explore test scenarios, and support the preparation of QA documentation.

AI was also used to help structure the initial `test-matrix.md` template and organise the documentation.

AI suggestions were not accepted automatically. I checked them by:
- Comparing proposed behavior with the original `SPEC.md`.
- Verifying technical explanations against the actual API behavior.
- Testing explored scenarios manually through Postman and in automated test suites.
- Reviewing the test matrix against the actual test cases, execution results, and requirements.
- Ensuring all selected test scenarios align with business rules and requirements.

All final test decisions, execution, result analysis, and documentation validation were performed independently against the specification. AI was used strictly as a brainstorming and reference tool.

## 6. What I Would Do With One More Day

With one additional day, I would prioritise:
1. **Investigate and retest critical defects**, especially concurrent checkout, financial calculations, and invalid order transitions.
2. **Extend boundary and integration coverage** for scenarios not fully verified.
3. **Add CI/CD integration** to execute the automated tests consistently.
4. **Perform targeted performance and security checks** to identify additional risks.

**Success criterion:** Provide a reproducible and maintainable QA test suite, clear requirement traceability, and prioritised defect reports to support an informed assessment of the API's release readiness.