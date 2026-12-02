// Verifies the photo deletion rules against a running server with ENABLE_TEST_ROUTES=1.
const BASE = process.env.BASE || "http://localhost:3100";
let failed = 0;
const ok = (c, m) => { console.log(c ? "ok  " : "FAIL", m); if (!c) failed++; };
// Smallest valid JPEG (1×1).
const jpeg = Buffer.from("/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=", "base64");
const upload = async () => (await (await fetch(`${BASE}/api/photo`, { method: "POST", headers: { "content-type": "image/jpeg" }, body: jpeg })).json()).id;
const status = async (id, offset = 0) => (await (await fetch(`${BASE}/api/test/status/${id}?offset=${offset}`)).json()).state;
const exists = async (id) => (await (await fetch(`${BASE}/api/test/exists/${id}`)).json()).exists;

// 1) First fetch starts a 60 s grace, then the blob is deleted.
const a = await upload();
ok(typeof a === "string" && a.length >= 26, `upload returns an unguessable id (${a?.length} chars)`);
ok((await fetch(`${BASE}/api/photo/${a}`)).status === 200, "first fetch returns the image");
ok((await status(a, 30_000)) === "ok", "still available 30 s after first fetch");
ok((await status(a, 61_000)) === "gone", "gone 61 s after first fetch");
ok((await exists(a)) === false, "storage object deleted after grace");
ok((await fetch(`${BASE}/api/photo/${a}`)).status === 410, "later fetch gets 410");

// 2) Hard TTL of 10 minutes even if nobody ever opens it.
const b = await upload();
ok((await status(b, 9 * 60_000)) === "ok", "unopened photo alive at 9 min");
ok((await status(b, 10 * 60_000 + 1000)) === "gone", "unopened photo gone after 10 min");
ok((await exists(b)) === false, "storage object deleted at TTL");

// 3) Explicit delete is immediate.
const c = await upload();
await fetch(`${BASE}/api/photo/${c}`, { method: "DELETE" });
ok((await exists(c)) === false && (await fetch(`${BASE}/api/photo/${c}`)).status === 410, "delete button removes immediately");

// 4) Bad ids never resolve.
ok((await fetch(`${BASE}/api/photo/not-a-real-id`)).status === 410, "invalid id → 410");
const page = await (await fetch(`${BASE}/p/${a}`)).text();
ok(page.includes("انتهت صلاحية الصورة"), "expired phone page shows the expiry message");

process.exit(failed ? 1 : 0);
