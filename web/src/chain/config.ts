import "./storage";
import { connectorsForWallets, type Wallet } from "@rainbow-me/rainbowkit";
import { injectedWallet } from "@rainbow-me/rainbowkit/wallets";
import { createConfig, createConnector, createStorage, http, noopStorage } from "wagmi";
import { hardhat, sepolia } from "wagmi/chains";
import { custom, defineChain, type Address, type Chain } from "viem";
import { PREVIEW_POOL, PREVIEW_TOKEN, previewRequest } from "./preview";
import { OWNER, VISITOR } from "./seed";

const poolAddress = process.env.NEXT_PUBLIC_POOL_ADDRESS as Address | undefined;
const tokenAddress = process.env.NEXT_PUBLIC_TOKEN_ADDRESS as Address | undefined;

/** True unless someone deployed the contracts and set both addresses. */
export const isPreview = !poolAddress || !tokenAddress;
export const POOL: Address = poolAddress ?? PREVIEW_POOL;
export const TOKEN: Address = tokenAddress ?? PREVIEW_TOKEN;
/** Where to start reading events. Public nodes refuse very long ranges. */
export const FROM_BLOCK = BigInt(process.env.NEXT_PUBLIC_FROM_BLOCK ?? 0);

const previewNetwork = defineChain({
  id: 73_310,
  name: "Plumbline preview",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: [] } },
  testnet: true,
});

export const chain: Chain = isPreview ? previewNetwork : process.env.NEXT_PUBLIC_CHAIN === "hardhat" ? hardhat : sepolia;

const icon = (skin: string, flesh: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="${skin}"/><path d="M20 0v13" stroke="${flesh}" stroke-width="2"/><path d="M14 13h12l1 8-7 13-7-13z" fill="${flesh}"/></svg>`,
  )}`;

/** A wallet that lives in the page and signs only for the preview chain. It holds no key. */
const previewWallet = (id: string, name: string, account: Address, iconUrl: string) => (): Wallet => ({
  id,
  name,
  iconUrl,
  iconBackground: "#fff",
  installed: true,
  createConnector: (details) =>
    createConnector((config) => {
      const flag = `${id}.connected`;
      const provider = {
        request: (args: { method: string; params?: unknown }) =>
          args.method === "eth_accounts" || args.method === "eth_requestAccounts" ? Promise.resolve([account]) : previewRequest(args),
      };
      return {
        ...details,
        id,
        name,
        type: "preview",
        // wagmi's return type depends on `withCapabilities`, which a plain function can't express.
        async connect({ withCapabilities }: { withCapabilities?: boolean } = {}) {
          await config.storage?.setItem(flag as never, true as never);
          const accounts = withCapabilities ? [{ address: account, capabilities: {} }] : [account];
          return { accounts, chainId: chain.id } as never;
        },
        async disconnect() {
          await config.storage?.removeItem(flag as never);
        },
        getAccounts: async () => [account],
        getChainId: async () => chain.id,
        getProvider: async () => provider,
        isAuthorized: async () => Boolean(await config.storage?.getItem(flag as never)),
        onAccountsChanged() {},
        onChainChanged() {},
        onDisconnect: () => config.emitter.emit("disconnect"),
      };
    }),
});

const connectors = connectorsForWallets(
  isPreview
    ? [{
        groupName: "Preview wallets, no real funds",
        wallets: [
          previewWallet("preview-staker", "Staker", VISITOR, icon("#4a1534", "#f3b63f")),
          previewWallet("preview-owner", "Pool owner", OWNER, icon("#f3b63f", "#4a1534")),
        ],
      }]
    : [{ groupName: "In this browser", wallets: [injectedWallet] }],
  { appName: "Plumbline", projectId: "none" },
);

export const config = createConfig({
  chains: [chain],
  connectors,
  transports: { [chain.id]: isPreview ? custom({ request: previewRequest }) : http(process.env.NEXT_PUBLIC_RPC_URL) },
  pollingInterval: isPreview ? 250 : 4_000,
  multiInjectedProviderDiscovery: !isPreview,
  storage: createStorage({ storage: typeof window === "undefined" ? noopStorage : localStorage, key: "plumbline" }),
  ssr: true,
});
