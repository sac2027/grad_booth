// The booth must scroll (and reach the start button) on short screens and phones.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PW_PATH || "/opt/node22/lib/node_modules/playwright");
const BASE = process.env.BASE || "http://localhost:3100";
const OUT = process.env.OUT || "tests/screens";
let failed = 0;
const b = await chromium.launch();
const cases = [
  ["laptop-1366x600", { viewport: { width: 1366, height: 600 } }],
  ["tablet-1024x600", { viewport: { width: 1024, height: 600 } }],
  ["phone-iphone13", { ...devices["iPhone 13"] }],
  ["tablet-portrait-768x1024", { viewport: { width: 768, height: 1024 }, hasTouch: true }],
];
for (const [name, opts] of cases) {
  const ctx = await b.newContext(opts);
  const p = await ctx.newPage();
  await p.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await p.waitForTimeout(800);
  const m = await p.evaluate(() => { const el = document.querySelector("main > div"); return { sh: el.scrollHeight, ch: el.clientHeight }; });
  const btn = p.getByRole("button", { name: /يلا نصوّر/ });
  await btn.scrollIntoViewIfNeeded();
  const visible = await btn.isVisible();
  const box = await btn.boundingBox();
  const vh = opts.viewport?.height ?? opts.viewport?.height ?? (await p.evaluate(() => innerHeight));
  const inView = box && box.y >= 0 && box.y + box.height <= vh + 1;
  const scrolled = await p.evaluate(() => document.querySelector("main > div").scrollTop);
  const ok = visible && inView;
  if (!ok) failed++;
  console.log(ok ? "ok  " : "FAIL", name, `content ${m.sh}px in ${m.ch}px, scrolled ${scrolled}px, start button reachable: ${!!inView}`);
  // The visible bar must exist when content overflows, and dragging it must scroll.
  if (m.sh > m.ch + 2) {
    await p.evaluate(() => (document.querySelector("main > div").scrollTop = 0));
    await p.waitForTimeout(150);
    const thumb = p.locator("main .rounded-full.bg-gold.shadow-lift");
    const tb = await thumb.boundingBox();
    if (!tb) { failed++; console.log("FAIL", name, "no visible scrollbar"); }
    else {
      await p.mouse.move(tb.x + tb.width / 2, tb.y + 10);
      await p.mouse.down();
      await p.mouse.move(tb.x + tb.width / 2, tb.y + 200, { steps: 8 });
      await p.mouse.up();
      const st = await p.evaluate(() => document.querySelector("main > div").scrollTop);
      console.log(st > 0 ? "ok  " : "FAIL", name, `dragging the scrollbar scrolls (${Math.round(st)}px)`);
      if (!(st > 0)) failed++;
      await p.evaluate(() => (document.querySelector("main > div").scrollTop = 0));
      await p.waitForTimeout(150);
    }
  }
  await p.screenshot({ path: `${OUT}/scroll-${name}.png` });
  await ctx.close();
}
await b.close();
process.exit(failed ? 1 : 0);
