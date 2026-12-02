// Drives the photo flow with Chromium's fake camera and checks the deletion rules.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_PATH || "/opt/node22/lib/node_modules/playwright");
const BASE = process.env.BASE || "http://localhost:3100";
const OUT = process.env.OUT || "tests/screens";
const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, permissions: ["camera"] });
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
const ok = (c, m) => { if (!c) { console.log("FAIL", m); process.exitCode = 1; } else console.log("ok  ", m); };

await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
await page.screenshot({ path: `${OUT}/photo-1-start.png` });
await page.getByRole("button", { name: /خرّيجة/ }).first().click();
await page.getByRole("button", { name: /الحوسبة والرياضيات/ }).click();
await page.getByRole("textbox").fill("سارة عبدالله القحطاني");
await page.waitForTimeout(1500);
await page.screenshot({ path: `${OUT}/photo-2-choose.png` });
await page.getByRole("button", { name: /يلا نصوّر/ }).click();
await page.waitForTimeout(2500);
await page.screenshot({ path: `${OUT}/photo-3-camera.png` });
await page.getByRole("button", { name: "صوّرني" }).click();
await page.waitForTimeout(4200);
await page.screenshot({ path: `${OUT}/photo-4-result.png` });
await page.getByRole("button", { name: /حمّلها على جوالك/ }).click();
await page.waitForSelector("text=امسح الكود بجوالك", { timeout: 15000 });
await page.waitForTimeout(800);
await page.screenshot({ path: `${OUT}/photo-5-qr.png` });

// Find the photo id from the QR target by asking the page for it.
const id = await page.evaluate(async () => {
  const r = await fetch("/api/test/last-photo").catch(() => null);
  return r && r.ok ? (await r.json()).id : null;
});
ok(!!id, "upload created a photo id");

if (id) {
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await phone.goto(`${BASE}/p/${id}`, { waitUntil: "networkidle" });
  await phone.waitForTimeout(1200);
  await phone.screenshot({ path: `${OUT}/phone-1-ready.png`, fullPage: true });
  const second = await (await fetch(`${BASE}/api/photo/${id}`)).status;
  ok(second === 200, "second fetch inside 60s grace still works (" + second + ")");
  const del = await fetch(`${BASE}/api/photo/${id}`, { method: "DELETE" });
  ok(del.ok, "delete endpoint");
  const after = await (await fetch(`${BASE}/api/photo/${id}`)).status;
  ok(after === 410, "after delete the image is gone (" + after + ")");
  const exists = await (await fetch(`${BASE}/api/test/exists/${id}`)).json();
  ok(exists.exists === false, "storage object removed");
  await phone.goto(`${BASE}/p/${id}`, { waitUntil: "networkidle" });
  await phone.screenshot({ path: `${OUT}/phone-2-expired.png`, fullPage: true });
}
await browser.close();
