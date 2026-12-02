"use client";
import { useEffect, useRef, useState } from "react";
import { config, regHref } from "@/lib/config";
import { phone } from "@/lib/content";
import { Wordmark } from "@/components/Wordmark";
import { Icon } from "@/components/Icons";
import { useNow } from "@/components/useNow";

type State = "loading" | "ready" | "gone" | "removed";

/**
 * Visitor's phone. The image is fetched exactly once into memory (object URL) and every
 * action (display, save, share) uses that copy, because the server deletes it 60 s later.
 */
export function PhonePhoto({ id, initial }: { id: string; initial: { expiresAt: number } | null }) {
  const [state, setState] = useState<State>(initial ? "loading" : "gone");
  const [url, setUrl] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState(initial?.expiresAt ?? 0);
  const blobRef = useRef<Blob | null>(null);
  const now = useNow();
  const [device, setDevice] = useState({ ios: false, share: false });
  useEffect(() => {
    setDevice({ ios: /iP(hone|ad|od)/.test(navigator.userAgent), share: typeof navigator.share === "function" });
  }, []);

  useEffect(() => {
    if (!initial) return;
    let objectUrl: string | null = null;
    (async () => {
      try {
        const r = await fetch(`/api/photo/${id}`, { cache: "no-store" });
        if (!r.ok) throw new Error("gone");
        const b = await r.blob();
        blobRef.current = b;
        objectUrl = URL.createObjectURL(b);
        setUrl(objectUrl);
        setExpiresAt((e) => Math.min(e, Date.now() + 60_000));
        setState("ready");
      } catch {
        setState("gone");
      }
    })();
    return () => { if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [id, initial]);

  const save = () => {
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = "GradXThon.jpg";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const share = async () => {
    const b = blobRef.current;
    if (!b) return;
    const file = new File([b], "GradXThon.jpg", { type: "image/jpeg" });
    const data: ShareData = { files: [file], text: `${config.hashtagAr} ${config.hashtag}` };
    try {
      if (navigator.canShare?.(data)) await navigator.share(data);
      else await navigator.share({ text: data.text });
    } catch { /* cancelled */ }
  };

  const remove = async () => {
    await fetch(`/api/photo/${id}`, { method: "DELETE" }).catch(() => undefined);
    if (url) URL.revokeObjectURL(url);
    setUrl(null);
    blobRef.current = null;
    setState("removed");
  };

  const secsLeft = now ? Math.max(0, Math.ceil((expiresAt - now) / 1000)) : null;

  return (
    <main className="min-h-dvh bg-deep text-cream">
      <div className="backdrop-crowd">
        <div className="mx-auto flex max-w-[480px] flex-col gap-6 px-4 pt-6 pb-10">
          <header className="flex items-center justify-between">
            <Wordmark className="text-[2rem]" />
            <span className="text-sm font-semibold text-cream/70">هاكاثون حفل التخرج</span>
          </header>

          {state === "loading" && (
            <div className="flex aspect-[4/5] items-center justify-center rounded-[24px] bg-night/70 text-lg font-bold ring-1 ring-cream/15">{phone.loading}</div>
          )}

          {state === "ready" && url && (
            <>
              <h1 className="text-3xl font-black">{phone.title}</h1>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="صورتك بروب التخرج" className="w-full rounded-[24px] shadow-lift ring-4 ring-cream" style={{ WebkitTouchCallout: "default" }} />
              {device.ios && <p className="rounded-2xl bg-cream/10 px-4 py-3 text-base leading-relaxed text-cream/90">{phone.iosHint}</p>}
              <div className="grid grid-cols-2 gap-3">
                <button onClick={save} className="press flex h-16 items-center justify-center gap-2 rounded-[18px] bg-gold text-xl font-black text-night">
                  <Icon.Download className="h-6 w-6" strokeWidth={2.4} />
                  {phone.save}
                </button>
                <button onClick={share} disabled={!device.share} className="press flex h-16 items-center justify-center gap-2 rounded-[18px] bg-cream text-xl font-black text-night disabled:opacity-50">
                  <Icon.Share className="h-6 w-6" strokeWidth={2.4} />
                  {phone.share}
                </button>
              </div>
              <p className="text-center text-base font-semibold text-cream/85">
                {phone.hashtagLead} <bdi dir="ltr" className="font-black text-teal">{config.hashtag}</bdi> و <bdi className="font-black text-teal">{config.hashtagAr}</bdi>
              </p>
              <div className="flex items-center justify-between gap-3 text-sm text-cream/70">
                {secsLeft !== null && secsLeft > 0 ? (
                  <span>
                    {phone.expiresIn} <span className="num font-bold text-cream">{Math.floor(secsLeft / 60)}:{String(secsLeft % 60).padStart(2, "0")}</span>
                  </span>
                ) : <span />}
                <button onClick={remove} className="press flex h-12 items-center gap-2 rounded-xl px-3 font-bold text-cream underline decoration-danger decoration-2 underline-offset-4">
                  <Icon.Trash className="h-5 w-5" />
                  {phone.remove}
                </button>
              </div>
            </>
          )}

          {(state === "gone" || state === "removed") && (
            <div className="flex flex-col items-center gap-3 rounded-[24px] bg-night/70 px-6 py-10 text-center ring-1 ring-cream/15">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-cream/10 text-gold"><Icon.Lock className="h-10 w-10" /></span>
              <h1 className="text-2xl font-black leading-snug">{state === "removed" ? phone.removed : phone.expired}</h1>
              <p className="text-base text-cream/80">{phone.expiredSub}</p>
            </div>
          )}

          <section className="flex flex-col gap-4 rounded-[26px] bg-paper p-6 text-night shadow-lift">
            <h2 className="text-2xl font-black leading-snug">{phone.ctaTitle}</h2>
            <p className="text-lg leading-relaxed text-night/80">
              {phone.ctaBody} <bdi dir="ltr" className="num font-black">{config.prize}</bdi> ريال
            </p>
            <a href={regHref("phone")} className="press flex h-16 items-center justify-center rounded-[18px] bg-night text-xl font-black text-cream">
              سجّل فريقك
            </a>
            <p className="text-sm font-semibold text-night/65">{config.eventDates} · {config.eventPlace} · حضوري</p>
          </section>
        </div>
      </div>
    </main>
  );
}
