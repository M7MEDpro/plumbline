import { createBlock } from "@ethereumjs/block";
import { createCustomCommon, Hardfork, Mainnet } from "@ethereumjs/common";
import { SimpleStateManager } from "@ethereumjs/statemanager";
import { createAddressFromString } from "@ethereumjs/util";
import { createVM, type VM } from "@ethereumjs/vm";
import {
  bytesToHex, encodeDeployData, encodeFunctionData, getAddress, hexToBytes, keccak256, numberToHex, pad, parseEther, toHex,
  type Address, type Hex,
} from "viem";
import { plumTokenAbi, plumTokenBytecode, stakingPoolAbi, stakingPoolBytecode } from "./contracts";
import { CROWD, DAY, HOUR, OWNER, SEED, VISITOR } from "./seed";

export const PREVIEW_CHAIN_ID = 73_310;
const GAS = 10_000_000n;
const ZERO_HASH = pad("0x0", { size: 32 });
const BLOOM = pad("0x0", { size: 256 });

export type SavedTx = { t: number; from: Address; to: Address; data: Hex };
export type Saved = { genesis: number; offset: number; txs: SavedTx[] };
export type Store = { load(): Saved | null; save(saved: Saved): void };

type Log = { address: Address; topics: Hex[]; data: Hex; blockNumber: bigint; transactionHash: Hex; logIndex: number };
type Mined = {
  hash: Hex; from: Address; to: Address | null; data: Hex; blockNumber: bigint; timestamp: number;
  gasUsed: bigint; ok: boolean; logs: Log[]; created: Address | null;
};

export class RpcError extends Error {
  constructor(public code: number, message: string, public data?: Hex) {
    super(message);
  }
}

/**
 * A one-page Ethereum chain: one transaction per block, run by a real EVM on the compiled contracts.
 * What the visitor did is saved as a list of transactions and replayed on the next visit.
 */
export class SimChain {
  token!: Address;
  pool!: Address;
  private vm!: VM;
  private mined: Mined[] = [];
  private byHash = new Map<Hex, Mined>();
  private lastTime = 0;
  private saved!: Saved;
  private queue: Promise<unknown> = Promise.resolve();

  private constructor(private store: Store, private clock: () => number) {}

  static async open(store: Store, clock = () => Math.floor(Date.now() / 1000)) {
    const chain = new SimChain(store, clock);
    let saved: Saved | null = null;
    try {
      saved = store.load();
    } catch {
      // Storage is blocked or holds something else. Start fresh.
    }
    try {
      await chain.boot(saved ?? { genesis: clock() - SEED.age, offset: 0, txs: [] });
    } catch (error) {
      if (!saved) throw error;
      await chain.boot({ genesis: clock() - SEED.age, offset: 0, txs: [] });
    }
    return chain;
  }

  /** Seconds since 1970 on this chain, with any skipped time added. */
  now() {
    return Math.max(this.clock() + this.saved.offset, this.lastTime);
  }

  /** Moves the chain's clock forward. */
  skip(seconds: number) {
    this.saved.offset += seconds;
    this.persist();
  }

  private persist() {
    try {
      this.store.save(this.saved);
    } catch {
      // Without storage the preview still works, it just forgets on reload.
    }
  }

  private async boot(saved: Saved) {
    const common = createCustomCommon({ name: "plumbline-preview", chainId: PREVIEW_CHAIN_ID }, Mainnet, {
      hardfork: Hardfork.Cancun,
    });
    this.vm = await createVM({ common, stateManager: new SimpleStateManager({ common }) });
    this.mined = [];
    this.byHash.clear();
    this.lastTime = 0;
    this.saved = saved;

    const start = saved.genesis;
    const reward = parseEther(String(SEED.reward));
    this.token = (await this.run(start, OWNER, null, encodeDeployData({
      abi: plumTokenAbi, bytecode: plumTokenBytecode, args: [OWNER, parseEther(String(SEED.supply))],
    }))).created!;
    this.pool = (await this.run(start, OWNER, null, encodeDeployData({
      abi: stakingPoolAbi, bytecode: stakingPoolBytecode, args: [this.token, this.token, OWNER],
    }))).created!;

    const send = (to: Address, amount: bigint) =>
      this.run(start, OWNER, this.token, encodeFunctionData({ abi: plumTokenAbi, functionName: "transfer", args: [to, amount] }));
    const approve = (from: Address, amount: bigint) =>
      this.run(start, from, this.token, encodeFunctionData({ abi: plumTokenAbi, functionName: "approve", args: [this.pool, amount] }));

    await send(VISITOR, parseEther(String(SEED.visitorBalance)));
    await approve(OWNER, reward);
    await this.run(start, OWNER, this.pool, encodeFunctionData({
      abi: stakingPoolAbi, functionName: "fund", args: [reward, BigInt(SEED.days * DAY)],
    }));
    for (const { account, amount } of CROWD) {
      await send(account, parseEther(String(amount)));
      await approve(account, parseEther(String(amount)));
    }
    for (const { account, amount, day, hour } of CROWD) {
      await this.run(start + day * DAY + hour * HOUR, account, this.pool, encodeFunctionData({
        abi: stakingPoolAbi, functionName: "stake", args: [parseEther(String(amount))],
      }));
    }
    for (const tx of saved.txs) await this.run(tx.t, tx.from, tx.to, tx.data);
  }

