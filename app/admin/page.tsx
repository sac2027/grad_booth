"use client";
import { useCallback, useEffect, useState } from "react";

type Draw = { id: string; team: string; contact: string; at: number };
type Snapshot = {
  day: string;
  backend: { kv: string; photos: string };
  stats: { today: Record<string, string>; total: Record<string, string>; perDay: Record<string, Record<string, string>> };
  draw: Draw[];
  drawWinner: Draw | null;
  livePhotos: number;
};

const STAT_LABELS: [string, string][] = [
  ["reg_scan", "مسح باركود التسجيل"],
  ["photo_taken", "صور ملتقطة"],
  ["photo_download", "تحميل صور بالجوال"],
];
const SOURCES = ["booth", "photo", "phone", "poster", "direct", "other"];

const fmt = (n: number | string | undefined) => Number(n ?? 0).toLocaleString("en-US");

export default function Admin() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/admin/data", { cache: "no-store" });
    if (r.status === 401) { setAuthed(false); return; }
    if (!r.ok) { setMsg("تعذّر الاتصال بالخادم"); return; }
    setAuthed(true);
    setData(await r.json());
  }, []);

  useEffect(() => {
    void load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, [load]);

  const act = async (body: Record<string, unknown>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return null;
    const r = await fetch("/api/admin/action", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) setMsg("ما تمّت العملية");
    else setMsg("تم ✓");
    setTimeout(() => setMsg(null), 2000);
    await load();
    return j;
  };

  if (authed === false) return <Login onOk={load} />;
  if (!data) return <main className="min-h-dvh bg-deep p-8 text-cream">…</main>;

  const s = data.stats;
  return (
    <main className="min-h-dvh bg-deep text-cream">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 p-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black">لوحة المنظّمين</h1>
            <p className="text-sm text-cream/70">
              يوم البوث: <span className="num">{data.day}</span> · التخزين: {data.backend.kv === "redis" ? "Upstash Redis" : "ذاكرة مؤقتة (بدون Redis)"} · الصور: {data.backend.photos === "blob" ? "Vercel Blob" : "ذاكرة مؤقتة"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {msg && <span className="rounded-xl bg-cream px-4 py-2 font-bold text-night">{msg}</span>}
            <a href="/" className="rounded-xl bg-cream/10 px-4 py-3 font-bold ring-1 ring-cream/20">شاشة البوث</a>
            <button
              onClick={async () => { await fetch("/api/admin/logout", { method: "POST" }); setAuthed(false); }}
              className="rounded-xl px-4 py-3 font-bold text-cream/70"
            >خروج</button>
          </div>
        </header>

        {/* Stats */}
        <Card title="الإحصائيات">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {STAT_LABELS.map(([k, label]) => (
              <div key={k} className={`rounded-2xl p-4 ${k === "reg_scan" ? "bg-gold text-night" : "bg-cream/5"}`}>
                <p className="text-sm font-bold opacity-75">{label}</p>
                <p className="num text-3xl font-black">{fmt(s.today[k])}</p>
                <p className="text-xs font-semibold opacity-70">الإجمالي <span className="num">{fmt(s.total[k])}</span></p>
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="overflow-x-auto">
              <h3 className="mb-2 font-bold text-cream/80">حسب اليوم</h3>
              <table className="w-full text-sm">
                <thead><tr className="text-cream/60"><th className="p-2 text-start">اليوم</th>{STAT_LABELS.map(([k, l]) => <th key={k} className="p-2 text-start font-semibold">{l}</th>)}</tr></thead>
                <tbody>
                  {Object.entries(s.perDay).map(([d, row]) => (
                    <tr key={d} className="border-t border-cream/10"><td className="num p-2">{d}</td>{STAT_LABELS.map(([k]) => <td key={k} className="num p-2">{fmt(row[k])}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h3 className="mb-2 font-bold text-cream/80">مصادر مسح التسجيل (اليوم / الإجمالي)</h3>
              <div className="flex flex-wrap gap-2">
                {SOURCES.filter((src) => Number(s.total[`reg_scan:${src}`] ?? 0) > 0).map((src) => (
                  <span key={src} className="rounded-xl bg-cream/5 px-3 py-2 text-sm">
                    <span className="font-bold" dir="ltr">{src}</span> <span className="num">{fmt(s.today[`reg_scan:${src}`])}</span> / <span className="num">{fmt(s.total[`reg_scan:${src}`])}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Card>

        <DrawCard draw={data.draw} winner={data.drawWinner} act={act} />

        <Card title="الصور المؤقتة">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-cream/80">صور موجودة حاليًا: <span className="num font-black">{data.livePhotos}</span> (تنحذف تلقائيًا خلال 10 دقائق كحد أقصى)</p>
            <Danger onClick={() => act({ type: "photos.purge" }, "حذف كل الصور المؤقتة الآن؟")}>احذف كل الصور المؤقتة الآن</Danger>
          </div>
        </Card>
      </div>
    </main>
  );
}

function Login({ onOk }: { onOk: () => void }) {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState<string | null>(null);
  return (
    <main className="flex min-h-dvh items-center justify-center bg-deep p-6 text-cream">
      <form
        className="flex w-full max-w-sm flex-col gap-4 rounded-3xl bg-night p-8 ring-1 ring-cream/15"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pin }) });
          if (r.ok) onOk();
          else setErr(r.status === 429 ? "محاولات كثيرة. انتظر دقيقة." : "الرمز غلط");
        }}
      >
        <h1 className="text-2xl font-black">دخول المنظّمين</h1>
        <input
          type="password"
          inputMode="numeric"
          autoFocus
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          className="h-14 rounded-xl bg-cream/10 px-4 text-xl ring-1 ring-cream/20 focus:outline-none focus:ring-2 focus:ring-gold"
          placeholder="رمز الإدارة"
          aria-label="رمز الإدارة"
        />
        {err && <p className="font-bold text-danger">{err}</p>}
        <button className="h-14 rounded-xl bg-gold text-xl font-black text-night">دخول</button>
      </form>
    </main>
  );
}

function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-night/80 p-5 ring-1 ring-cream/10">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-black">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="text-cream/60">{children}</p>;

function Danger({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return <button onClick={onClick} className="rounded-xl px-4 py-2 text-sm font-bold text-danger ring-1 ring-danger/60">{children}</button>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="flex flex-col gap-1 text-xs font-bold text-cream/70">{label}{children}</label>;
}

function DrawCard({ draw, winner, act }: { draw: Draw[]; winner: Draw | null; act: (b: Record<string, unknown>, c?: string) => Promise<unknown> }) {
  const [team, setTeam] = useState("");
  const [contact, setContact] = useState("");
  return (
    <Card
      title={`سحب البوث (${draw.length} فريق)`}
      action={
        <div className="flex gap-2">
          <a href="/api/admin/draw-csv" className="rounded-xl bg-cream/10 px-4 py-2 text-sm font-bold ring-1 ring-cream/20">تصدير CSV</a>
          <button onClick={() => act({ type: "draw.pick" }, "اختيار فائز عشوائي الحين؟")} className="rounded-xl bg-gold px-4 py-2 text-sm font-black text-night">اختر فائز عشوائي</button>
        </div>
      }
    >
      {winner && (
        <div className="mb-4 rounded-2xl bg-gold p-4 text-night">
          <p className="text-sm font-bold">آخر فائز بالسحب</p>
          <p className="text-2xl font-black">{winner.team}</p>
          <p className="font-semibold">{winner.contact}</p>
        </div>
      )}
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!team.trim()) return;
          await act({ type: "draw.add", team, contact });
          setTeam("");
          setContact("");
        }}
      >
        <Field label="اسم الفريق"><input value={team} onChange={(e) => setTeam(e.target.value)} className="h-12 w-56 rounded-xl bg-cream/10 px-3 ring-1 ring-cream/20" /></Field>
        <Field label="وسيلة تواصل (جوال أو إيميل)"><input value={contact} onChange={(e) => setContact(e.target.value)} className="h-12 w-56 rounded-xl bg-cream/10 px-3 ring-1 ring-cream/20" /></Field>
        <button className="h-12 rounded-xl bg-cream px-5 font-black text-night">إضافة للسحب</button>
      </form>
      {draw.length > 0 && (
        <ul className="mt-4 grid max-h-[300px] gap-1 overflow-y-auto text-sm md:grid-cols-2">
          {draw.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-2 rounded-lg bg-cream/5 px-3 py-2">
              <span><span className="font-bold">{d.team}</span> <span className="text-cream/60">{d.contact}</span></span>
              <button onClick={() => act({ type: "draw.delete", id: d.id }, `حذف «${d.team}»؟`)} className="text-danger">حذف</button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
