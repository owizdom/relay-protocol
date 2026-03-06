"use client";

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { useMemo } from "react";

const CHAIN_COLORS: Record<number, string> = {
  1: "#6366f1",
  42161: "#22c55e",
  8453: "#3b82f6",
  10: "#ef4444",
  137: "#a855f7",
  5000: "#f59e0b",
  59144: "#06b6d4",
  1088: "#f97316",
  1101: "#ec4899",
};

interface Props {
  data: any;
  loading: boolean;
  timeframe: string;
  onTimeframeChange: (tf: "24h" | "7d" | "30d") => void;
}

export default function VolumeChart({ data, loading, timeframe, onTimeframeChange }: Props) {
  const { series, chainNames } = useMemo(() => {
    if (!data?.hourly) return { series: [], chainNames: [] };

    const chainSet = new Set<number>();
    const byHour: Record<number, Record<number, number>> = {};

    for (const h of data.hourly) {
      const ts = Number(h.timestamp);
      if (!byHour[ts]) byHour[ts] = {};
      // Sum native + erc20 volumes (both in wei — display in simplified units)
      const vol = (Number(BigInt(h.nativeVolume ?? "0") + BigInt(h.erc20Volume ?? "0")) / 1e18);
      byHour[ts][h.chainId] = (byHour[ts][h.chainId] ?? 0) + vol;
      chainSet.add(h.chainId);
    }

    const timestamps = Object.keys(byHour).map(Number).sort((a, b) => a - b);
    const chains = Array.from(chainSet);

    const series = timestamps.map((ts) => {
      const row: Record<string, any> = {
        time: new Date(ts * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      for (const cid of chains) {
        row[`chain_${cid}`] = byHour[ts][cid] ?? 0;
      }
      return row;
    });

    const chainNames = chains.map((cid) => {
      const chain = data.chains?.find((c: any) => c.chainId === cid);
      return { id: cid, name: chain?.chainName ?? `Chain ${cid}` };
    });

    return { series, chainNames };
  }, [data]);

  return (
    <div className="bg-relay-card border border-relay-border rounded-xl p-5 card-glow">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="font-semibold text-relay-text">Bridge Volume</h2>
          <p className="text-xs text-relay-muted mt-0.5">ETH-equivalent deposited per hour by chain</p>
        </div>
        <div className="flex gap-1">
          {(["24h", "7d", "30d"] as const).map((tf) => (
            <button
              key={tf}
              onClick={() => onTimeframeChange(tf)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                timeframe === tf
                  ? "bg-relay-accent text-white"
                  : "text-relay-muted hover:text-relay-text hover:bg-relay-border"
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-64 flex items-center justify-center text-relay-muted text-sm">
          Loading…
        </div>
      ) : series.length === 0 ? (
        <div className="h-64 flex items-center justify-center text-relay-muted text-sm">
          No data yet — indexer starting up
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={series} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e2130" />
            <XAxis
              dataKey="time"
              tick={{ fill: "#6b7280", fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: "#1e2130" }}
            />
            <YAxis
              tick={{ fill: "#6b7280", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v.toFixed(2)}
            />
            <Tooltip
              contentStyle={{ background: "#111318", border: "1px solid #1e2130", borderRadius: 8 }}
              labelStyle={{ color: "#e2e8f0", fontSize: 12 }}
              itemStyle={{ fontSize: 12 }}
              formatter={(v: number) => [`${v.toFixed(4)} ETH`, ""]}
            />
            <Legend
              wrapperStyle={{ fontSize: 11, color: "#6b7280" }}
              iconType="circle"
              iconSize={8}
            />
            {chainNames.map(({ id, name }) => (
              <Line
                key={id}
                type="monotone"
                dataKey={`chain_${id}`}
                name={name}
                stroke={CHAIN_COLORS[id] ?? "#888"}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
