# Bug Reports — Hydatis QA Case Study

## Summary

| ID | Title | Severity | Priority |
|---|---|---|---:|
| BUG-07 | Concurrent checkouts cause negative stock | Critical | 1 |
| BUG-03 | Percentage discounts are truncated instead of rounded correctly | Critical | 2 |
| BUG-04 | A second discount code is accepted | Critical | 3 |
| BUG-06 | An unpaid order can be shipped | Critical | 4 |
| BUG-08 | Free shipping is granted below the discounted subtotal threshold | Major | 5 |
| BUG-01 | Invalid quantities are accepted when adding cart items | Major | 6 |
| BUG-02 | Adding a quantity equal to available stock is rejected | Major | 7 |
| BUG-05 | Expired SUMMER25 promo code is treated as unknown | Major | 8 |

**Severity** is the impact if the bug reaches customers: **Critical** = money, stock or order data is wrong or can be abused; **Major** = a specification rule is broken but the damage is more limited; **Minor** = a small inconsistency or unclear message with no direct damage.

**Priority** is the recommended order for fixing the bugs, based on business impact and urgency. BUG-07 is prioritized first because concurrent checkouts can cause negative stock and overselling. BUG-03 and BUG-04 follow because they affect monetary calculations and discount rules. BUG-06 violates the order workflow by allowing unpaid orders to be shipped. BUG-08 can incorrectly grant free shipping, causing revenue loss. BUG-01 and BUG-02 affect quantity validation and valid purchase scenarios, while BUG-05 has a lower operational impact because it concerns the error classification of an expired promo code.

---
## Postman Validation

Manual API verification was performed using the Postman collection `Hydatis - Maison Lumen API`.

The following scenarios were tested:

| Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|
| Normal checkout | 201 Created | 201 Created | Passed |
| Retrieve order by ID | 200 OK | 200 OK | Passed |
| Pay pending order | 200 OK | 200 OK | Passed |
| Ship paid order | 200 OK | 200 OK | Passed |
| Ship unpaid order | 409 Conflict | 200 OK | Failed — BUG-06 |
| Cancel pending order | 200 OK | 200 OK | Passed |
| Restore stock after pending order cancellation | Stock = 25 | Stock = 25 | Passed |
| Cancel paid order | 200 OK | 200 OK | Passed |
| Restore stock after paid order cancellation | Stock = 25 | Stock = 25 | Passed |
| Cancel shipped order | 409 Conflict | 409 Conflict | Passed |
| Pay already paid order | 409 Conflict | 409 Conflict | Passed |
| Ship already shipped order | 409 Conflict | 409 Conflict | Passed |
| Cancel already cancelled order | 409 Conflict | 409 Conflict | Passed |

### Promo Code Verification

| Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|
| Apply WELCOME10 | Correct 10% discount | Correct for tested subtotal | Passed |
| Apply eligible FIVEOFF | 500-cent discount | 500 cents | Passed |
| Apply FIVEOFF below minimum subtotal | 422 Unprocessable Entity | 422 Unprocessable Entity | Passed |
| Apply FREESHIP | Shipping = 0 | Shipping = 0 | Passed |
| Apply expired SUMMER25 | 422 Unprocessable Entity | 404 Not Found | Failed — BUG-05 |
| Apply unknown promo code | 404 Not Found | 404 Not Found | Passed |

### Additional Observations

- BUG-06 was confirmed manually: the API accepts shipping an order with status `pending_payment`, returning HTTP 200 instead of HTTP 409.
- BUG-05 was confirmed manually: the expired `SUMMER25` promo code returns HTTP 404 instead of the expected HTTP 422.
- Cancellation correctly restores product stock after both pending and paid order cancellations.
- The API correctly rejects repeated payment, repeated shipping, repeated cancellation, and cancellation of shipped orders.
- No additional bugs were identified in the tested order lifecycle scenarios.

**Note:** Passing Postman tests do not invalidate bugs previously identified by automated tests. Each test suite provides complementary evidence.
---

## BUG-01: Invalid quantities are accepted when adding cart items

