"use client";
import { useCallback, useEffect, useState } from "react";
import { vote } from "@/lib/content";

type Gift = { id: string; name: string; qty: number; weight: number; active: boolean };
type Entry = { id: string; name: string; score: number };
type Draw = { id: string; team: string; contact: string; at: number };
type Snapshot = {
  day: string;
  backend: { kv: string; photos: string };
  gifts: Gift[];
  leaderboard: Entry[];
  allTime: Entry[];
  awardedId: string | null;
  votes: { counts: Record<string, number>; total: number };
  stats: { today: Record<string, string>; total: Record<string, string>; perDay: Record<string, Record<string, string>> };
  wins: { at: number; gift: string; day: string }[];
  draw: Draw[];
  drawWinner: Draw | null;
  teams: number | null;
  livePhotos: number;
};

const STAT_LABELS: [string, string][] = [
  ["reg_scan", "مسح باركود التسجيل"],
  ["photo_taken", "صور ملتقطة"],
  ["photo_download", "تحميل صور بالجوال"],
  ["game_played", "مرات اللعب"],
  ["vote", "أصوات"],
  ["spin", "لفّات الدولاب"],
  ["quiz_done", "اختبار المسار"],
];
const SOURCES = ["booth", "attract", "home", "photo", "phone", "game", "vote", "wheel", "quiz", "poster", "direct", "other"];

