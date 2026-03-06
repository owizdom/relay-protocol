"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";

interface FeedItem {
  id: string;
  type: "deposit" | "fill";
  chainId: number;
  chainName?: string;
  address: string;
  amount: string;
  token?: string;
  isNative?: boolean;
  txHash: string;
  timestamp: number;
  intentId: string;
}

const CHAIN_NAMES: Record<number, string> = {
  1: "Ethereum",
  42161: "Arbitrum",
  8453: "Base",
  10: "Optimism",
  137: "Polygon",
  5000: "Mantle",
  59144: "Linea",
  1088: "Metis",
  1101: "Polygon zkEVM",
};

const CHAIN_COLORS: Record<number, string> = {
  1: "text-indigo-400",
  42161: "text-green-400",
  8453: "text-blue-400",
  10: "text-red-400",
  137: "text-purple-400",
  5000: "text-amber-400",
  59144: "text-cyan-400",
  1088: "text-orange-400",
  1101: "text-pink-400",
};

function shortAddr(addr: string): string {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function timeAgo(ts: number): string {
  const diff = Math.floor(Date.now() / 1000) - ts;
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

export default function LiveFeed({ apiUrl }: { apiUrl: string }) {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [connected, setConnected] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const seenIds = useRef(new Set<string>());

  useEffect(() => {
    const es = new EventSource(`${apiUrl}/api/live`);

    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);

    es.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        const newItems: FeedItem[] = [];

        for (const d of msg.deposits ?? []) {
          if (seenIds.current.has(d.id)) continue;
          seenIds.current.add(d.id);
          newItems.push({
            id: d.id,
            type: "deposit",
            chainId: d.originChainId,
            chainName: CHAIN_NAMES[d.originChainId],
            address: d.depositor,
            amount: (Number(BigInt(d.amount ?? "0")) / 1e18).toFixed(4),
            token: d.token,
            isNative: d.isNative,
            txHash: d.txHash,
            timestamp: Number(d.blockTimestamp),
            intentId: d.intentId,
          });
        }

        for (const f of msg.fills ?? []) {
          if (seenIds.current.has(f.id)) continue;
          seenIds.current.add(f.id);
          newItems.push({
            id: f.id,
            type: "fill",
            chainId: f.destChainId,
            chainName: CHAIN_NAMES[f.destChainId],
            address: f.solver,
            amount: (Number(BigInt(f.callValue ?? "0")) / 1e18).toFixed(4),
            txHash: f.txHash,
            timestamp: Number(f.blockTimestamp),
            intentId: f.intentId,
          });
        }

        if (newItems.length > 0) {
          setItems((prev) => [...newItems, ...prev].slice(0, 50));
        }
      } catch {
        // ignore parse errors
      }
    };

    return () => es.close();
  }, [apiUrl]);

  return (
    <div className="bg-relay-card border border-relay-border rounded-xl p-5 card-glow flex flex-col h-full min-h-[400px]">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-semibold text-relay-text">Live Intent Feed</h2>
          <p className="text-xs text-relay-muted mt-0.5">Real-time deposits &amp; fills</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-relay-muted">
          <span className={clsx("w-2 h-2 rounded-full", connected ? "bg-relay-green pulse-dot" : "bg-relay-red")} />
          {connected ? "Connected" : "Connecting…"}
        </div>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto space-y-1.5 pr-1">
        {items.length === 0 ? (
          <div className="h-32 flex items-center justify-center text-relay-muted text-sm">
            Waiting for events…
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className={clsx(
                "rounded-lg p-3 border text-xs transition-all",
                item.type === "deposit"
                  ? "bg-relay-accent/5 border-relay-accent/20"
                  : "bg-relay-green/5 border-relay-green/20"
              )}
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className={clsx(
                      "px-1.5 py-0.5 rounded text-[10px] font-medium uppercase",
                      item.type === "deposit"
                        ? "bg-relay-accent/20 text-relay-accent"
                        : "bg-relay-green/20 text-relay-green"
                    )}
                  >
                    {item.type}
                  </span>
                  <span className={clsx("font-medium", CHAIN_COLORS[item.chainId] ?? "text-relay-muted")}>
                    {item.chainName ?? `Chain ${item.chainId}`}
                  </span>
                </div>
                <span className="text-relay-muted">{timeAgo(item.timestamp)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-relay-muted">
                  {item.type === "deposit" ? "from" : "solver"}{" "}
                  <a
                    href={`https://etherscan.io/address/${item.address}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-relay-text hover:text-relay-accent"
                  >
                    {shortAddr(item.address)}
                  </a>
                </span>
                <span className="font-mono text-relay-text font-medium">
                  {item.amount} {item.isNative || item.type === "fill" ? "ETH" : "ERC20"}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-relay-border font-mono truncate">
                  intent {item.intentId.slice(0, 10)}…
                </span>
                <a
                  href={`https://etherscan.io/tx/${item.txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-relay-muted hover:text-relay-accent ml-auto shrink-0"
                >
                  ↗
                </a>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
