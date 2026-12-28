# Plumbline

A complete staking app: a Solidity contract, its tests, and a site to use it. Stake a token, watch rewards grow evenly by the second, claim them, leave when you like. Solidity, Hardhat, Next.js, wagmi and RainbowKit.

**This is a demo.** PLUM is a test token with no value, the pool and its stakers are invented, and the contract has not been audited. Don't use it with real money.

[![Plumbline in motion](media/preview.webp)](media/plumbline-promo.mp4)

The picture moves. Click it for the whole film, with sound.

![Plumbline](media/cover.png)

## Try it without a wallet

**[Open the preview](https://m7medpro.github.io/plumbline/)**, or run it yourself:

```
cd web
npm install
npm run dev
```

No keys, no accounts, no test ETH. The page runs an Ethereum virtual machine and deploys the compiled contracts into it, so every stake and claim is the real bytecode at work, not a copy of it in JavaScript. RainbowKit offers two preview wallets, a staker and the pool owner. "Skip a week" moves the clock, so you can see rewards add up.

## The contract

`contracts/contracts/StakingPool.sol`

- `stake`, `unstake`, `claim`, and `fund` for the owner.
- The owner pays in an amount and picks a number of days. It is released evenly and split by share. Nothing compounds.
- It can't owe more than it was given.
- The owner has no way to take tokens out, and can't slow down a period that is running.
- Time when nobody is staked isn't lost. Those rewards go into the next funding.
- Tokens that take a fee on transfer are credited by what arrived. Rebasing tokens are not supported.

## Tests

```
cd contracts
npm install
npm test
```

29 tests: staking, unstaking, claiming, zero amounts, a second claim in the same second, late joiners, the end of a period, funding again, fee tokens, a token that tries to re-enter, random amounts and times, and two rules checked after random sequences of actions: the pool always holds every stake and every reward owed, and the stakes add up.

```
cd web
npm test
npm run build
node scripts/serve.mjs
node scripts/check.mjs
```

The first covers the in-page chain and the sums. The last needs Chrome and the server running in another terminal. It walks through the built site as a staker, as the owner, on two phone sizes, by keyboard, and with storage blocked.

## On a real network

Tried on a local Hardhat network with a stand-in for a browser wallet. Not deployed to a public one.

```
cd contracts
npx hardhat node
npx hardhat ignition deploy ignition/modules/Plumbline.ts --network localhost
```

Copy `web/.env.example` to `web/.env.local`, fill in the two addresses it prints, and build the site. For Sepolia, store the three values with `npx hardhat keystore set` (`SEPOLIA_RPC_URL`, `SEPOLIA_PRIVATE_KEY`, `ETHERSCAN_API_KEY`), then deploy with `--network sepolia --verify`.

After changing a contract, run `npm run build` in `contracts/` to copy the new version into the site.

## The film

`web/scripts/film.mjs` films the built site one frame at a time, on a clock that only moves when it is told to. It needs Chrome, ffmpeg and `node scripts/serve.mjs 4180` running.