  private block(timestamp: number, number: number) {
    return createBlock(
      { header: { number, timestamp, gasLimit: 30_000_000n, baseFeePerGas: 7n } },
      { common: this.vm.common, skipConsensusFormatValidation: true },
    );
  }

  private exec(timestamp: number, number: number, from: Address, to: Address | null, data: Hex) {
    return this.vm.evm.runCall({
      caller: createAddressFromString(from),
      origin: createAddressFromString(from),
      to: to ? createAddressFromString(to) : undefined,
      data: hexToBytes(data),
      gasLimit: GAS,
      block: this.block(timestamp, number),
    });
  }

  private async run(timestamp: number, from: Address, to: Address | null, data: Hex): Promise<Mined> {
    const index = this.mined.length;
    const result = await this.exec(timestamp, index + 1, from, to, data);
    await this.vm.evm.journal.cleanup();
    const hash = keccak256(toHex(JSON.stringify([index, timestamp, from, to, data])));
    const blockNumber = BigInt(index + 1);
    const ok = !result.execResult.exceptionError;
    const mined: Mined = {
      hash, from, to, data, blockNumber, timestamp, ok,
      gasUsed: 21_000n + result.execResult.executionGasUsed,
      created: result.createdAddress ? getAddress(result.createdAddress.toString()) : null,
      logs: (ok ? result.execResult.logs ?? [] : []).map(([address, topics, body], logIndex) => ({
        address: getAddress(bytesToHex(address)), topics: topics.map((topic) => bytesToHex(topic)),
        data: bytesToHex(body), blockNumber, transactionHash: hash, logIndex,
      })),
    };
    this.mined.push(mined);
    this.byHash.set(hash, mined);
    this.lastTime = timestamp;
    return mined;
  }

  /** The EVM keeps one state, so everything that touches it waits its turn. */
  private inTurn<T>(work: () => Promise<T>): Promise<T> {
    const next = this.queue.then(work, work);
    this.queue = next.catch(() => undefined);
    return next;
  }

  /** Runs a call and undoes it. Throws the revert data the way a node does. */
  call(from: Address, to: Address, data: Hex) {
    return this.inTurn(async () => {
      const state = this.vm.stateManager;
      await state.checkpoint();
      try {
        const { execResult } = await this.exec(this.now(), this.mined.length + 1, from, to, data);
        const output = bytesToHex(execResult.returnValue);
        if (execResult.exceptionError) throw new RpcError(3, "execution reverted", output);
        return { output, gas: 21_000n + execResult.executionGasUsed };
      } finally {
        await state.revert();
        await this.vm.evm.journal.cleanup();
      }
    });
  }

  send(from: Address, to: Address, data: Hex) {
    return this.inTurn(async () => {
      const t = this.now();
      const mined = await this.run(t, from, to, data);
      this.saved.txs.push({ t, from, to, data });
      this.persist();
      return mined.hash;
    });
  }