- **Severity / Priority:** Major / 6 — Invalid quantities can be stored in a cart, violating input validation rules and potentially affecting order calculations.
- **Specification reference:** `SPEC.md` — Cart item quantity rules. A quantity provided when adding an item must be an integer greater than or equal to 1. Invalid values must return HTTP 400.
- **Steps to reproduce:**
  1. Reset the API:
     ```powershell
     curl.exe -X POST http://localhost:3002/reset
     ```
  2. Create a new cart:
     ```powershell
     curl.exe -X POST http://localhost:3002/carts
     ```
  3. Copy the cart ID returned by the API. Replace `CART_ID` in the following requests with the actual ID.
  4. Send a request with quantity `0`:
     ```powershell
     curl.exe -X POST http://localhost:3002/carts/CART_ID/items -H "Content-Type: application/json" -d '{"productId":1,"quantity":0}'
     ```
  5. Repeat the request with quantity `-1`:
     ```powershell
     curl.exe -X POST http://localhost:3002/carts/CART_ID/items -H "Content-Type: application/json" -d '{"productId":1,"quantity":-1}'
     ```
- **Expected result:** Both requests should be rejected with HTTP 400 because the quantity must be an integer greater than or equal to 1. The cart should remain unchanged.
- **Actual result:** The API returns HTTP 201 and accepts both invalid quantities instead of rejecting them.
- **Notes:** The issue was reproduced by the automated tests for zero and negative quantities. It indicates that the API does not correctly validate the minimum quantity before adding an item to the cart.

---

## BUG-02: Adding a quantity equal to available stock is rejected

- **Severity / Priority:** Major / 7 — Customers cannot purchase the full available stock even though the requested quantity is valid.
- **Specification reference:** `SPEC.md` — Cart item quantity and stock rules. A request must be accepted when the requested quantity is equal to the available stock. Only quantities exceeding the stock should be rejected.
- **Steps to reproduce:**
  1. Reset the API:
     ```powershell
     curl.exe -X POST http://localhost:3002/reset
     ```
  2. Create a new cart:
     ```powershell
     curl.exe -X POST http://localhost:3002/carts
     ```
  3. Copy the cart ID returned by the API and replace `CART_ID` in the following request.
  4. Product `4` (Reed Diffuser Set) has an initial stock of 3 units. Add exactly 3 units:
     ```powershell
     curl.exe -X POST http://localhost:3002/carts/CART_ID/items -H "Content-Type: application/json" -d '{"productId":4,"quantity":3}'
     ```
- **Expected result:** The API should accept the request and return HTTP 201 because the requested quantity is exactly equal to the available stock.
- **Actual result:** The API returns HTTP 409 and rejects the request, even though 3 units are available.
- **Notes:** The issue was reproduced after resetting the API, confirming that product 4 starts with 3 units in stock. The stock comparison appears to reject quantities that are equal to the available stock instead of rejecting only quantities that exceed it.

---

## BUG-03: Percentage discounts are truncated instead of rounded correctly

- **Severity / Priority:** Critical / 2 — Incorrect rounding produces inaccurate monetary totals and can affect customer charges.
- **Specification reference:** `SPEC.md` — Cart totals and percentage discount calculation. Percentage discounts must be rounded half up to the nearest cent.
- **Steps to reproduce:**
  1. Reset the API:
     ```powershell
     curl.exe -X POST http://localhost:3002/reset
     ```
  2. Create a cart and copy its returned ID.
  3. Add 5 units of product `7` (Tea Towel, 799 cents each):
     ```powershell
     curl.exe -X POST http://localhost:3002/carts/CART_ID/items -H "Content-Type: application/json" -d '{"productId":7,"quantity":5}'
     ```
  4. Apply the `WELCOME10` promo code:
     ```powershell
     curl.exe -X POST http://localhost:3002/carts/CART_ID/promo -H "Content-Type: application/json" -d '{"code":"WELCOME10"}'
     ```
  5. Retrieve the cart and inspect the discount:
     ```powershell
     curl.exe http://localhost:3002/carts/CART_ID
     ```
  6. Reset the API and create another cart.
  7. Add 2 units of product `7` and 2 units of product `1`:
     ```powershell
     curl.exe -X POST http://localhost:3002/carts/CART_ID/items -H "Content-Type: application/json" -d '{"productId":7,"quantity":2}'
     curl.exe -X POST http://localhost:3002/carts/CART_ID/items -H "Content-Type: application/json" -d '{"productId":1,"quantity":2}'
     ```
  8. Apply `WELCOME10` again and retrieve the cart.
- **Expected result:**
  - Scenario 1: Subtotal = 3,995 cents. A 10% discount is 399.5 cents, which must be rounded half up to **400 cents**.
  - Scenario 2: Subtotal = 5,588 cents. A 10% discount is 558.8 cents, which must be rounded half up to **559 cents**.
- **Actual result:**
  - Scenario 1: The API returns a discount of **399 cents** instead of 400.
  - Scenario 2: The API returns a discount of **558 cents** instead of 559.
