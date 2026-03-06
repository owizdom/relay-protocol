import { Router } from "express";
import { client, CHAIN_PAIR_QUERY, BRIDGE_FILLS_CHAIN_QUERY, CHAIN_STATS_QUERY } from "../graphql";
import { getChainMap } from "../relayApi";

const router = Router();

// GET /api/chains — chain stats + heatmap of origin→dest pairs
router.get("/", async (req, res) => {
  try {
    const [statsData, chainMap] = await Promise.all([
      client.request<any>(CHAIN_STATS_QUERY),
      getChainMap(),
    ]);

    const chainStats = (statsData.ChainStat ?? []).map((s: any) => ({
      chainId: s.chainId,
      chainName: chainMap.get(s.chainId)?.displayName ?? `Chain ${s.chainId}`,
      totalDeposits: s.totalDeposits,
      totalFills: s.totalFills,
      nativeVolume: s.nativeVolume,
      erc20Volume: s.erc20Volume,
      lastUpdated: s.lastUpdated,
    }));

    // Build heatmap: join recent deposits with their fills by intentId
    const depositData = await client.request<any>(CHAIN_PAIR_QUERY, { limit: 2000 });
    const deposits = depositData.BridgeDeposit ?? [];
    const intentIds = deposits.map((d: any) => d.intentId).filter(Boolean);

    let heatmap: Record<string, { originChainId: number; destChainId: number; txCount: number; volume: string }> = {};

    if (intentIds.length > 0) {
      const fillData = await client.request<any>(BRIDGE_FILLS_CHAIN_QUERY, { intentIds: intentIds.slice(0, 500) });
      const fills = fillData.BridgeFill ?? [];
      const fillMap: Record<string, { destChainId: number; callValue: string }[]> = {};
      for (const f of fills) {
        if (!fillMap[f.intentId]) fillMap[f.intentId] = [];
        fillMap[f.intentId].push({ destChainId: f.destChainId, callValue: f.callValue });
      }

      for (const d of deposits) {
        const matched = fillMap[d.intentId];
        if (!matched) continue;
        for (const f of matched) {
          const key = `${d.originChainId}-${f.destChainId}`;
          if (!heatmap[key]) {
            heatmap[key] = { originChainId: d.originChainId, destChainId: f.destChainId, txCount: 0, volume: "0" };
          }
          heatmap[key].txCount += 1;
          heatmap[key].volume = (BigInt(heatmap[key].volume) + BigInt(d.amount ?? "0")).toString();
        }
      }
    }

    const pairs = Object.values(heatmap).map((p) => ({
      ...p,
      originChainName: chainMap.get(p.originChainId)?.displayName ?? `Chain ${p.originChainId}`,
      destChainName: chainMap.get(p.destChainId)?.displayName ?? `Chain ${p.destChainId}`,
    }));

    res.json({ chainStats, pairs });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
