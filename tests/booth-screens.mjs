// Start screen + camera for each frame/college at the booth sizes.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_PATH || "/opt/node22/lib/node_modules/playwright");
const BASE = process.env.BASE || "http://localhost:3100";
const OUT = process.env.OUT || "tests/screens";
const b = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
const plan = [["1024x768", "خرّيج", null], ["1180x820", "خرّيجة", "البترول وعلوم الأرض"], ["1366x768", "خرّيج", "الهندسة والفيزياء"]];
for (const [size, frame, college] of plan) {
  const [w, h] = size.split("x").map(Number);
  const ctx = await b.newContext({ viewport: { width: w, height: h }, permissions: ["camera"] });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  await p.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await p.getByRole("button", { name: new RegExp(frame) }).first().click();
  if (college) await p.getByRole("button", { name: new RegExp(college) }).click();
  await p.getByRole("textbox").fill(size === "1366x768" ? "عبدالرحمن بن محمد العتيبي" : "سارة");
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${OUT}/${size}-start.png` });
  await p.getByRole("button", { name: /يلا نصوّر/ }).click();
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${OUT}/${size}-camera.png` });
  await p.getByRole("button", { name: /صوّرني/ }).click();
  await p.waitForTimeout(4200);
  await p.screenshot({ path: `${OUT}/${size}-result.png` });
  await ctx.close();
}
await b.close();