- **Notes:** Both scenarios were reproduced by the automated rounding tests. Additional failures were detected by `tests/totals-property.test.js` using fixed seed `12345`. The API returns a lower discount than expected in 23 of the 100 generated scenarios. The results indicate that the API does not consistently apply the specified half-up rounding rule. Although the observed difference is one cent per affected scenario, the calculation must be correct for monetary transactions.

---

## BUG-04: A second discount code is accepted

- **Severity / Priority:** Critical / 3 — Accepting multiple discount codes can result in an unauthorized reduction of the order total.
- **Specification reference:** `SPEC.md` — Promo code rules. A cart may have at most one discount code, with the optional exception of combining a discount code with `FREESHIP`. A second discount code must return HTTP 409.
- **Steps to reproduce:**
  1. Reset the API:
     ```powershell
     curl.exe -X POST http://localhost:3002/reset
     ```
  2. Create a cart and copy its returned ID.
  3. Add 2 units of product `4` (Reed Diffuser Set):
     ```powershell
     curl.exe -X POST http://localhost:3002/carts/CART_ID/items -H "Content-Type: application/json" -d '{"productId":4,"quantity":2}'
     ```
  4. Apply the first discount code, `WELCOME10`:
     ```powershell
     curl.exe -X POST http://localhost:3002/carts/CART_ID/promo -H "Content-Type: application/json" -d '{"code":"WELCOME10"}'
     ```
  5. Apply a second discount code, `FIVEOFF`:
     ```powershell
     curl.exe -X POST http://localhost:3002/carts/CART_ID/promo -H "Content-Type: application/json" -d '{"code":"FIVEOFF"}'
     ```
- **Expected result:** The second discount code should be rejected with HTTP 409. The cart should retain only the first discount code.
- **Actual result:** The API returns HTTP 200 when the second discount code is submitted, instead of returning the expected HTTP 409.
- **Notes:** The automated test confirms that the API accepts a second discount code on the same cart. This violates the one-discount-code rule. The actual discount calculation after the second request should be inspected separately before claiming that both discounts are applied.

---

## BUG-05: Expired SUMMER25 promo code is treated as unknown

- **Severity / Priority:** Major / 8 — The API returns an incorrect error status for a known but expired promotion.
- **Specification reference:** `SPEC.md` — Promo code validity rules. `SUMMER25` is valid until 31 August 2026 UTC inclusive. An expired promo code must return HTTP 422.
- **Steps to reproduce:**
  1. Reset the API:
     ```powershell
     curl.exe -X POST http://localhost:3002/reset
     ```
  2. Create a cart and copy its returned ID.
  3. Add a product to the cart:
     ```powershell
     curl.exe -X POST http://localhost:3002/carts/CART_ID/items -H "Content-Type: application/json" -d '{"productId":1,"quantity":2}'
     ```
  4. Apply `SUMMER25`:
     ```powershell
     curl.exe -X POST http://localhost:3002/carts/CART_ID/promo -H "Content-Type: application/json" -d '{"code":"SUMMER25"}'
     ```
- **Expected result:** Since the test is executed after 31 August 2026, the known `SUMMER25` code should be treated as expired and the API should return HTTP 422.
- **Actual result:** The API returns HTTP 404 and treats `SUMMER25` as an unknown promo code.
- **Notes:** This result was observed when running the test after the promotion's expiry date. The report assumes that the API uses the current runtime date to evaluate expiry. If the case study intends a fixed reference date, this behavior should be clarified with the specification owner.
The issue was also reproduced manually in Postman. The API returned HTTP 404 with the message "Unknown promo code" instead of the expected HTTP 422.

---

## BUG-06: An unpaid order can be shipped

- **Severity / Priority:** Critical / 4 — The API allows an invalid order state transition, potentially allowing an order to be shipped before payment.
- **Specification reference:** `SPEC.md` — Order status transitions. An order must transition from `pending_payment` to `paid` before it can be shipped. Shipping an unpaid order must return HTTP 409.
- **Steps to reproduce:**
  1. Reset the API:
     ```powershell
     curl.exe -X POST http://localhost:3002/reset
     ```
  2. Create a cart and copy its returned ID.
  3. Add a product to the cart:
     ```powershell
     curl.exe -X POST http://localhost:3002/carts/CART_ID/items -H "Content-Type: application/json" -d '{"productId":1,"quantity":1}'
     ```
  4. Check out the cart:
     ```powershell
     curl.exe -X POST http://localhost:3002/carts/CART_ID/checkout
     ```
  5. Copy the order ID returned by the checkout request.
  6. Attempt to ship the order without paying:
     ```powershell
     curl.exe -X POST http://localhost:3002/orders/ORDER_ID/ship
     ```
