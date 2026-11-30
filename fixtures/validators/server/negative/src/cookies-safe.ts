export function login(req, res, token, opts) {
  res.cookie("sid", token, { httpOnly: true, secure: true, sameSite: "strict" });
  res.set("Content-Type", "text/plain");
  ctx.cookies.set("sid", token, opts);
  const header = ["Set-Cookie", "sid=1; Path=/; HttpOnly; Secure; SameSite=Strict"];
  return header;
}
