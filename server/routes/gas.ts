import { Router } from "express";
import { client, FILL_COUNT_QUERY } from "../graphql";

const router = Router();

// Relay's gas sponsorship saves users ~150k gas per cross-chain tx
// compared to native bridge. We estimate at current avg gas price.
const AVG_GAS_SAVED_PER_TX = 150_000n; // gas units
const ETH_PRICE_USD = 3200n; // rough estimate, would use oracle in production
const GWEI = 1_000_000_000n;
const WEI_PER_ETH = 1_000_000_000_000_000_000n;

// GET /api/gas — estimated total gas saved across all fills
router.get("/", async (req, res) => {
  try {
    const data = await client.request<any>(FILL_COUNT_QUERY);
    const agg = data.BridgeFill_aggregate?.aggregate;
    const fillCount = BigInt(agg?.count ?? 0);
    const totalCallValue = BigInt(agg?.sum?.callValue ?? 0);

    // Assume avg gas price 10 gwei on L2s, 20 gwei on L1
    const avgGasPrice = 15n * GWEI; // 15 gwei weighted average
    const gasSavedWei = fillCount * AVG_GAS_SAVED_PER_TX * avgGasPrice;
    const gasSavedEth = gasSavedWei / WEI_PER_ETH;
    const gasSavedUSD = gasSavedEth * ETH_PRICE_USD;

    // Per-tx savings
    const perTxWei = fillCount > 0n ? gasSavedWei / fillCount : 0n;
    const perTxUSD = fillCount > 0n ? gasSavedUSD / fillCount : 0n;

    res.json({
      fillCount: fillCount.toString(),
      gasSavedWei: gasSavedWei.toString(),
      gasSavedEth: Number(gasSavedWei) / 1e18,
      gasSavedUSD: gasSavedUSD.toString(),
      perTxSavedWei: perTxWei.toString(),
      perTxSavedUSD: perTxUSD.toString(),
      totalCallValueWei: totalCallValue.toString(),
      assumptions: {
        avgGasPriceGwei: 15,
        avgGasSavedPerTx: 150000,
        ethPriceUSD: Number(ETH_PRICE_USD),
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