const fmt = (n: number | string | undefined) => Number(n ?? 0).toLocaleString("en-US");
const time = (ms: number) => new Date(ms).toLocaleTimeString("ar-SA-u-nu-latn", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" });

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
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7">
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
              <TeamsSetting value={data.teams} onSave={(v) => act({ type: "teams.set", value: v })} />
            </div>
          </div>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <GiftsCard gifts={data.gifts} act={act} />
          <Card title="الفائزين بالدولاب (آخر 50)">
            {data.wins.length === 0 ? <Empty>ما فيه لفّات للحين</Empty> : (
              <ul className="max-h-[360px] space-y-1 overflow-y-auto text-sm">
                {data.wins.map((w, i) => (
                  <li key={i} className="flex justify-between rounded-lg bg-cream/5 px-3 py-2"><span className="font-bold">{w.gift}</span><span className="num text-cream/70">{w.day} {time(w.at)}</span></li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="لوحة الأبطال اليوم" action={<Danger onClick={() => act({ type: "lb.reset" }, "تصفير لوحة اليوم؟")}>تصفير</Danger>}>
            {data.leaderboard.length === 0 ? <Empty>ما فيه نتائج اليوم</Empty> : (
              <ol className="space-y-1">
                {data.leaderboard.map((e, i) => (
                  <li key={e.id} className={`flex items-center gap-3 rounded-lg px-3 py-2 ${i === 0 ? "bg-gold text-night" : "bg-cream/5"}`}>
                    <span className="num w-6 font-black">{i + 1}</span>
                    <span className="flex-1 font-bold">{e.name}</span>
                    <span className="num font-black">{fmt(e.score)}</span>
                    {i === 0 && (
                      data.awardedId === e.id
                        ? <span className="rounded-lg bg-night px-3 py-1 text-sm font-bold text-cream">استلم الجائزة ✓</span>
                        : <button onClick={() => act({ type: "lb.award", id: e.id })} className="rounded-lg bg-night px-3 py-1 text-sm font-bold text-cream">تم تسليم الجائزة</button>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </Card>
          <Card title={`نتائج التصويت (${fmt(data.votes.total)})`} action={<Danger onClick={() => act({ type: "votes.reset" }, "تصفير كل الأصوات؟")}>تصفير</Danger>}>
            <ul className="space-y-2">
              {vote.options.map((o) => {
                const n = data.votes.counts[o.id] ?? 0;
                const pct = data.votes.total ? Math.round((n / data.votes.total) * 100) : 0;
                return (
                  <li key={o.id}>
                    <div className="flex justify-between text-sm font-bold"><span>{o.label}</span><span className="num">{fmt(n)} · {pct}%</span></div>
                    <div className="mt-1 h-2 rounded-full bg-cream/10"><div className="h-2 rounded-full bg-teal" style={{ width: `${pct}%` }} /></div>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>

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

function TeamsSetting({ value, onSave }: { value: number | null; onSave: (v: number | null) => void }) {
  const [v, setV] = useState(value?.toString() ?? "");
  useEffect(() => setV(value?.toString() ?? ""), [value]);
  return (
    <div className="mt-4 rounded-2xl bg-cream/5 p-4">
      <p className="text-sm font-bold">عدد الفرق المسجّلة (يظهر في شاشة الانتظار: «43 فريق سجّلوا… وين فريقك؟»)</p>
      <div className="mt-2 flex gap-2">
        <input value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className="num h-12 w-32 rounded-xl bg-cream/10 px-3 text-lg ring-1 ring-cream/20" placeholder="—" />
        <button onClick={() => onSave(v ? Number(v) : null)} className="rounded-xl bg-cream px-4 font-bold text-night">حفظ</button>
        <button onClick={() => { setV(""); onSave(null); }} className="rounded-xl px-3 text-sm text-cream/70">إخفاء</button>
      </div>
    </div>
  );
}

function GiftsCard({ gifts, act }: { gifts: Gift[]; act: (b: Record<string, unknown>, c?: string) => Promise<unknown> }) {
  const [draft, setDraft] = useState({ name: "", qty: "10", weight: "1" });
  return (
    <Card title="مخزون هدايا الدولاب">
      <p className="mb-3 text-sm text-cream/70">احتمال كل هدية = الكمية المتبقية × الوزن. الهدية اللي كميتها صفر أو موقوفة ما تطلع أبدًا.</p>
      <div className="space-y-2">
        {gifts.map((g) => <GiftRow key={g.id} g={g} act={act} />)}
        {gifts.length === 0 && <Empty>أضف هدايا اليوم 👇</Empty>}
      </div>
      <form
        className="mt-4 flex flex-wrap items-end gap-2 border-t border-cream/10 pt-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!draft.name.trim()) return;
          await act({ type: "gift.save", name: draft.name, qty: Number(draft.qty), weight: Number(draft.weight), active: true });
          setDraft({ name: "", qty: "10", weight: "1" });
        }}
      >
        <Field label="اسم الهدية"><input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="h-12 w-48 rounded-xl bg-cream/10 px-3 ring-1 ring-cream/20" /></Field>
        <Field label="الكمية"><input value={draft.qty} onChange={(e) => setDraft({ ...draft, qty: e.target.value })} inputMode="numeric" className="num h-12 w-20 rounded-xl bg-cream/10 px-3 ring-1 ring-cream/20" /></Field>
        <Field label="الوزن"><input value={draft.weight} onChange={(e) => setDraft({ ...draft, weight: e.target.value })} inputMode="decimal" className="num h-12 w-20 rounded-xl bg-cream/10 px-3 ring-1 ring-cream/20" /></Field>
        <button className="h-12 rounded-xl bg-gold px-5 font-black text-night">إضافة</button>
      </form>
    </Card>
  );
}

function GiftRow({ g, act }: { g: Gift; act: (b: Record<string, unknown>, c?: string) => Promise<unknown> }) {
  const [qty, setQty] = useState(String(g.qty));
  const [weight, setWeight] = useState(String(g.weight));
  useEffect(() => { setQty(String(g.qty)); setWeight(String(g.weight)); }, [g.qty, g.weight]);
  const save = (patch: Partial<Gift> = {}) => act({ type: "gift.save", id: g.id, name: g.name, qty: Number(qty), weight: Number(weight), active: g.active, ...patch });
  return (
    <div className={`flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 ${g.active ? "bg-cream/5" : "bg-cream/[0.02] opacity-60"}`}>
      <span className="min-w-28 flex-1 font-bold">{g.name}</span>
      <label className="flex items-center gap-1 text-xs text-cream/70">كمية<input value={qty} onChange={(e) => setQty(e.target.value)} onBlur={() => save()} inputMode="numeric" className="num h-10 w-16 rounded-lg bg-cream/10 px-2 text-base text-cream" /></label>
      <label className="flex items-center gap-1 text-xs text-cream/70">وزن<input value={weight} onChange={(e) => setWeight(e.target.value)} onBlur={() => save()} inputMode="decimal" className="num h-10 w-14 rounded-lg bg-cream/10 px-2 text-base text-cream" /></label>
      <button onClick={() => save({ active: !g.active })} className={`h-10 rounded-lg px-3 text-sm font-bold ${g.active ? "bg-teal text-night" : "bg-cream/10"}`}>{g.active ? "مفعّلة" : "موقوفة"}</button>
      <button onClick={() => act({ type: "gift.delete", id: g.id }, `حذف «${g.name}»؟`)} className="h-10 rounded-lg px-2 text-sm text-danger">حذف</button>
    </div>
  );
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