- **Expected result:** The API should reject the request with HTTP 409 because the order is still in `pending_payment`. Its status should remain unchanged.
- **Actual result:** The API returns HTTP 200 when the shipping request is submitted for an unpaid order.
- **Notes:** The automated test confirms the unexpected HTTP 200 response. A follow-up `GET /orders/ORDER_ID` should be used to verify whether the order status actually changes to `shipped` and to provide additional evidence of the invalid state transition.
The issue was also reproduced manually in Postman. A pending_payment order was successfully shipped, and the API returned HTTP 200 instead of HTTP 409. The order status changed to shipped.

---

## BUG-07: Concurrent checkouts cause negative stock

- **Severity / Priority:** Critical / 1 — Concurrent purchases can oversell products and cause stock data to become negative.
- **Specification reference:** `SPEC.md` — Checkout and concurrency rules. Stock must be rechecked during checkout, and concurrent checkouts must never cause stock to become negative. If stock is insufficient, the conflicting checkout must return HTTP 409 without changing the cart or stock.
- **Steps to reproduce:**
  1. Reset the API:
     ```powershell
     curl.exe -X POST http://localhost:3002/reset
     ```
  2. Product `4` (Reed Diffuser Set) has an initial stock of 3 units.
  3. Create two separate carts and copy their IDs.
  4. Add 2 units of product `4` to the first cart:
     ```powershell
     curl.exe -X POST http://localhost:3002/carts/CART_ID_1/items -H "Content-Type: application/json" -d '{"productId":4,"quantity":2}'
     ```
  5. Add 2 units of product `4` to the second cart:
     ```powershell
     curl.exe -X POST http://localhost:3002/carts/CART_ID_2/items -H "Content-Type: application/json" -d '{"productId":4,"quantity":2}'
     ```
  6. Send both checkout requests concurrently, as implemented in `tests/concurrency.test.js`.
  7. Retrieve the product and both carts to inspect the final stock and cart statuses.
- **Expected result:** Only one checkout should succeed with HTTP 201. The other should fail with HTTP 409 because only 3 units are available. The final stock should be 1, and the unsuccessful cart should remain unchanged.
- **Actual result:** Both checkout requests return HTTP 201. The final stock becomes **-1**, and both carts are marked as `checked_out`.
- **Notes:** The issue was reproduced by the automated concurrency test using two carts requesting 2 units each while only 3 units were available. This confirms that simultaneous checkout operations are not safely protecting the stock update. It can lead to overselling and inconsistent inventory data.

---

## BUG-08: Free Shipping Is Granted Below the Discounted Subtotal Threshold

- **Severity / Priority:** Major / 5 — The API incorrectly grants free shipping when the discounted subtotal is below the required threshold, potentially causing lost shipping revenue.
- **Specification reference:** `SPEC.md` — Section 4 (Cart totals and shipping calculation). Free shipping applies when the subtotal after discount is at least 5,000 cents, unless the `FREESHIP` promotion is applied or the cart is empty.
- **Steps to reproduce:**
  1. Reset the API:
     ```powershell
     curl.exe -X POST http://localhost:3002/reset
     ```
  2. Create a cart and copy its returned ID.
  3. Add 4 units of product `2` (Ceramic Mug, 1,250 cents each):
     ```powershell
     curl.exe -X POST http://localhost:3002/carts/CART_ID/items -H "Content-Type: application/json" -d '{"productId":2,"quantity":4}'
     ```
  4. Apply the `WELCOME10` promotion:
     ```powershell
     curl.exe -X POST http://localhost:3002/carts/CART_ID/promo -H "Content-Type: application/json" -d '{"code":"WELCOME10"}'
     ```
  5. Retrieve the cart:
     ```powershell
     curl.exe http://localhost:3002/carts/CART_ID
     ```
- **Expected result:** The subtotal is 5,000 cents and the 10% discount is 500 cents. The discounted subtotal is therefore 4,500 cents, which is below the 5,000-cent free-shipping threshold. Shipping should be 490 cents.
- **Actual result:** The API returns `shippingCents: 0` instead of 490 cents, even though the discounted subtotal is only 4,500 cents.
- **Notes:** Reproduced in `tests/totals-property.test.js` with fixed seed `12345`, in scenarios 20, 67 and 71. The observed behavior is consistent with the free-shipping threshold being evaluated against the subtotal before discount rather than the discounted subtotal. This is a hypothesis about the implementation; the confirmed defect is the incorrect shipping amount returned by the API.