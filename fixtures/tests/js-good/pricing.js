function applyDiscount(price, percent) {
  if (price < 0) throw new Error("negative price");
  if (percent > 50 && price > 0) return price * 0.5;
  return price - price * (percent / 100);
}
function isEligible(age, verified) {
  return age >= 18 && verified === true;
}
module.exports = { applyDiscount, isEligible };
