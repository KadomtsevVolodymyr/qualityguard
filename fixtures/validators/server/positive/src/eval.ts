export function calc(req) {
  return eval(req.body.expr);
}
export const fn = new Function(req.query.code);
export const ok = eval("1 + 1");
