import axios from "axios";

const BASE_URL = process.env.RELAY_API_URL ?? "https://api.relay.link";

const http = axios.create({
  baseURL: BASE_URL,
  timeout: 8000,
  headers: { "Content-Type": "application/json" },
});

export interface RelayChain {
  id: number;
  name: string;
  displayName: string;
  nativeCurrency: { symbol: string; decimals: number };
  explorerUrl?: string;
}

export interface RelayConfig {
  chains: RelayChain[];
}

let cachedConfig: RelayConfig | null = null;
let cacheExpiry = 0;

export async function getRelayConfig(): Promise<RelayConfig> {
  if (cachedConfig && Date.now() < cacheExpiry) {
    return cachedConfig;
  }
  try {
    const { data } = await http.get<RelayConfig>("/config/v2");
    cachedConfig = data;
    cacheExpiry = Date.now() + 5 * 60 * 1000; // 5-min cache
    return data;
  } catch {
    // Return minimal fallback so the API still functions without live relay config
    return {
      chains: [
        { id: 1, name: "ethereum", displayName: "Ethereum", nativeCurrency: { symbol: "ETH", decimals: 18 } },
        { id: 42161, name: "arbitrum", displayName: "Arbitrum", nativeCurrency: { symbol: "ETH", decimals: 18 } },
        { id: 8453, name: "base", displayName: "Base", nativeCurrency: { symbol: "ETH", decimals: 18 } },
        { id: 10, name: "optimism", displayName: "Optimism", nativeCurrency: { symbol: "ETH", decimals: 18 } },
        { id: 137, name: "polygon", displayName: "Polygon", nativeCurrency: { symbol: "POL", decimals: 18 } },
        { id: 5000, name: "mantle", displayName: "Mantle", nativeCurrency: { symbol: "MNT", decimals: 18 } },
        { id: 59144, name: "linea", displayName: "Linea", nativeCurrency: { symbol: "ETH", decimals: 18 } },
        { id: 1088, name: "metis", displayName: "Metis", nativeCurrency: { symbol: "METIS", decimals: 18 } },
        { id: 1101, name: "polygon-zkevm", displayName: "Polygon zkEVM", nativeCurrency: { symbol: "ETH", decimals: 18 } },
      ],
    };
  }
}

export async function getChainName(chainId: number): Promise<string> {
  const config = await getRelayConfig();
  const chain = config.chains.find((c) => c.id === chainId);
  return chain?.displayName ?? `Chain ${chainId}`;
}

export async function getChainMap(): Promise<Map<number, RelayChain>> {
  const config = await getRelayConfig();
  const map = new Map<number, RelayChain>();
  for (const chain of config.chains) {
    map.set(chain.id, chain);
  }
  return map;
}
