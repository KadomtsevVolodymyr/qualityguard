import jwt from "jsonwebtoken";
export function a(token, key) {
  return jwt.verify(token, key, { algorithms: ["HS256"] });
}
export function b(token) {
  return jwt.decode(token);
}
