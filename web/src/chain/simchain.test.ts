import { createPublicClient, createWalletClient, custom, defineChain, parseEther, BaseError, ContractFunctionRevertedError } from "viem";
import { beforeEach, describe, expect, it } from "vitest";
import { plumTokenAbi, stakingPoolAbi } from "./contracts";
import { CROWD, DAY, OWNER, SEED, VISITOR } from "./seed";
import { PREVIEW_CHAIN_ID, SimChain, type Saved, type Store } from "./simchain";

const START = 1_800_000_000;
let time: number;
let kept: string | null;
const store: Store = {
  load: () => (kept ? (JSON.parse(kept) as Saved) : null),
  save: (saved) => { kept = JSON.stringify(saved); },
};
const open = (using = store) => SimChain.open(using, () => time);

function connect(sim: SimChain) {
  const chain = defineChain({
    id: PREVIEW_CHAIN_ID, name: "Preview", nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: [] } },
  });
  const transport = custom({ request: (args) => sim.request(args) });
  const read = createPublicClient({ chain, transport, pollingInterval: 5 });
  const as = (account: `0x${string}`) => createWalletClient({ chain, transport, account });
  const pool = { address: sim.pool, abi: stakingPoolAbi } as const;
  const token = { address: sim.token, abi: plumTokenAbi } as const;
  const earned = (who: `0x${string}`) => read.readContract({ ...pool, functionName: "earned", args: [who] });
  const stake = async (amount: bigint) => {
    await as(VISITOR).writeContract({ ...token, functionName: "approve", args: [sim.pool, amount] });
    return as(VISITOR).writeContract({ ...pool, functionName: "stake", args: [amount] });
  };
  return { read, as, pool, token, earned, stake };
}

async function revertName(work: Promise<unknown>) {
  const error = await work.then(() => null, (e: unknown) => e);
  const reverted = error instanceof BaseError ? error.walk((e) => e instanceof ContractFunctionRevertedError) : null;
  return (reverted as ContractFunctionRevertedError | null)?.data?.errorName;
}

beforeEach(() => { time = START; kept = null; });

describe("the preview chain", () => {
  it("opens with a pool that is already running", async () => {
    const sim = await open();
    const { read, pool, token } = connect(sim);
    const staked = CROWD.reduce((sum, { amount }) => sum + amount, 0);
    expect(await read.readContract({ ...pool, functionName: "totalStaked" })).toBe(parseEther(String(staked)));
    expect(await read.readContract({ ...token, functionName: "balanceOf", args: [VISITOR] })).toBe(parseEther(String(SEED.visitorBalance)));
    expect(await read.readContract({ ...pool, functionName: "owner" })).toBe(OWNER);
    expect(await read.readContract({ ...pool, functionName: "periodFinish" })).toBe(BigInt(START + 78 * DAY));
  });

  it("stakes, earns by share, claims and unstakes", async () => {
    const sim = await open();
    const { read, as, pool, token, earned, stake } = connect(sim);
    const receipt = await read.waitForTransactionReceipt({ hash: await stake(parseEther("1000")) });
    expect(receipt.status).toBe("success");
    sim.skip(DAY);
    // 1,000 of 61,150 staked, with 1,000 PLUM released a day.
    const due = await earned(VISITOR);
    expect(Number(due) / 1e18).toBeCloseTo(1000 * 1000 / 61_150, 6);
    await as(VISITOR).writeContract({ ...pool, functionName: "claim" });
    expect(await earned(VISITOR)).toBe(0n);
    await as(VISITOR).writeContract({ ...pool, functionName: "unstake", args: [parseEther("1000")] });
    expect(await read.readContract({ ...token, functionName: "balanceOf", args: [VISITOR] })).toBe(parseEther("5000") + due);
  });

  it("passes the contract's own errors through", async () => {
    const { read, pool, token } = connect(await open());
    const from = { account: VISITOR };
    expect(await revertName(read.simulateContract({ ...pool, ...from, functionName: "stake", args: [0n] }))).toBe("ZeroAmount");
    expect(await revertName(read.simulateContract({ ...pool, ...from, functionName: "claim" }))).toBe("NothingToClaim");
    expect(await revertName(read.simulateContract({ ...pool, ...from, functionName: "unstake", args: [1n] }))).toBe("InsufficientStake");
    expect(await revertName(read.simulateContract({ ...pool, ...from, functionName: "fund", args: [1n, BigInt(DAY)] }))).toBe("OwnableUnauthorizedAccount");
    expect(await read.readContract({ ...token, functionName: "symbol" })).toBe("PLUM");
  });

  it("reading changes nothing", async () => {
    const { read, pool, token, earned } = connect(await open());
    const before = await earned(CROWD[0].account);
    await read.simulateContract({ ...token, account: VISITOR, functionName: "faucet" });
    await read.simulateContract({ ...pool, account: CROWD[0].account, functionName: "claim" });
    expect(await earned(CROWD[0].account)).toBe(before);
    expect(await read.readContract({ ...token, functionName: "balanceOf", args: [VISITOR] })).toBe(parseEther("5000"));
  });

  it("comes back the same after a reload", async () => {
    const first = await open();
    await connect(first).stake(parseEther("250"));
    first.skip(3 * DAY);
    time += 600;
    const before = await connect(first).earned(VISITOR);
    const again = await open();
    expect(again.pool).toBe(first.pool);
    expect(before).toBeGreaterThan(0n);
    expect(await connect(again).earned(VISITOR)).toBe(before);
  });

  it("starts fresh when what was saved is broken", async () => {
    kept = '{"genesis":"x","txs":7}';
    const { read, pool } = connect(await open());
    expect(await read.readContract({ ...pool, functionName: "balanceOf", args: [VISITOR] })).toBe(0n);
  });

  it("works when storage is blocked", async () => {
    const blocked: Store = { load: () => { throw new Error("blocked"); }, save: () => { throw new Error("blocked"); } };
    const sim = await open(blocked);
    await connect(sim).stake(parseEther("10"));
    expect(await connect(sim).read.readContract({ ...connect(sim).pool, functionName: "balanceOf", args: [VISITOR] })).toBe(parseEther("10"));
  });

  it("answers many reads at once without mixing them up", async () => {
    const { earned, stake } = connect(await open());
    const all = await Promise.all([...CROWD.map(({ account }) => earned(account)), stake(parseEther("5")), ...CROWD.map(({ account }) => earned(account))]);
    expect(all.slice(0, CROWD.length)).toEqual(all.slice(-CROWD.length));
  });
});
