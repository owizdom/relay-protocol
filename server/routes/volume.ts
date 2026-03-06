import { Router } from "express";
import { client, VOLUME_QUERY, HOURLY_VOLUME_QUERY } from "../graphql";
import { getChainMap } from "../relayApi";

const router = Router();

const TIMEFRAMES: Record<string, number> = {
  "24h": 24 * 60 * 60,
  "7d": 7 * 24 * 60 * 60,
  "30d": 30 * 24 * 60 * 60,
};

// GET /api/volume?timeframe=24h
router.get("/", async (req, res) => {
  try {
    const tf = (req.query.timeframe as string) ?? "24h";
    const seconds = TIMEFRAMES[tf] ?? TIMEFRAMES["24h"];
    const since = Math.floor(Date.now() / 1000) - seconds;

    const [volumeData, hourlyData, chainMap] = await Promise.all([
      client.request<any>(VOLUME_QUERY, { since: since.toString() }),
      client.request<any>(HOURLY_VOLUME_QUERY, { since: since.toString() }),
      getChainMap(),
    ]);

    // Aggregate per chain
    const byChain: Record<number, { nativeVolume: bigint; erc20Volume: bigint; txCount: number; chainName: string }> = {};
    for (const d of volumeData.BridgeDeposit ?? []) {
      const cid = d.originChainId as number;
      if (!byChain[cid]) {
        byChain[cid] = {
          nativeVolume: 0n,
          erc20Volume: 0n,
          txCount: 0,
          chainName: chainMap.get(cid)?.displayName ?? `Chain ${cid}`,
        };
      }
      const amt = BigInt(d.amount ?? "0");
      if (d.isNative) byChain[cid].nativeVolume += amt;
      else byChain[cid].erc20Volume += amt;
      byChain[cid].txCount += 1;
    }

    const chains = Object.entries(byChain).map(([id, stats]) => ({
      chainId: Number(id),
      chainName: stats.chainName,
      nativeVolume: stats.nativeVolume.toString(),
      erc20Volume: stats.erc20Volume.toString(),
      txCount: stats.txCount,
    }));

    // Hourly time-series for chart
    const hourly = (hourlyData.HourlyVolume ?? []).map((h: any) => ({
      chainId: h.chainId,
      chainName: chainMap.get(h.chainId)?.displayName ?? `Chain ${h.chainId}`,
      hour: Number(h.hour),
      timestamp: Number(h.timestamp),
      nativeVolume: h.nativeVolume,
      erc20Volume: h.erc20Volume,
      depositCount: h.depositCount,
      fillCount: h.fillCount,
    }));

    res.json({ timeframe: tf, chains, hourly });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
