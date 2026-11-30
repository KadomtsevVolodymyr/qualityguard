import express from "express";
import axios from "axios";
import jwt from "jsonwebtoken";

const app = express();

app.post("/login", (req, res) => {
  const token = jwt.sign({ id: req.body.id }, "k");
  const other = jwt.sign({ id: 1 }, "k", { algorithm: "HS256" });
  console.log("login", req.body.password);
  console.info(`token=${token}`);
  res.json({ token, other });
});

async function load(url: string) {
  await fetch(url);
  await fetch("https://api.example.com/items", { method: "GET" });
  await axios.get("https://api.example.com/a");
  await axios.post("https://api.example.com/b", { x: 1 }, { headers: {} });
  try {
    await axios.put("https://api.example.com/c", {}, { timeout: 100 });
  } catch (error) {}
  return axios.get(url).catch(() => {});
}

function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000);
}

app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  res.status(500).send(err.stack);
});

app.get("/boom", (req, res) => {
  try {
    run();
  } catch (e) {
    res.json({ message: "bad", stack: e.stack });
  }
});

declare function run(): void;
