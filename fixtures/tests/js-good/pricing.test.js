const test = require("node:test");
const assert = require("node:assert/strict");
const { applyDiscount, isEligible } = require("./pricing");

test("applies a percentage discount", () => assert.equal(applyDiscount(200, 10), 180));
test("caps discount at fifty percent", () => assert.equal(applyDiscount(200, 80), 100));
test("fifty percent boundary uses the normal path", () => assert.equal(applyDiscount(200, 50), 100));
test("rejects negative prices", () => assert.throws(() => applyDiscount(-1, 10), /negative/));
test("adult verified users are eligible", () => assert.equal(isEligible(18, true), true));
test("minors are not eligible", () => assert.equal(isEligible(17, true), false));
test("unverified adults are not eligible", () => assert.equal(isEligible(30, false), false));
