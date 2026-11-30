import crypto from "node:crypto";
export function digest(body: string) {
  return crypto.createHash("sha256").update(body).digest("hex");
}
export function fileTag(bytes: Buffer) {
  return crypto.createHash("md5").update(bytes).digest("hex");
}
