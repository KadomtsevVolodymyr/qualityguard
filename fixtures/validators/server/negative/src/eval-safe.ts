const a = eval("1 + 1");
const f = new Function("return 1");
export function inc(req) {
  return req.body.n + 1;
}
