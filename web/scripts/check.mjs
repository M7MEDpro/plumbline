// Walks the built site in a real browser. Start scripts/serve.mjs first.
import { chromium } from "playwright-core";

const url = process.argv[2] ?? "http://127.0.0.1:4173";
const browser = await chromium.launch({ channel: "chrome" });
const results = [];
const check = (name, ok, detail = "") => results.push(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : `  ${detail}`}`);

async function visit(name, options, walk) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  const page = await context.newPage();
  const problems = [];
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  page.on("pageerror", (error) => problems.push(String(error)));
  page.setDefaultTimeout(15_000);
  try {
    if (options.before) await options.before(page);
    await page.goto(url);
    await walk(page);
  } catch (error) {
    check(name, false, String(error).split("\n").slice(0, 3).join(" "));
    await page.screenshot({ path: `shots/fail-${name.replace(/\W+/g, "-")}.png` });
  }
  check(`${name}: no errors in the console`, problems.length === 0, problems.slice(0, 3).join(" | "));
  await context.close();
}

const connect = async (page, wallet = "Staker", picture = "") => {
  await page.locator(".amber").click();
  if (picture) await page.waitForTimeout(500).then(() => shot(page, picture));
  await page.getByRole("button", { name: wallet, exact: true }).click();
  await page.locator(".wallet.connected").waitFor();
  await page.getByRole("dialog").waitFor({ state: "detached" });
};
const toast = (page, text) => page.locator(".toast").filter({ hasText: text }).waitFor();
const live = async (page) => Number((await page.locator(".live").innerText()).replace(/[\s,]/g, ""));
const shot = (page, name, fullPage = false) => page.screenshot({ path: `shots/${name}.png`, fullPage });

await Promise.all([
  visit("staker", {}, async (page) => {
    await page.getByText("Staked by everyone").waitFor();
    await page.locator(".scale").waitFor();
    await page.waitForTimeout(2500);
    await shot(page, "1-start");
    check("says it is a preview", (await page.locator(".strip").innerText()).includes("Preview"));
    await connect(page, "Staker", "1b-wallets");
    await page.waitForTimeout(400);
    await shot(page, "2-connected");
    await page.locator("#amount").fill("1000");
    await page.waitForTimeout(200);
    await shot(page, "3-typed");
    await page.locator(".plum").click();
    await page.locator(".plum[aria-busy=true]").waitFor();
    await shot(page, "4-loading");
    await toast(page, "Staked 1,000.00 PLUM.");
    const first = await live(page);
    await page.waitForTimeout(1200);
    check("rewards count up", (await live(page)) > first);
    await page.getByRole("button", { name: "Skip a week" }).click();
    await page.waitForTimeout(3000);
    const week = await live(page);
    check("a week earns 7,000 × 1,000 / 61,150", Math.abs(week - (7000 * 1000) / 61150) < 0.05, String(week));
    check("times move with the clock", (await page.locator(".events li").first().innerText()).includes("7 days ago"));
    await shot(page, "5-week");
    // Bring each section into view once, so its drawing has played.
    for (const id of ["outlook", "pool", "promises"]) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      await page.waitForTimeout(700);
    }
    const before = await page.locator("#tilt").inputValue();
    await page.locator("#outlook").scrollIntoViewIfNeeded();
    const grip = await page.locator(".knob").boundingBox();
    await page.mouse.move(grip.x + 30, grip.y + 30);
    await page.mouse.down();
    await page.mouse.move(grip.x + 30, grip.y - 90, { steps: 6 });
    await page.mouse.up();
    const drawn = await page.locator(".plot svg").evaluate((svg) => getComputedStyle(svg).clipPath);
    check("the line is drawn", !drawn.includes("100%"), drawn);
    check("dragging the line changes the amount", Number(await page.locator("#tilt").inputValue()) > Number(before), before);
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(800);
    await shot(page, "6-full", true);
    await page.reload();
    await page.locator(".live").waitFor();
    check("still there after a reload", (await live(page)) >= week);
    await page.locator(".amber").click();
    await toast(page, "Claimed.");
    await page.waitForTimeout(1500);
    check("rewards start again from zero", (await live(page)) < 0.01, String(await live(page)));
    await page.getByRole("tab", { name: "Unstake" }).click();
    await page.locator("#amount").fill("1000.01");
    check("more than staked is refused", (await page.locator("#hint").innerText()).includes("You have 1,000 PLUM staked"));
    await page.getByRole("button", { name: "Max" }).click();
    await page.locator(".plum").click();
    await toast(page, "Unstaked 1,000.00 PLUM.");
    await page.locator(".facts").getByText("0", { exact: true }).first().waitFor();
    check("claim still works after leaving", await page.locator(".amber").isEnabled());
    await page.locator(".amber").click();
    await page.getByText("isn’t earning yet").waitFor();
    check("nothing left to claim, so no claim button", (await page.locator(".amber").count()) === 0);
    await page.getByRole("tab", { name: "Stake", exact: true }).click();
    for (const [typed, says] of [["0", "above zero"], ["abc", "in numbers"], ["999999", "Your wallet holds"]]) {
      await page.locator("#amount").fill(typed);
      check(`"${typed}" is refused`, (await page.locator("#hint").innerText()).includes(says));
    }
    await page.locator("#amount").fill("");
    await page.getByRole("button", { name: "Get 1,000 PLUM" }).click();
    await toast(page, "1,000 test PLUM");
    await page.getByText("The faucet opens for you again").waitFor();
    await page.getByRole("button", { name: "Start over" }).click();
    await page.getByRole("heading", { name: "Your 5,000 PLUM isn’t earning yet" }).waitFor();
    check("start over resets everything", true);
  }),
  visit("owner", {}, async (page) => {
    await connect(page, "Pool owner");
    await page.getByRole("heading", { name: "You own this pool" }).waitFor();
    await page.getByRole("tab", { name: "Fund" }).click();
    await page.locator("#amount").fill("100");
    await page.locator("#days").fill("700");
    await page.waitForTimeout(200);
    check("warns before a slower rate", (await page.locator("#hint").innerText()).includes("less than the"));
    await page.locator(".plum").click();
    await toast(page, "slow down rewards");
    check("the contract refuses a slower rate", true);
    await page.locator("#amount").fill("30000");
    await page.locator("#days").fill("90");
    await page.waitForTimeout(200);
    await shot(page, "7-owner");
    await page.locator(".plum").click();
    await toast(page, "Funded.");
    check("funding shows in the activity", (await page.locator(".events li").first().innerText()).includes("Owner funded 30,000 PLUM"));
    await page.getByRole("button", { name: "Skip a week" }).click();
    for (let i = 0; i < 13; i++) await page.getByRole("button", { name: "Skip a week" }).click();
    await page.getByText("Rewards ended").waitFor();
    await page.waitForTimeout(1500);
    await shot(page, "8-ended");
  }),
  visit("phone", { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true }, async (page) => {
    await page.locator(".holders").waitFor();
    await page.waitForTimeout(2000);
    await shot(page, "9-phone");
    await connect(page);
    await page.locator("#amount").fill("2500");
    await page.locator(".plum").click();
    await toast(page, "Staked");
    await page.getByRole("button", { name: "Skip a day" }).click();
    for (const id of ["outlook", "pool", "promises"]) {
      await page.locator(`#${id} h2`).first().scrollIntoViewIfNeeded();
      await page.mouse.wheel(0, 500);
      await page.waitForTimeout(700);
    }
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(600);
    await shot(page, "10-phone-staked", true);
  }),
  visit("small phone", { viewport: { width: 320, height: 640 }, reducedMotion: "reduce" }, async (page) => {
    await page.locator(".holders").waitFor();
    await connect(page);
    await page.locator("#amount").fill("5000");
    await page.locator(".plum").click();
    await toast(page, "Staked");
    await page.waitForTimeout(600);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    check("nothing sticks out at 320 px", wide <= 320, String(wide));
    const cut = await page.evaluate(() => {
      const box = document.querySelector(".live").getBoundingClientRect();
      const plumb = document.querySelector(".hang svg").getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(document.querySelector(".live"));
      return range.getBoundingClientRect().right > Math.min(320, plumb.left) && box.bottom > plumb.top && box.top < plumb.bottom;
    });
    check("the figure doesn't run into the plumb line", !cut);
    await shot(page, "11-small");
  }),
  visit("keyboard", {}, async (page) => {
    await page.getByText("Staked by everyone").waitFor();
    await connect(page);
    await page.locator("#tab-stake").focus();
    await page.keyboard.press("ArrowRight");
    check("arrows move between tabs", (await page.evaluate(() => document.activeElement.id)) === "tab-unstake");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Tab");
    await page.keyboard.type("50");
    await page.keyboard.press("Enter");
    await toast(page, "Staked 50.00 PLUM.");
    check("staking works from the keyboard", true);
    await page.waitForTimeout(6000);
    check("the message leaves by itself", (await page.locator(".toast").count()) === 0);
  }),
  visit("storage blocked", {
    before: (page) => page.addInitScript(() => Object.defineProperty(window, "localStorage", { configurable: true, get() { throw new DOMException("blocked", "SecurityError"); } })),
  }, async (page) => {
    await connect(page);
    await page.locator("#amount").fill("10");
    await page.locator(".plum").click();
    await toast(page, "Staked 10.00 PLUM.");
    check("works without storage", true);
  }),
]);

await browser.close();
console.log(results.join("\n"));
process.exitCode = results.some((line) => line.startsWith("FAIL")) ? 1 : 0;
