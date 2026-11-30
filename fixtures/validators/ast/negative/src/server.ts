import axios from "axios";
import jwt from "jsonwebtoken";
import { sign } from "other-lib";

export async function load(url: string, opts: RequestInit) {
  await fetch(url, { signal: AbortSignal.timeout(5000) });
  await fetch(url, opts);
  await fetch(new Request(url, { signal: AbortSignal.timeout(100) }));
  await fetch(url, { ...opts });
  await axios.get(url, { timeout: 3000 });
  await axios.post(url, {}, { signal: AbortSignal.timeout(100) });
  await axios.get(url, opts);
  const client = axios.create({ timeout: 1000 });
  await client.get(url);
}

export function sign1(id: string, payload: Record<string, unknown>) {
  jwt.sign({ id }, "k", { expiresIn: "15m" });
  jwt.sign({ id, exp: 123 }, "k");
  jwt.sign(payload, "k");
  jwt.sign({ id }, "k", undefined);
  return sign({ id }, "k");
}

export async function handlers() {
  try {
    await load("x", {});
  } catch (error) {
    console.error(error);
  }
  try {
    await load("x", {});
  } catch {
    // intentionally ignored: best effort
  }
  const conn = { close: async () => {} };
  try {
    await conn.close();
  } catch (e) {}
  await conn.close().catch(() => {});
  await load("x", {}).catch((e) => console.error(e));
}

export function otp() {
  const crypto = require("node:crypto");
  return crypto.randomInt(100000, 999999);
}

export function shuffle(items: number[]) {
  return items.sort(() => Math.random() - 0.5);
}

export function logging(password: string, token: string) {
  console.log("password length", password.length);
  console.log("has token", !!token);
  console.log("token missing");
  console.log({ user: "x", note: "password reset" });
  console.log(mask(token));
}
declare function mask(v: string): string;

export function errors(res: any, err: Error) {
  if (process.env.NODE_ENV !== "production") {
    res.status(500).send(err.stack);
    return;
  }
  res.status(500).json({ error: "Internal error" });
}
