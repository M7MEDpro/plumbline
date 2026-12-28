import { numberToHex, type Address, type Hex } from "viem";
import type { Saved, SimChain, Store } from "./simchain";

const KEY = "plumbline.preview.v1";
const store: Store = {
  load: () => JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null,
  save: (saved) => localStorage.setItem(KEY, JSON.stringify(saved)),
};

let opening: Promise<SimChain> | null = null;
/** Time added by "skip ahead", so the page can count rewards between reads. */
let current: SimChain | null = null;

/** Loads the EVM the first time anything is read, not before. */
export function previewChain(): Promise<SimChain> {
  opening ??= import("./simchain").then(({ SimChain }) => SimChain.open(store)).then((chain) => (current = chain));
  return opening;
}

export function forgetPreview() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was saved.
  }
  dropPreview();
}

/** Another tab changed the saved chain, so read it again. */
export function dropPreview() {
  opening = null;
  current = null;
}

export const isPreviewKey = (key: string | null) => key === KEY || key === null;
export const previewNow = () => current?.now() ?? null;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const minedAt = new Map<Hex, number>();

/** Adds the short waits of a wallet and a block, so loading states can be seen. */
export async function previewRequest(args: { method: string; params?: unknown }) {
  const chain = await previewChain();
  if (args.method === "eth_sendTransaction") {
    await wait(650);
    const hash: Hex = await chain.request(args);
    minedAt.set(hash, Date.now() + 850);
    return hash;
  }
  if (args.method === "eth_getTransactionReceipt") {
    const ready = minedAt.get((args.params as [Hex])[0]);
    if (ready && Date.now() < ready) return null;
  }
  if (args.method === "eth_blockNumber") {
    // A block still "being mined" isn't counted yet. viem looks for receipts when this number goes up.
    const waiting = [...minedAt.values()].filter((ready) => Date.now() < ready).length;
    return numberToHex(Number(await chain.request(args)) - waiting);
  }
  return chain.request(args);
}

// Always the same, because the preview chain starts with the same transactions. A test holds them to it.
export const PREVIEW_TOKEN: Address = "0xD8D9e7CFF45cfe3d4d63f7b10290b8Eedacdd742";
export const PREVIEW_POOL: Address = "0x2f86c9FCB6154E7874c11709CC54395df6d28587";
