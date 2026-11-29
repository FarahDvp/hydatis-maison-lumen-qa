# Test Traceability Matrix — Maison Lumen API

## 1. Purpose

This document maps the requirements defined in `qa/SPEC.md` to the automated API tests and manual Postman verification performed for the Maison Lumen API.

It provides traceability between:

- The expected behaviour described in the specification.
- The automated test files covering each requirement.
- The results obtained from automated execution.
- The manual verification performed using Postman.
- The confirmed defects documented in `BUGS.md`.

The specification is the source of truth. Any difference between the expected behaviour and the running API is treated as a potential defect.

## 2. Requirement Traceability Matrix

### Status definitions

- **Passed:** The requirement was successfully verified for the tested scenario.
- **Partially verified:** Some aspects were tested, but not all conditions were covered.
- **Failed:** The API did not behave as required; a related bug was identified.
- **Not individually mapped:** The aggregate automated test report does not provide enough information to assign a separate result to this requirement.
- **Not tested:** No corresponding manual Postman verification was reported.

| Requirement ID | Specification Reference | Requirement / Expected Behaviour | Automated Test File(s) | Automated Result | Postman Verification |
|---|---|---|---|---|---|
| REQ-01 | §2 — Endpoints | Retrieve the product catalogue and a product by ID, including `id`, `name`, `priceCents` and `stock`. | `input-validation.test.js` | Not individually mapped | Passed — GET all products and GET product by ID were tested. |
| REQ-02 | §3.1 — POST quantity validation | POST quantity must be an integer greater than or equal to 1. Invalid quantities must return 400. | `input-validation.test.js`, `quantities-stock.test.js` | Failed — BUG-01 | Not tested manually. |
| REQ-03 | §3.1 — PATCH quantity validation | PATCH quantity must be an integer greater than or equal to 0. Setting quantity to 0 must remove the line. | `input-validation.test.js`, `quantities-stock.test.js` | Not individually mapped | Partially verified — quantity updates and item deletion were tested, but PATCH quantity 0 was not confirmed. |
| REQ-04 | §3.2 — Maximum quantity | A cart line cannot contain more than 10 units of the same product. Above this limit, the API must return 422. | `quantities-stock.test.js` | Not individually mapped | Not tested manually. |
| REQ-05 | §3.3 — Stock validation | A line cannot exceed available stock. Exactly the available stock must be accepted. Exceeding stock must return 409. | `quantities-stock.test.js` | Failed — BUG-02 | Not tested manually for the exact-stock boundary. |
| REQ-06 | §3.4 — Adding products | Adding an existing product increases its quantity and returns 200. Adding a new product creates a line and returns 201. | `quantities-stock.test.js` | Not individually mapped | Passed for the tested add and update scenarios. |
| REQ-07 | §3.5 — Checked-out cart | A cart with status `checked_out` cannot be modified. Modification attempts must return 409. | `checkout-orders.test.js`, `quantities-stock.test.js` | Not individually mapped | Not tested manually. |
| REQ-08 | §4 — Totals | Recalculate subtotal, discount, shipping and total correctly. Percentage discounts must use half-up rounding. Free shipping applies when the post-discount subtotal is at least 5000 cents, when FREESHIP is applied, or when the cart is empty. | `totals-rounding.test.js`, `totals-property.test.js` | Failed — BUG-03 and BUG-08 | Partially verified — normal totals and several promo-code totals were tested, but the rounding and shipping calculation defects remain. |
| REQ-09 | §5 — WELCOME10 | Apply a 10% discount to the subtotal, rounded half up to the nearest cent. | `promo-codes.test.js` | Not individually mapped | Passed for the tested subtotal of 3990 cents. |
| REQ-10 | §5 — FIVEOFF | Apply a 500-cent discount when the subtotal before discount is at least 3000 cents. Otherwise, return 422. | `promo-codes.test.js` | Not individually mapped | Passed — eligible subtotal returned a 500-cent discount; below-minimum subtotal returned 422. |
| REQ-11 | §5 — SUMMER25 | Apply a 25% discount until 31 August 2026 UTC included. An expired code must return 422. | `promo-codes.test.js` | Failed — BUG-05 | Failed — the expired code returned 404 instead of 422. |
| REQ-12 | §5 — FREESHIP | Applying FREESHIP must set shipping costs to 0. | `promo-codes.test.js` | Not individually mapped | Passed — shipping was 0 after applying FREESHIP. |
| REQ-13 | §5 — Discount-code combination | A cart can contain at most one discount code, optionally combined with FREESHIP. Applying a second discount code must return 409 without changing the cart. | `promo-codes.test.js` | Failed — BUG-04 | Not tested manually. |
| REQ-14 | §6 — Checkout validation | Checkout requires an open, non-empty cart. Empty carts must return 422. Insufficient stock must return 409 without changing the cart or stock. | `checkout-orders.test.js`, `concurrency.test.js` | Not individually mapped | Partially verified — successful checkout was tested; empty-cart and insufficient-stock checkout scenarios were not confirmed. |
| REQ-15 | §6 — Successful checkout | Successful checkout must create an order with status `pending_payment`, copy the cart items and totals, decrease stock and change the cart status to `checked_out`. | `checkout-orders.test.js` | Not individually mapped | Partially verified — order creation, status and totals were checked. The complete set of checkout side effects was not independently verified. |
| REQ-16 | §6 — Concurrent checkout | Stock must never become negative, including when two customers check out simultaneously. | `concurrency.test.js` | Failed — BUG-07 | Not tested manually. |
| REQ-17 | §6 — Order status transitions | Only the specified transitions are allowed: `pending_payment → paid`, `paid → shipped`, `pending_payment → cancelled` and `paid → cancelled`. Other transitions must return 409. | `checkout-orders.test.js` | Failed — BUG-06 | Partially failed — valid transitions and several forbidden repeated transitions were tested. However, shipping a `pending_payment` order incorrectly returned 200 instead of 409. |
| REQ-18 | §6 — Cancellation and stock restoration | Cancelling an eligible order must restore the reserved stock. Shipped and cancelled orders are final. | `checkout-orders.test.js` | Not individually mapped | Passed — stock was restored after cancelling both pending-payment and paid orders. Cancelling a shipped order returned 409. |
