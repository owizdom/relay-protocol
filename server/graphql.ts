import { GraphQLClient, gql } from "graphql-request";

const HASURA_URL = process.env.HASURA_URL ?? "http://localhost:8080/v1/graphql";
const HASURA_SECRET = process.env.HASURA_SECRET ?? "testing";

export const client = new GraphQLClient(HASURA_URL, {
  headers: {
    "x-hasura-admin-secret": HASURA_SECRET,
  },
});

// ─── Volume ───────────────────────────────────────────────────────────────────

export const VOLUME_QUERY = gql`
  query GetVolume($since: numeric!) {
    BridgeDeposit(where: { blockTimestamp: { _gte: $since } }) {
      originChainId
      amount
      isNative
      blockTimestamp
    }
  }
`;

export const HOURLY_VOLUME_QUERY = gql`
  query GetHourlyVolume($since: numeric!) {
    HourlyVolume(
      where: { timestamp: { _gte: $since } }
      order_by: { timestamp: asc }
    ) {
      chainId
      hour
      timestamp
      nativeVolume
      erc20Volume
      depositCount
      fillCount
    }
  }
`;

// ─── Chain stats ──────────────────────────────────────────────────────────────

export const CHAIN_STATS_QUERY = gql`
  query GetChainStats {
    ChainStat(order_by: { totalDeposits: desc }) {
      chainId
      totalDeposits
      totalFills
      nativeVolume
      erc20Volume
      lastUpdated
    }
  }
`;

export const CHAIN_PAIR_QUERY = gql`
  query GetChainPairs($limit: Int!) {
    BridgeDeposit(
      order_by: { blockTimestamp: desc }
      limit: $limit
    ) {
      intentId
      originChainId
      amount
      isNative
      blockTimestamp
    }
  }
`;

export const BRIDGE_FILLS_CHAIN_QUERY = gql`
  query GetFillsByIntentIds($intentIds: [String!]!) {
    BridgeFill(where: { intentId: { _in: $intentIds } }) {
      intentId
      destChainId
      callValue
      blockTimestamp
    }
  }
`;

// ─── Solvers ──────────────────────────────────────────────────────────────────

export const SOLVER_STATS_QUERY = gql`
  query GetSolverStats {
    SolverStat(order_by: { fillCount: desc }, limit: 20) {
      solver
      fillCount
      totalCallValue
      lastActivity
    }
  }
`;

// ─── Live feed ────────────────────────────────────────────────────────────────

export const LIVE_DEPOSITS_QUERY = gql`
  query GetLatestDeposits($limit: Int!) {
    BridgeDeposit(order_by: { blockTimestamp: desc }, limit: $limit) {
      id
      intentId
      depositor
      token
      amount
      isNative
      originChainId
      blockTimestamp
      txHash
    }
  }
`;

export const LIVE_FILLS_QUERY = gql`
  query GetLatestFills($limit: Int!) {
    BridgeFill(order_by: { blockTimestamp: desc }, limit: $limit) {
      id
      intentId
      callTo
      callValue
      solver
      destChainId
      blockTimestamp
      txHash
    }
  }
`;

// ─── Gas ──────────────────────────────────────────────────────────────────────

export const FILL_COUNT_QUERY = gql`
  query GetFillCount {
    BridgeFill_aggregate {
      aggregate {
        count
        sum {
          callValue
        }
      }
    }
  }
`;
