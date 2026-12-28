// Films the built site one frame at a time, on a clock that only moves when told to,
// so the footage is a true 60 frames a second however long a frame takes.
//   node scripts/serve.mjs 4180 &   node scripts/film.mjs http://127.0.0.1:4180 [set]
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const [url = "http://127.0.0.1:4180", only] = process.argv.slice(2);
const out = "../footage";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--font-render-hinting=none"] });
const FRAME = 1000 / 60;
const START = new Date("2026-12-28T09:05:00");
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

async function set(name, { width, height, dpr, touch }, play) {
  if (only && only !== name) return;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: !!touch, reducedMotion: "no-preference" });
  await context.clock.install({ time: START });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", (error) => console.log(name, "error", error.message));

  let ready = false;
  let film = null;
  let on = !touch;
  let mouse = [width * 0.6, height * 0.62];

  const pointer = (touch) => {
    const node = document.createElement("div");
    node.style.cssText = "position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;will-change:transform";
    node.innerHTML = touch
      ? '<div style="width:46px;height:46px;margin:-23px;border-radius:50%;background:#2b102133;border:1.5px solid #2b102188"></div>'
      : '<svg width="30" height="36" viewBox="0 0 30 36" style="filter:drop-shadow(0 3px 5px #0006)"><path d="M3 2v26l7-6 5 11 5-2.4-5-10.6h9z" fill="#2b1021" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg>';
    document.body.append(node);
    const seen = new Map();
    const over = new WeakSet();
    // CSS animations run on the compositor's own clock. Hold each one by hand.
    window.__step = (ms, x, y, on) => {
      for (const a of document.getAnimations()) {
        if (over.has(a)) continue;
        if (!seen.has(a)) { a.pause(); seen.set(a, 0); }
        const t = seen.get(a) + ms;
        seen.set(a, t);
        if (t >= a.effect.getComputedTiming().endTime) { a.finish(); seen.delete(a); over.add(a); } else a.currentTime = t;
      }
      node.style.transform = `translate(${x}px,${y}px)`;
      node.style.opacity = on ? 1 : 0;
    };
  };
  const frame = async () => {
    await page.clock.runFor(FRAME);
    if (ready) await page.evaluate(([ms, x, y, on]) => window.__step(ms, x, y, on), [FRAME, ...mouse, on]);
    if (!film) return;
    const picture = await page.screenshot({ type: "jpeg", quality: 96 });
    if (!film.stdin.write(picture)) await new Promise((done) => film.stdin.once("drain", done));
  };
  const hold = async (seconds) => { for (let i = 0; i < Math.round(seconds * 60); i++) await frame(); };
  /** The chain works in real time. Give it some, and move the clock so the page notices. */
  const settle = async (times = 8) => { for (let i = 0; i < times; i++) { await page.waitForTimeout(200); await hold(0.2); } };
  const until = async (locator, tries = 60) => {
    for (let i = 0; i < tries; i++) { if (await locator.count()) return; await page.waitForTimeout(60); await hold(0.1); }
    throw new Error(`never came: ${locator}`);
  };
  const roll = async (shot, action) => {
    film = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-r", "60", "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "13", "-g", "15", "-pix_fmt", "yuv420p", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", `${out}/${name}_${shot}.mp4`], { stdio: ["pipe", "inherit", "inherit"] });
    const done = new Promise((finish) => film.once("close", finish));
    await action();
    film.stdin.end();
    film = null;
    await done;
    console.log(name, shot);
  };
  const glide = async (x, y, seconds, arc = -14) => {
    const [a, b] = mouse;
    const n = Math.round(seconds * 60);
    for (let i = 1; i <= n; i++) {
      const k = ease(i / n);
      mouse = [a + (x - a) * k, b + (y - b) * k + Math.sin(k * Math.PI) * arc];
      await page.mouse.move(...mouse);
      await frame();
    }
  };
  const middle = async (locator) => { const b = await locator.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const click = async (locator, seconds = 0.45) => {
    const spot = await middle(locator);
    if (touch) { mouse = spot; on = true; await page.mouse.move(...spot); await hold(0.06); } else await glide(...spot, seconds);
    await page.mouse.down();
    await hold(0.08);
    await page.mouse.up();
    if (touch) on = false;
  };
  const type = async (text, each = 4) => { for (const c of text) { await page.keyboard.type(c); for (let i = 0; i < each; i++) await frame(); } };
  const scroll = async (selector, gap = 40) => {
    await page.evaluate(([s, gap]) => scrollTo({ top: document.querySelector(s).getBoundingClientRect().top + scrollY - gap, behavior: "instant" }), [selector, gap]);
    await hold(0.1);
  };
  const button = (name) => page.getByRole("button", { name, exact: true });
  const toast = (text) => page.locator(".toast").filter({ hasText: text });
  const open = async () => {
    await page.goto(url);
    await page.evaluate(pointer, !!touch);
    ready = true;
    await until(page.locator(".holders"));
    await settle(6);
  };
  const connect = async (wallet = "Staker") => {
    await button("Connect a preview wallet").click();
    await until(button(wallet));
    await settle(2);
    await button(wallet).click();
    await until(page.locator(".wallet.connected"));
    await settle(6);
  };
  const stake = async (amount) => {
    await page.locator("#amount").fill(amount);
    await hold(0.1);
    await page.locator(".plum").click();
    await until(toast("Staked"));
    await settle(3);
    await hold(5.5);
  };
  try {
    await page.clock.pauseAt(new Date(START.getTime() + 5000));
    await play({ page, open, connect, stake, roll, hold, settle, until, glide, click, type, scroll, middle, button, toast, at: (x, y) => (mouse = [x, y]) });
  } catch (error) {
    console.log(name, "FAILED", error.message.slice(0, 500));
    await page.screenshot({ path: `${out}/${name}-failed.png` });
  }
  await context.close();
}

