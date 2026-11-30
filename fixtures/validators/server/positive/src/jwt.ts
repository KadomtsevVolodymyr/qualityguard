import jwt from "jsonwebtoken";
export function a(token, key) {
  return jwt.verify(token, key, { algorithms: ["none"] });
}
export function b(token, key) {
  return jwt.verify(token, key, { algorithms: ["HS256"], ignoreExpiration: true });
}
