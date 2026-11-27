const test = require("node:test");
const assert = require("node:assert/strict");
const { validateOrderStatusChange } = require("../lib/order-status");
const { RequestError } = require("../lib/errors");

test("a cancelled order cannot be reactivated", () => {
  assert.throws(
    () => validateOrderStatusChange("Cancelled", "Pending"),
    (error) => error instanceof RequestError && error.status === 409
  );
  assert.doesNotThrow(() => validateOrderStatusChange("Cancelled", "Cancelled"));
});

test("shipped and completed orders cannot be cancelled to restore stock", () => {
  for (const status of ["Shipped", "Completed"]) {
    assert.throws(
      () => validateOrderStatusChange(status, "Cancelled"),
      (error) => error instanceof RequestError && error.status === 409
    );
  }
});

test("normal order status changes remain available", () => {
  assert.doesNotThrow(() => validateOrderStatusChange("Pending", "Confirmed"));
  assert.doesNotThrow(() => validateOrderStatusChange("Preparing", "Shipped"));
});