  private blockAt(number: number) {
    const tx = this.mined[number - 1];
    const latest = number >= this.mined.length;
    return {
      number: numberToHex(number), hash: tx?.hash ?? ZERO_HASH, parentHash: this.mined[number - 2]?.hash ?? ZERO_HASH,
      // The newest block carries the current time, because reads are answered as of now.
      timestamp: numberToHex(latest ? this.now() : tx?.timestamp ?? this.saved.genesis),
      transactions: tx ? [tx.hash] : [], gasLimit: numberToHex(30_000_000), gasUsed: numberToHex(tx?.gasUsed ?? 0n),
      baseFeePerGas: "0x7", difficulty: "0x0", totalDifficulty: "0x0", extraData: "0x", logsBloom: BLOOM,
      miner: pad("0x0", { size: 20 }), mixHash: ZERO_HASH, nonce: "0x0000000000000000", receiptsRoot: ZERO_HASH,
      sha3Uncles: ZERO_HASH, size: "0x0", stateRoot: ZERO_HASH, transactionsRoot: ZERO_HASH, uncles: [],
    };
  }

  private logJson(log: Log) {
    return {
      ...log, blockNumber: numberToHex(log.blockNumber), blockHash: log.transactionHash, logIndex: numberToHex(log.logIndex),
      transactionIndex: "0x0", removed: false,
      blockTimestamp: numberToHex(this.mined[Number(log.blockNumber) - 1].timestamp),
    };
  }

  /** The part of the Ethereum JSON-RPC that wagmi and viem use here. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async request({ method, params = [] }: { method: string; params?: any }): Promise<any> {
    switch (method) {
      case "eth_chainId":
        return numberToHex(PREVIEW_CHAIN_ID);
      case "net_version":
        return String(PREVIEW_CHAIN_ID);
      case "eth_blockNumber":
        return numberToHex(this.mined.length);
      case "eth_getBlockByNumber":
        return this.blockAt(/^0x/.test(params[0]) ? Number(params[0]) : this.mined.length);
      case "eth_getBlockByHash":
        return this.blockAt(Number(this.byHash.get(params[0])?.blockNumber ?? 0));
      case "eth_call":
        return (await this.call(params[0].from ?? VISITOR, params[0].to, params[0].data ?? params[0].input ?? "0x")).output;
      case "eth_estimateGas":
        return numberToHex((await this.call(params[0].from ?? VISITOR, params[0].to, params[0].data ?? "0x")).gas * 12n / 10n);
      case "eth_sendTransaction":
        return this.send(params[0].from, params[0].to, params[0].data ?? "0x");
      case "eth_gasPrice":
        return "0x7";
      case "eth_maxPriorityFeePerGas":
        return "0x0";
      case "eth_getBalance":
        return numberToHex(parseEther("1"));
      case "eth_getTransactionCount":
        return numberToHex(this.mined.filter((tx) => tx.from.toLowerCase() === params[0].toLowerCase()).length);
      case "eth_getCode":
        return bytesToHex(await this.inTurn(() => this.vm.stateManager.getCode(createAddressFromString(params[0]))));
      case "eth_getTransactionByHash": {
        const tx = this.byHash.get(params[0]);
        return tx ? {
          hash: tx.hash, from: tx.from, to: tx.to, input: tx.data, value: "0x0", nonce: "0x0", gas: numberToHex(GAS), gasPrice: "0x7",
          blockNumber: numberToHex(tx.blockNumber), blockHash: tx.hash, transactionIndex: "0x0", type: "0x0", v: "0x0", r: "0x0", s: "0x0",
        } : null;
      }
      case "eth_getTransactionReceipt": {
        const tx = this.byHash.get(params[0]);
        return tx ? {
          transactionHash: tx.hash, from: tx.from, to: tx.to, contractAddress: tx.created, status: tx.ok ? "0x1" : "0x0",
          blockNumber: numberToHex(tx.blockNumber), blockHash: tx.hash, transactionIndex: "0x0", type: "0x0",
          gasUsed: numberToHex(tx.gasUsed), cumulativeGasUsed: numberToHex(tx.gasUsed), effectiveGasPrice: "0x7",
          logs: tx.logs.map((log) => this.logJson(log)), logsBloom: BLOOM,
        } : null;
      }
      case "eth_getLogs": {
        const { address, topics = [] } = params[0];
        const first = topics[0] == null ? null : [topics[0]].flat();
        return this.mined.flatMap((tx) => tx.logs)
          .filter((log) => !address || log.address.toLowerCase() === String(address).toLowerCase())
          .filter((log) => !first || first.includes(log.topics[0]))
          .map((log) => this.logJson(log));
      }
      default:
        throw new RpcError(-32601, `${method} is not available in the preview`);
    }
  }
}
