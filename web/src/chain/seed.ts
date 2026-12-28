import type { Address } from "viem";

export const DAY = 86_400;
export const HOUR = 3_600;

/** The two wallets a visitor can connect with. No private keys: the preview chain trusts the page. */
export const VISITOR: Address = "0x5a1E00000000000000000000000000000000DA7E";
export const OWNER: Address = "0x0b0E00000000000000000000000000000000F00D";

/** Stakers who were there first, so the visitor joins a pool that is already running. Invented. */
export const CROWD: { account: Address; day: number; hour: number; amount: number }[] = [
  { account: "0x7C41B3e0a95d2F6086Be17C4D0A3592eF81c6b21", day: 0, hour: 3, amount: 12_000 },
  { account: "0xe2905DA47B1C83f60A2d9b58C7e4f1360BD74a98", day: 1, hour: 9, amount: 4_500 },
  { account: "0x19FA6C02E8B3D754A06Ce9281F5d7B40C3E86D12", day: 3, hour: 14, amount: 21_000 },
  { account: "0xB84D7E1350Ca96F2b7083de45a1c60f9e2D5371C", day: 6, hour: 7, amount: 7_250 },
  { account: "0x43c0e9a7D265fB18c0d74e3B9A8F21560dB7C4e5", day: 9, hour: 18, amount: 15_400 },
];

export const SEED = {
  supply: 1_000_000,
  reward: 90_000,
  days: 90,
  /** How long the pool has been running when someone first opens the preview. */
  age: 12 * DAY,
  visitorBalance: 5_000,
};
