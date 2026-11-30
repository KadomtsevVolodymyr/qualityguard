const test = require("node:test");
const { applyDiscount, isEligible } = require("./pricing");

test("discount runs", () => {
  applyDiscount(200, 10);
});
test("eligible runs", () => {
  isEligible(30, true);
});
test.skip("rejects negative prices", () => {});
test("returns a number", () => {
  const value = applyDiscount(100, 10);
  if (typeof value !== "number") throw new Error("not a number");
});
