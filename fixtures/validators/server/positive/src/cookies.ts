export function login(req, res, token) {
  res.cookie("session", token);
  res.cookie("session", token, { httpOnly: true });
  res.cookie("sid", token, { httpOnly: true, secure: true, sameSite: "strict" });
  res.set("Content-Type", "text/plain");
  const header = ["Set-Cookie", "session=abc; Path=/"];
  return header;
}
