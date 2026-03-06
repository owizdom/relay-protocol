"use client";

interface Props {
  data: any;
  loading: boolean;
}

function shortAddr(addr: string): string {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export default function SolverTable({ data, loading }: Props) {
  const solvers: any[] = data?.solvers ?? [];

  return (
    <div className="bg-relay-card border border-relay-border rounded-xl p-5 card-glow">
      <div className="mb-4">
        <h2 className="font-semibold text-relay-text">Solver Leaderboard</h2>
        <p className="text-xs text-relay-muted mt-0.5">Ranked by total fills — allocators executing cross-chain intents</p>
      </div>

      {loading ? (
        <div className="h-48 flex items-center justify-center text-relay-muted text-sm">Loading…</div>
      ) : solvers.length === 0 ? (
        <div className="h-48 flex items-center justify-center text-relay-muted text-sm">
          No solver data yet
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-relay-border">
                <th className="text-left text-relay-muted font-normal text-xs py-2 pr-4">#</th>
                <th className="text-left text-relay-muted font-normal text-xs py-2 pr-4">Solver</th>
                <th className="text-right text-relay-muted font-normal text-xs py-2 pr-4">Fills</th>
                <th className="text-right text-relay-muted font-normal text-xs py-2 pr-4">7d Fills</th>
                <th className="text-right text-relay-muted font-normal text-xs py-2">Call Value (ETH)</th>
              </tr>
            </thead>
            <tbody>
              {solvers.map((s, i) => (
                <tr key={s.solver} className="border-b border-relay-border/50 hover:bg-relay-border/20 transition-colors">
                  <td className="py-2.5 pr-4 text-relay-muted text-xs">{i + 1}</td>
                  <td className="py-2.5 pr-4">
                    <div className="flex items-center gap-2">
                      {i === 0 && <span className="text-yellow-400 text-xs">★</span>}
                      <a
                        href={`https://etherscan.io/address/${s.solver}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-xs text-relay-accent hover:text-relay-accentHover transition-colors"
                      >
                        {shortAddr(s.solver)}
                      </a>
                    </div>
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono text-xs text-relay-text">
                    {Number(s.fillCount).toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono text-xs">
                    <span className={s.recentFills7d > 0 ? "text-relay-green" : "text-relay-muted"}>
                      {s.recentFills7d.toLocaleString()}
                    </span>
                  </td>
                  <td className="py-2.5 text-right font-mono text-xs text-relay-text">
                    {(Number(BigInt(s.totalCallValue ?? "0")) / 1e18).toFixed(4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
