"use client";

import { useState, useEffect, useCallback } from "react";
import VolumeChart from "@/components/VolumeChart";
import ChainHeatmap from "@/components/ChainHeatmap";
import SolverTable from "@/components/SolverTable";
import GasSavings from "@/components/GasSavings";
import LiveFeed from "@/components/LiveFeed";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

async function fetchJson(path: string, params?: Record<string, string>) {
  const url = new URL(`${API}${path}`);
  if (params) Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return res.json();
}

export default function DashboardPage() {
  const [timeframe, setTimeframe] = useState<"24h" | "7d" | "30d">("24h");
  const [volumeData, setVolumeData] = useState<any>(null);
  const [chainsData, setChainsData] = useState<any>(null);
  const [solversData, setSolversData] = useState<any>(null);
  const [gasData, setGasData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [vol, chains, solvers, gas] = await Promise.all([
        fetchJson("/api/volume", { timeframe }),
        fetchJson("/api/chains"),
        fetchJson("/api/solvers"),
        fetchJson("/api/gas"),
      ]);
      setVolumeData(vol);
      setChainsData(chains);
      setSolversData(solvers);
      setGasData(gas);
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [timeframe]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 5000);
    return () => clearInterval(interval);
  }, [refresh]);

  const totalDeposits = chainsData?.chainStats?.reduce((s: number, c: any) => s + c.totalDeposits, 0) ?? 0;
  const totalFills = chainsData?.chainStats?.reduce((s: number, c: any) => s + c.totalFills, 0) ?? 0;

  return (
    <div className="min-h-screen bg-relay-bg">
      {/* Header */}
      <header className="border-b border-relay-border bg-relay-card/60 backdrop-blur sticky top-0 z-10">
        <div className="max-w-screen-2xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-relay-accent/20 border border-relay-accent/40 flex items-center justify-center">
              <span className="text-relay-accent text-xs font-bold">R</span>
            </div>
            <div>
              <h1 className="font-semibold text-relay-text tracking-tight">Relay Protocol</h1>
              <p className="text-xs text-relay-muted">Cross-Chain Intent Analytics</p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2 text-relay-muted">
              <span className="w-2 h-2 rounded-full bg-relay-green pulse-dot" />
              <span>Live</span>
            </div>
            {lastUpdated && (
              <span className="text-relay-muted hidden sm:block">
                Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
            <a
              href="https://relay.link"
              target="_blank"
              rel="noopener noreferrer"
              className="text-relay-accent hover:text-relay-accentHover transition-colors"
            >
              relay.link ↗
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-screen-2xl mx-auto px-6 py-8 space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Total Deposits"
            value={loading ? "—" : totalDeposits.toLocaleString()}
            sub="all-time indexed"
          />
          <KpiCard
            label="Total Fills"
            value={loading ? "—" : totalFills.toLocaleString()}
            sub="executed on-chain"
          />
          <KpiCard
            label="Active Solvers"
            value={loading ? "—" : (solversData?.solvers?.length ?? 0).toString()}
            sub="unique relayers"
          />
          <KpiCard
            label="Chains Indexed"
            value={loading ? "—" : (chainsData?.chainStats?.length ?? 0).toString()}
            sub="EVM networks"
          />
        </div>

        {/* Gas Savings Banner */}
        <GasSavings data={gasData} loading={loading} />

        {/* Volume Chart + Live Feed */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2">
            <VolumeChart
              data={volumeData}
              loading={loading}
              timeframe={timeframe}
              onTimeframeChange={setTimeframe}
            />
          </div>
          <div>
            <LiveFeed apiUrl={API} />
          </div>
        </div>

        {/* Chain Heatmap + Solver Table */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <ChainHeatmap data={chainsData} loading={loading} />
          <SolverTable data={solversData} loading={loading} />
        </div>
      </main>

      <footer className="border-t border-relay-border mt-16 py-6 px-6 text-center text-relay-muted text-xs">
        Indexed via{" "}
        <a href="https://envio.dev" target="_blank" rel="noopener noreferrer" className="text-relay-accent hover:underline">
          Envio HyperIndex
        </a>{" "}
        · RelayDepository{" "}
        <span className="font-mono">0x4cD0...BC31</span>
        {" "}· 9 chains
      </footer>
    </div>
  );
}

function KpiCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="bg-relay-card border border-relay-border rounded-xl p-5 card-glow transition-shadow">
      <p className="text-relay-muted text-xs uppercase tracking-wider mb-1">{label}</p>
      <p className="text-3xl font-bold text-relay-text">{value}</p>
      <p className="text-relay-muted text-xs mt-1">{sub}</p>
    </div>
  );
}
