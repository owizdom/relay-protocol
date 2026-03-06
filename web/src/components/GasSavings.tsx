"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  data: any;
  loading: boolean;
}

function useCountUp(target: number, duration = 1500): number {
  const [val, setVal] = useState(0);
  const prev = useRef(0);

  useEffect(() => {
    if (target === 0) return;
    const start = prev.current;
    const diff = target - start;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      const current = Math.round(start + diff * eased);
      setVal(current);
      if (progress < 1) requestAnimationFrame(step);
      else prev.current = target;
    };

    requestAnimationFrame(step);
  }, [target, duration]);

  return val;
}

export default function GasSavings({ data, loading }: Props) {
  const fillCount = Number(data?.fillCount ?? 0);
  const gasSavedUSD = Number(data?.gasSavedUSD ?? 0);
  const perTxSavedUSD = Number(data?.perTxSavedUSD ?? 0);
  const gasSavedEth = data?.gasSavedEth ?? 0;

  const animatedUSD = useCountUp(gasSavedUSD);
  const animatedFills = useCountUp(fillCount);

  return (
    <div className="bg-gradient-to-r from-relay-accent/10 via-relay-card to-relay-card border border-relay-accent/30 rounded-xl p-5">
      <div className="flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-relay-accent/20 border border-relay-accent/40 flex items-center justify-center text-lg">
            ⛽
          </div>
          <div>
            <p className="text-xs text-relay-muted uppercase tracking-wider">Total Gas Saved</p>
            <p className="text-2xl font-bold text-relay-text font-mono">
              {loading ? "—" : `$${animatedUSD.toLocaleString()}`}
            </p>
          </div>
        </div>

        <div className="h-8 w-px bg-relay-border hidden sm:block" />

        <div>
          <p className="text-xs text-relay-muted uppercase tracking-wider">Fills Completed</p>
          <p className="text-xl font-bold text-relay-green font-mono">
            {loading ? "—" : animatedFills.toLocaleString()}
          </p>
        </div>

        <div className="h-8 w-px bg-relay-border hidden sm:block" />

        <div>
          <p className="text-xs text-relay-muted uppercase tracking-wider">Avg Saved / Tx</p>
          <p className="text-xl font-bold text-relay-text font-mono">
            {loading ? "—" : `$${perTxSavedUSD.toLocaleString()}`}
          </p>
        </div>

        <div className="h-8 w-px bg-relay-border hidden sm:block" />

        <div>
          <p className="text-xs text-relay-muted uppercase tracking-wider">Gas Saved (ETH)</p>
          <p className="text-xl font-bold text-relay-text font-mono">
            {loading ? "—" : `${Number(gasSavedEth).toFixed(4)} ETH`}
          </p>
        </div>

        <div className="ml-auto text-right hidden lg:block">
          <p className="text-xs text-relay-muted">Estimated vs native bridge</p>
          <p className="text-xs text-relay-muted">150k gas × 15 gwei avg</p>
        </div>
      </div>
    </div>
  );
}
