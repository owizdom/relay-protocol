import "dotenv/config";
import express from "express";
import cors from "cors";
import { client, LIVE_DEPOSITS_QUERY, LIVE_FILLS_QUERY } from "./graphql";
import volumeRouter from "./routes/volume";
import chainsRouter from "./routes/chains";
import solversRouter from "./routes/solvers";
import gasRouter from "./routes/gas";

const app = express();
const PORT = process.env.PORT ?? 3001;

app.use(cors());
app.use(express.json());

// ─── Routes ───────────────────────────────────────────────────────────────────

app.use("/api/volume", volumeRouter);
app.use("/api/chains", chainsRouter);
app.use("/api/solvers", solversRouter);
app.use("/api/gas", gasRouter);

// GET /api/live — SSE stream of latest deposits + fills
app.get("/api/live", async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const send = (data: unknown) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  // Initial snapshot
  try {
    const [deps, fills] = await Promise.all([
      client.request<any>(LIVE_DEPOSITS_QUERY, { limit: 20 }),
      client.request<any>(LIVE_FILLS_QUERY, { limit: 20 }),
    ]);
    send({ type: "snapshot", deposits: deps.BridgeDeposit, fills: fills.BridgeFill });
  } catch {
    send({ type: "error", message: "Failed to fetch initial data" });
  }

  // Poll for new events every 4 seconds
  const interval = setInterval(async () => {
    try {
      const [deps, fills] = await Promise.all([
        client.request<any>(LIVE_DEPOSITS_QUERY, { limit: 5 }),
        client.request<any>(LIVE_FILLS_QUERY, { limit: 5 }),
      ]);
      send({ type: "update", deposits: deps.BridgeDeposit, fills: fills.BridgeFill });
    } catch {
      // swallow polling errors silently
    }
  }, 4000);

  req.on("close", () => {
    clearInterval(interval);
    res.end();
  });
});

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Relay Analytics API running on http://localhost:${PORT}`);
});
