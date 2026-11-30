import crypto from "node:crypto";
export function hashPassword(password: string) {
  return crypto.createHash("md5").update(password).digest("hex");
}
export function etag(body: string) {
  return crypto.createHash("sha1").update(body).digest("hex");
}
