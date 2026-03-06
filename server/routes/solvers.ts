import { Router } from "express";
import { client, SOLVER_STATS_QUERY, LIVE_FILLS_QUERY } from "../graphql";

const router = Router();

// GET /api/solvers — solver leaderboard ranked by fill count
router.get("/", async (req, res) => {
  try {
    const [statsData, recentFills] = await Promise.all([
      client.request<any>(SOLVER_STATS_QUERY),
      client.request<any>(LIVE_FILLS_QUERY, { limit: 500 }),
    ]);

    const solvers = statsData.SolverStat ?? [];
    const fills = recentFills.BridgeFill ?? [];

    // Compute success rate proxy: fills in last 7d / total fills
    const cutoff = Math.floor(Date.now() / 1000) - 7 * 24 * 60 * 60;
    const recentBySolver: Record<string, number> = {};
    for (const f of fills) {
      if (Number(f.blockTimestamp) >= cutoff) {
        recentBySolver[f.solver] = (recentBySolver[f.solver] ?? 0) + 1;
      }
    }

    const leaderboard = solvers.map((s: any) => ({
      solver: s.solver,
      fillCount: s.fillCount,
      totalCallValue: s.totalCallValue,
      // Avg fills per day over last 7d (proxy for activity rate)
      recentFills7d: recentBySolver[s.solver] ?? 0,
      lastActivity: s.lastActivity,
    }));

    res.json({ solvers: leaderboard });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
