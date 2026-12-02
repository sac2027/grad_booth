// Screenshots every kiosk screen at the booth sizes. Usage: node tests/screens.mjs [sizes...]
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_PATH || "/opt/node22/lib/node_modules/playwright");
const BASE = process.env.BASE || "http://localhost:3100";
const OUT = process.env.OUT || "tests/screens";
const sizes = process.argv.slice(2).length ? process.argv.slice(2) : ["1024x768", "1180x820", "1366x768"];
const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });

// Seed: gifts + a few votes + a leaderboard entry.
const api = await browser.newContext();
const req = api.request;
await req.post(`${BASE}/api/admin/login`, { data: { pin: process.env.ADMIN_PIN || "1234" } });
const snap = await (await req.get(`${BASE}/api/admin/data`)).json();
if (!snap.gifts?.length) {
  for (const [name, qty] of [["كوب GradXThon", 20], ["ستيكرات", 50], ["شاحن متنقل", 5], ["قبعة تخرج مصغّرة", 10], ["قسيمة قهوة", 15]])
    await req.post(`${BASE}/api/admin/action`, { data: { type: "gift.save", name, qty, weight: 1, active: true } });
  for (const o of ["parking", "parking", "wait54", "gates", "instructions", "family", "parking", "exit"]) await req.post(`${BASE}/api/vote`, { data: { option: o } });
}

for (const size of sizes) {
  const [w, h] = size.split("x").map(Number);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, permissions: ["camera"] });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("PAGEERROR", size, e.message));
  const shot = async (name) => { await page.waitForTimeout(900); await page.screenshot({ path: `${OUT}/${size}-${name}.png` }); };
  for (const p of ["", "vote", "game", "wheel", "quiz"]) {
    await page.goto(`${BASE}/${p}`, { waitUntil: "networkidle" });
    await shot(p || "home");
  }
  // vote result
  await page.goto(`${BASE}/vote`, { waitUntil: "networkidle" });
  await page.evaluate(() => sessionStorage.clear());
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: /المواقف والزحمة/ }).click();
  await page.waitForTimeout(1500);
  await shot("vote-result");
  // game in play
  await page.goto(`${BASE}/game`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "ابدأ" }).click();
  await page.mouse.move(w / 2, h - 100);
  await page.waitForTimeout(4000);
  await shot("game-play");
  // wheel unlocked
  await page.goto(`${BASE}/wheel`, { waitUntil: "networkidle" });
  await page.locator("button[aria-label^=\"للمنظ\"]").click();
  for (const d of (process.env.STAFF_PIN || "0000")) await page.locator("[role=dialog] button", { hasText: new RegExp(`^${d}$`) }).first().click();
  await page.waitForTimeout(1200);
  await shot("wheel-ready");
  await page.getByRole("button", { name: /لِف|لف/ }).click();
  await page.waitForTimeout(6500);
  await shot("wheel-won");
  // quiz result
  await page.goto(`${BASE}/quiz`, { waitUntil: "networkidle" });
  for (let i = 0; i < 3; i++) { await page.locator("main button.press").first().click(); await page.waitForTimeout(500); }
  await shot("quiz-result");
  await ctx.close();
}
await browser.close();
