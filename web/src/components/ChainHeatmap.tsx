"use client";

import { useMemo } from "react";
import clsx from "clsx";

interface Props {
  data: any;
  loading: boolean;
}

function intensity(value: number, max: number): number {
  if (max === 0) return 0;
  return Math.sqrt(value / max); // sqrt for better visual spread
}

export default function ChainHeatmap({ data, loading }: Props) {
  const { chains, matrix } = useMemo(() => {
    if (!data) return { chains: [], matrix: {} };

    const pairs = data.pairs ?? [];
    const allChainIds = new Set<number>();
    const map: Record<string, { txCount: number; volume: string }> = {};

    for (const p of pairs) {
      allChainIds.add(p.originChainId);
      allChainIds.add(p.destChainId);
      map[`${p.originChainId}-${p.destChainId}`] = {
        txCount: p.txCount,
        volume: p.volume,
      };
    }

    // Also add chains with stats even if no pairs yet
    for (const s of data.chainStats ?? []) {
      allChainIds.add(s.chainId);
    }

    const chainList = Array.from(allChainIds).sort((a, b) => a - b).map((id) => {
      const stat = data.chainStats?.find((s: any) => s.chainId === id);
      return { id, name: stat?.chainName ?? `Chain ${id}` };
    });

    return { chains: chainList, matrix: map };
  }, [data]);

  const maxTxCount = useMemo(() => {
    let max = 0;
    for (const [, v] of Object.entries(matrix as Record<string, any>)) {
      if ((v as any).txCount > max) max = (v as any).txCount;
    }
    return max;
  }, [matrix]);

  if (loading) {
    return (
      <div className="bg-relay-card border border-relay-border rounded-xl p-5">
        <h2 className="font-semibold text-relay-text mb-1">Chain Flow Heatmap</h2>
        <div className="h-64 flex items-center justify-center text-relay-muted text-sm">Loading…</div>
      </div>
    );
  }

  return (
    <div className="bg-relay-card border border-relay-border rounded-xl p-5 card-glow">
      <div className="mb-4">
        <h2 className="font-semibold text-relay-text">Chain Flow Heatmap</h2>
        <p className="text-xs text-relay-muted mt-0.5">Origin → Destination volume (tx count intensity)</p>
      </div>

      {chains.length === 0 ? (
        <div className="h-48 flex items-center justify-center text-relay-muted text-sm">
          No cross-chain pairs yet
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr>
                <th className="text-left text-relay-muted font-normal pb-2 pr-3 w-24">
                  Origin ↓ / Dest →
                </th>
                {chains.map((c) => (
                  <th key={c.id} className="text-relay-muted font-normal pb-2 px-1 text-center min-w-[60px]">
                    <span className="block truncate max-w-[60px]" title={c.name}>
                      {c.name.length > 7 ? c.name.slice(0, 6) + "…" : c.name}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {chains.map((origin) => (
                <tr key={origin.id}>
                  <td className="text-relay-muted pr-3 py-1 font-normal text-left">
                    <span className="truncate block max-w-[80px]" title={origin.name}>
                      {origin.name.length > 8 ? origin.name.slice(0, 7) + "…" : origin.name}
                    </span>
                  </td>
                  {chains.map((dest) => {
                    if (origin.id === dest.id) {
                      return (
                        <td key={dest.id} className="py-1 px-1">
                          <div className="w-full h-8 rounded bg-relay-border/50 flex items-center justify-center">
                            <span className="text-relay-border">—</span>
                          </div>
                        </td>
                      );
                    }
                    const cell = (matrix as any)[`${origin.id}-${dest.id}`];
                    const count = cell?.txCount ?? 0;
                    const alpha = intensity(count, maxTxCount);
                    return (
                      <td key={dest.id} className="py-1 px-1">
                        <div
                          title={cell ? `${count} txs, ${Number(BigInt(cell.volume ?? "0")) / 1e18} ETH` : "0 txs"}
                          className={clsx(
                            "w-full h-8 rounded flex items-center justify-center transition-all cursor-default",
                            count === 0 ? "bg-relay-bg" : ""
                          )}
                          style={
                            count > 0
                              ? { background: `rgba(99, 102, 241, ${0.1 + alpha * 0.85})` }
                              : {}
                          }
                        >
                          <span
                            className="text-xs font-mono"
                            style={{ color: count > 0 ? `rgba(226,232,240,${0.4 + alpha * 0.6})` : "#1e2130" }}
                          >
                            {count > 0 ? (count >= 1000 ? `${(count / 1000).toFixed(1)}k` : count) : "·"}
                          </span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-2 mt-4 text-xs text-relay-muted">
        <span>Low</span>
        <div className="flex gap-0.5">
          {[0.1, 0.3, 0.5, 0.7, 0.9].map((a) => (
            <div
              key={a}
              className="w-5 h-3 rounded-sm"
              style={{ background: `rgba(99, 102, 241, ${a})` }}
            />
          ))}
        </div>
        <span>High</span>
      </div>
    </div>
  );
}
