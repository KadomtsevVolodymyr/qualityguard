import cors from "cors";
app.use(cors({
  origin: "*",
  credentials: true
}));
app.use(cors({ origin: true, credentials: true }));
