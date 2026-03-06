import { RelayDepository } from "../generated";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function hourKey(chainId: number, timestamp: bigint): string {
  const hour = (timestamp / 3600n) * 3600n;
  return `${chainId}-${hour}`;
}

async function upsertChainStat(
  context: any,
  chainId: number,
  timestamp: bigint,
  isDeposit: boolean,
  isFill: boolean,
  nativeDelta: bigint,
  erc20Delta: bigint
) {
  const existing = await context.ChainStat.get(String(chainId));
  context.ChainStat.set({
    id: String(chainId),
    chainId,
    totalDeposits: (existing?.totalDeposits ?? 0) + (isDeposit ? 1 : 0),
    totalFills: (existing?.totalFills ?? 0) + (isFill ? 1 : 0),
    nativeVolume: (existing?.nativeVolume ?? 0n) + nativeDelta,
    erc20Volume: (existing?.erc20Volume ?? 0n) + erc20Delta,
    lastUpdated: timestamp,
  });
}

async function upsertHourlyVolume(
  context: any,
  chainId: number,
  timestamp: bigint,
  nativeDelta: bigint,
  erc20Delta: bigint,
  depositDelta: number,
  fillDelta: number
) {
  const hour = (timestamp / 3600n) * 3600n;
  const id = hourKey(chainId, timestamp);
  const existing = await context.HourlyVolume.get(id);
  context.HourlyVolume.set({
    id,
    chainId,
    hour,
    nativeVolume: (existing?.nativeVolume ?? 0n) + nativeDelta,
    erc20Volume: (existing?.erc20Volume ?? 0n) + erc20Delta,
    depositCount: (existing?.depositCount ?? 0) + depositDelta,
    fillCount: (existing?.fillCount ?? 0) + fillDelta,
    timestamp: hour,
  });
}

// ─── RelayNativeDeposit ───────────────────────────────────────────────────────

RelayDepository.RelayNativeDeposit.handler(async ({ event, context }) => {
  const { from, amount, id } = event.params;
  const chainId = event.chainId;
  const timestamp = BigInt(event.block.timestamp);
  const txHash = event.transaction.hash;
  const blockNumber = BigInt(event.block.number);

  const entityId = `${txHash}-${event.logIndex}`;

  context.BridgeDeposit.set({
    id: entityId,
    intentId: id,
    depositor: from.toLowerCase(),
    token: undefined,
    amount,
    isNative: true,
    originChainId: chainId,
    blockTimestamp: timestamp,
    blockNumber,
    txHash,
  });

  await upsertHourlyVolume(context, chainId, timestamp, amount, 0n, 1, 0);
  await upsertChainStat(context, chainId, timestamp, true, false, amount, 0n);
});

// ─── RelayErc20Deposit ────────────────────────────────────────────────────────

RelayDepository.RelayErc20Deposit.handler(async ({ event, context }) => {
  const { from, token, amount, id } = event.params;
  const chainId = event.chainId;
  const timestamp = BigInt(event.block.timestamp);
  const txHash = event.transaction.hash;
  const blockNumber = BigInt(event.block.number);

  const entityId = `${txHash}-${event.logIndex}`;

  context.BridgeDeposit.set({
    id: entityId,
    intentId: id,
    depositor: from.toLowerCase(),
    token: token.toLowerCase(),
    amount,
    isNative: false,
    originChainId: chainId,
    blockTimestamp: timestamp,
    blockNumber,
    txHash,
  });

  await upsertHourlyVolume(context, chainId, timestamp, 0n, amount, 1, 0);
  await upsertChainStat(context, chainId, timestamp, true, false, 0n, amount);
});

// ─── RelayCallExecuted ────────────────────────────────────────────────────────

RelayDepository.RelayCallExecuted.handler(async ({ event, context }) => {
  const { id, call } = event.params;
  const chainId = event.chainId;
  const timestamp = BigInt(event.block.timestamp);
  // call is a tuple: [to, data, value, allowFailure]
  const callTo = (call[0] as string).toLowerCase();
  const callValue = call[2] as bigint;
  const txHash = event.transaction.hash;
  const blockNumber = BigInt(event.block.number);
  const solver = (event.transaction.from ?? "0x0000000000000000000000000000000000000000").toLowerCase();

  const entityId = `${txHash}-${event.logIndex}`;

  // Latency is computed in the API layer by joining deposits + fills on intentId
  context.BridgeFill.set({
    id: entityId,
    intentId: id,
    callTo,
    callValue,
    solver,
    destChainId: chainId,
    blockTimestamp: timestamp,
    blockNumber,
    txHash,
    latencyMs: undefined,
  });

  // Update solver stats
  const existingSolver = await context.SolverStat.get(solver);
  context.SolverStat.set({
    id: solver,
    solver,
    fillCount: (existingSolver?.fillCount ?? 0) + 1,
    totalCallValue: (existingSolver?.totalCallValue ?? 0n) + callValue,
    lastActivity: timestamp,
  });

  await upsertHourlyVolume(context, chainId, timestamp, 0n, 0n, 0, 1);
  await upsertChainStat(context, chainId, timestamp, false, true, 0n, 0n);
});
