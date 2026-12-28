import { expect, it } from "vitest";
import { PREVIEW_POOL, PREVIEW_TOKEN } from "./preview";
import { SimChain } from "./simchain";

it("the preview contracts are where the site looks for them", async () => {
  const chain = await SimChain.open({ load: () => null, save: () => undefined });
  expect([chain.token, chain.pool]).toEqual([PREVIEW_TOKEN, PREVIEW_POOL]);
});
