// The same site against contracts deployed on a local Hardhat node, through an ordinary browser wallet.
// See the README for the three commands to run first.
import { chromium } from "playwright-core";

const [url = "http://127.0.0.1:4174", rpc = "http://127.0.0.1:8545", account = "1"] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.setDefaultTimeout(20_000);
page.on("pageerror", (error) => console.log("page error", String(error)));
let refuse = false;
let allowed = false;
await page.exposeFunction("nodeRequest", async (method, params) => {
  if (method === "eth_requestAccounts") {
    allowed = true;
    method = "eth_accounts";
  }
  if (method === "eth_accounts" && !allowed) return { result: [] };
  if (method === "eth_sendTransaction" && refuse) return { error: { code: 4001, message: "User rejected the request." } };
  const answer = await (await fetch(rpc, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: params ?? [] }) })).json();
  // Any account but the first, which owns the pool. The faucet works once a day, so use a new one for each run.
  return method === "eth_accounts" ? { result: [answer.result[Number(account)]] } : answer;
});
await page.addInitScript(() => {
  window.ethereum = {
    isMetaMask: false, on() {}, removeListener() {},
    async request({ method, params }) {
      const { result, error } = await window.nodeRequest(method, params);
      if (error) throw Object.assign(new Error(error.message), { code: error.code, data: error.data });
      return result;
    },
  };
});
const toast = (text) => page.locator(".toast").filter({ hasText: text }).waitFor();

await page.goto(url);
await page.locator(".amber").click();
await page.getByText("In this browser").waitFor();
await page.getByRole("button", { name: "Browser Wallet" }).click();
await page.locator(".wallet.connected").waitFor();
await page.getByRole("button", { name: "Get 1,000 PLUM" }).click();
await toast("1,000 test PLUM");
console.log("ok   faucet");
await page.locator("#amount").fill("400");
refuse = true;
await page.locator(".plum").click();
await toast("You cancelled it");
console.log("ok   cancelling in the wallet is explained");
refuse = false;
await page.locator(".plum").click();
await toast("Staked 400.00 PLUM.");
console.log("ok   approve and stake");
await page.waitForTimeout(3000);
await page.locator(".amber").click();
await toast("Claimed.");
console.log("ok   claim");
await page.getByRole("tab", { name: "Unstake" }).click();
await page.getByRole("button", { name: "Max" }).click();
await page.locator(".plum").click();
await toast("Unstaked 400.00 PLUM.");
console.log("ok   unstake");
console.log((await page.locator(".clock").count()) === 0 ? "ok   no preview clock on a real network" : "FAIL preview clock is showing");
await browser.close();