const wide = { width: 1440, height: 900, dpr: 1.75 };
const phone = { width: 390, height: 844, dpr: 2.5, touch: true };

await Promise.all([
  set("staker", wide, async ({ page, open, roll, hold, settle, until, click, type, button, toast, at }) => {
    at(1000, 640);
    await open();
    await roll("front", async () => { await hold(0.4); await click(button("Connect a preview wallet"), 0.7); await until(button("Staker")); await hold(0.5); await click(button("Staker"), 0.5); await hold(1.6); });
    await settle(4);
    at(760, 560);
    await roll("stake", async () => { await hold(0.2); await click(page.locator("#amount"), 0.45); await type("1000", 6); await hold(0.35); await click(page.locator(".plum"), 0.45); await until(toast("Staked")); await hold(1.6); });
  }),
  set("later", wide, async ({ page, open, connect, stake, roll, hold, settle, until, click, button, toast, at }) => {
    await open();
    await connect();
    await stake("1000");
    at(900, 700);
    await roll("count", async () => { await hold(3); });
    await roll("week", async () => { await hold(0.2); await click(button("Skip a week"), 0.6); for (let i = 0; i < 3; i++) { await hold(0.47); await click(button("Skip a week"), 0); } await hold(3.6); });
    await settle(2);
    await roll("claim", async () => { await hold(0.2); await click(page.locator(".amber"), 0.6); await until(toast("Claimed")); await hold(2); });
  }),
  set("line", wide, async ({ page, open, connect, stake, roll, hold, glide, scroll, middle, at }) => {
    await open();
    await connect();
    await stake("1000");
    await scroll("#outlook", 10);
    at(700, 700);
    await roll("draw", async () => { await hold(2.4); });
    await roll("tilt", async () => {
      const [x, y] = await middle(page.locator(".knob"));
      await glide(x, y, 0.5);
      await page.mouse.down();
      await hold(0.1);
      await glide(x, y - 170, 1.1, 0);
      await hold(0.25);
      await glide(x, y - 60, 0.8, 0);
      await page.mouse.up();
      await hold(0.6);
    });
    await scroll("#pool", 10);
    at(1100, 760);
    await roll("pool", async () => { await hold(3); });
  }),
  set("owner", wide, async ({ page, open, connect, roll, hold, click, type, until, toast, at }) => {
    await open();
    await connect("Pool owner");
    await page.getByRole("tab", { name: "Fund" }).click();
    await page.locator("#days").fill("90");
    await hold(0.5);
    at(760, 620);
    await roll("fund", async () => { await hold(0.2); await click(page.locator("#amount"), 0.4); await type("30000", 5); await hold(0.3); await click(page.locator(".plum"), 0.45); await until(toast("Funded")); await hold(1.8); });
  }),
  set("phone", phone, async ({ page, open, connect, roll, hold, click, until, scroll, toast, button, settle }) => {
    await open();
    await connect();
    await page.locator("#amount").fill("2500");
    await scroll(".card", 90);
    await roll("stake", async () => { await hold(0.4); await click(page.locator(".plum")); await until(toast("Staked")); await hold(1.4); });
    await settle(2);
    await hold(6);
    await scroll(".hero", 0);
    await roll("week", async () => { await hold(0.5); await click(button("Skip a week")); await hold(2.6); });
    await scroll("#outlook", 10);
    await roll("line", async () => { await hold(2.6); });
    await scroll("#pool", 10);
    await roll("pool", async () => { await hold(2.6); });
  }),
]);
await browser.close();
