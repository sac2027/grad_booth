"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { photo, type FrameId } from "@/lib/content";
import { FRAMES, FRAME_ORDER, H, W, svgDataUrl } from "@/lib/photo/frames";
import { canvasToJpeg, composeShot, renderBoard, wipeCanvas } from "@/lib/photo/compose";
import { cleanNameInput } from "@/lib/profanity";
import { track } from "@/lib/api";
import { play } from "@/lib/sound";
import { celebrate } from "@/lib/confetti";
import { Btn, Toast } from "@/components/ui";
import { Icon } from "@/components/Icons";
import { QR } from "@/components/QR";
import { RegisterCTA } from "@/components/Shell";

type Step = "consent" | "choose" | "camera" | "result" | "qr";
const YEARS = ["2026", "2027", "2028", "2029", "2030"];
const ease = [0.23, 1, 0.32, 1] as const;

export default function PhotoPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("consent");
  const [frame, setFrame] = useState<FrameId>("male");
  const [year, setYear] = useState<string | null>("2027");
  const [name, setName] = useState("");
  const [shotUrl, setShotUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const shotCanvas = useRef<HTMLCanvasElement | null>(null);
  const [photoId, setPhotoId] = useState<string | null>(null);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  /** Drop every trace of the photo from kiosk memory. Nothing is ever written to storage. */
  const forgetShot = useCallback(() => {
    setShotUrl((u) => {
      if (u) URL.revokeObjectURL(u);
      return null;
    });
    wipeCanvas(shotCanvas.current);
    shotCanvas.current = null;
    setPhotoId(null);
  }, []);

  useEffect(() => () => forgetShot(), [forgetShot]);

  const onCaptured = async (c: HTMLCanvasElement) => {
    shotCanvas.current = c;
    const blob = await canvasToJpeg(c);
    setShotUrl(URL.createObjectURL(blob));
    setStep("result");
    track("photo_taken", frame);
    play("win");
    setTimeout(() => celebrate("big"), 150);
  };

  const removeMine = async () => {
    const id = photoId;
    forgetShot();
    if (id) await fetch(`/api/photo/${id}`, { method: "DELETE" }).catch(() => undefined);
    flash(photo.removed);
    setStep("choose");
  };

  return (
    <div className="h-full px-6 pb-6">
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          className="h-full"
          initial={{ opacity: 0, transform: "translateY(10px)" }}
          animate={{ opacity: 1, transform: "translateY(0px)" }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          transition={{ duration: 0.32, ease }}
        >
          {step === "consent" && <Consent onYes={() => setStep("choose")} onNo={() => router.push("/")} />}
          {step === "choose" && (
            <Choose frame={frame} setFrame={setFrame} year={year} setYear={setYear} name={name} setName={setName} onNext={() => setStep("camera")} />
          )}
          {step === "camera" && (
            <Camera frame={frame} setFrame={setFrame} name={name} year={year} onCaptured={onCaptured} onBack={() => setStep("choose")} />
          )}
          {step === "result" && shotUrl && (
            <Result
              url={shotUrl}
              onDownload={async () => {
                const c = shotCanvas.current;
                if (!c) return;
                const blob = await canvasToJpeg(c, 0.86);
                const ctrl = new AbortController();
                const t = setTimeout(() => ctrl.abort(), 20000);
                try {
                  const r = await fetch("/api/photo", { method: "POST", headers: { "content-type": "image/jpeg" }, body: blob, signal: ctrl.signal });
                  if (!r.ok) throw new Error("upload");
                  const { id } = (await r.json()) as { id: string };
                  setPhotoId(id);
                  setStep("qr");
                } catch {
                  flash(photo.uploadFailed);
                } finally {
                  clearTimeout(t);
                }
              }}
              onRetake={() => { forgetShot(); setStep("camera"); }}
              onRemove={removeMine}
            />
          )}
          {step === "qr" && photoId && shotUrl && (
            <QrView id={photoId} url={shotUrl} onRemove={removeMine} onDone={() => { forgetShot(); router.push("/"); }} />
          )}
        </motion.div>
      </AnimatePresence>
      {toast && <Toast>{toast}</Toast>}
    </div>
  );
}

function Consent({ onYes, onNo }: { onYes: () => void; onNo: () => void }) {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="flex w-full max-w-[720px] items-center gap-8 max-md:flex-col">
        <div className="relative aspect-[4/5] w-56 shrink-0 overflow-hidden rounded-[28px] bg-plum ring-1 ring-cream/15">
          <div className="absolute left-1/2 top-[43.7%] h-[25%] w-[24.5%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[radial-gradient(circle_at_50%_40%,#f8c53c,#f08a24_60%,#573c88)]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={svgDataUrl(FRAMES.female.svg)} alt="" className="relative h-full w-full" />
        </div>
        <div className="flex flex-col gap-5">
          <h1 className="text-[2.6rem] font-black leading-tight">{photo.consentTitle}</h1>
          <p className="max-w-[46ch] text-xl leading-[1.8] text-cream/90">{photo.consentBody}</p>
          <div className="mt-2 flex flex-wrap gap-4">
            <Btn variant="gold" size="lg" onClick={onYes}>
              <Icon.Camera className="h-8 w-8" />
              {photo.yes}
            </Btn>
            <Btn variant="ghost" size="lg" onClick={onNo}>{photo.no}</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

function FrameThumb({ id, active, onClick, compact = false }: { id: FrameId; active: boolean; onClick: () => void; compact?: boolean }) {
  const f = photo.frames[id];
  return (
    <button
      onClick={() => { play("tap"); onClick(); }}
      aria-pressed={active}
      className={`press group relative flex flex-col overflow-hidden rounded-[22px] text-start transition-[box-shadow,background-color] ${active ? "bg-cream text-night shadow-glow-gold ring-4 ring-gold" : "bg-night/70 text-cream ring-1 ring-cream/20"}`}
    >
      <div className={`relative aspect-[4/5] w-full ${active ? "bg-plum" : "bg-plum/70"}`}>
        {FRAMES[id].holes.map((h, i) => (
          <span
            key={i}
            className="absolute rounded-[50%] bg-[radial-gradient(circle_at_50%_40%,#f8c53c,#f08a24_60%,#573c88)]"
            style={{ left: `${((h.cx - h.rx) / W) * 100}%`, top: `${((h.cy - h.ry) / H) * 100}%`, width: `${((h.rx * 2) / W) * 100}%`, height: `${((h.ry * 2) / H) * 100}%` }}
          />
        ))}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={svgDataUrl(FRAMES[id].svg)} alt="" className="relative h-full w-full" />
        {id === "team" && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-xs font-black text-night">
            <Icon.Users className="h-4 w-4" />
            3–4
          </span>
        )}
      </div>
      {!compact && (
        <div className="px-4 py-3">
          <p className="text-lg font-black">{f.name}</p>
          <p className={`text-sm font-semibold ${active ? "text-night/70" : "text-cream/70"}`}>{f.sub}</p>
        </div>
      )}
    </button>
  );
}

function Choose(props: {
  frame: FrameId; setFrame: (f: FrameId) => void;
  year: string | null; setYear: (y: string | null) => void;
  name: string; setName: (n: string) => void;
  onNext: () => void;
}) {
  const team = props.frame === "team";
  return (
    <div className="flex h-full flex-col gap-5">
      <h1 className="text-[2.2rem] font-black">{photo.chooseTitle}</h1>
      <div className="grid grid-cols-4 gap-4 max-md:grid-cols-2">
        {FRAME_ORDER.map((id) => (
          <FrameThumb key={id} id={id} active={props.frame === id} onClick={() => props.setFrame(id)} />
        ))}
      </div>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-5">
        <div className="flex flex-wrap items-end gap-6">
          <label className="flex flex-col gap-2">
            <span className="text-base font-bold text-cream/80">{team ? photo.nameLabel.team : photo.nameLabel.solo}</span>
            <input
              value={props.name}
              onChange={(e) => props.setName(cleanNameInput(e.target.value))}
              placeholder={team ? photo.namePlaceholder.team : photo.namePlaceholder.solo}
              maxLength={12}
              className="h-16 w-64 rounded-[18px] bg-cream/10 px-5 text-xl font-bold text-cream placeholder:text-cream/45 ring-1 ring-inset ring-cream/25 focus:outline-none focus:ring-2 focus:ring-gold"
              enterKeyHint="done"
              autoComplete="off"
            />
          </label>
          <div className="flex flex-col gap-2">
            <span className="text-base font-bold text-cream/80">{photo.yearLabel}</span>
            <div className="flex gap-2">
              {YEARS.map((y) => (
                <button
                  key={y}
                  onClick={() => { play("tap"); props.setYear(props.year === y ? null : y); }}
                  aria-pressed={props.year === y}
                  className={`press num h-16 min-w-16 rounded-[18px] px-3 text-lg font-extrabold ${props.year === y ? "bg-gold text-night" : "bg-cream/10 text-cream ring-1 ring-inset ring-cream/25"}`}
                >
                  {y}
                </button>
              ))}
            </div>
          </div>
        </div>
        <Btn variant="gold" size="lg" onClick={props.onNext}>
          {photo.next}
          <Icon.Arrow className="h-7 w-7" strokeWidth={2.6} />
        </Btn>
      </div>
    </div>
  );
}

function Camera({ frame, setFrame, name, year, onCaptured, onBack }: {
  frame: FrameId; setFrame: (f: FrameId) => void; name: string; year: string | null;
  onCaptured: (c: HTMLCanvasElement) => void; onBack: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const boardRef = useRef<HTMLCanvasElement>(null);
  const boardSrc = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<"starting" | "live" | "denied">("starting");
  const [count, setCount] = useState<number | null>(null);
  const [flashOn, setFlashOn] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const def = FRAMES[frame];

  // Camera lifecycle: stop every track when leaving.
  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    setStatus("starting");
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } },
          audio: false,
        });
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        const v = videoRef.current!;
        v.srcObject = stream;
        await v.play().catch(() => undefined);
        setStatus("live");
      } catch {
        if (!cancelled) setStatus("denied");
      }
    })();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [attempt]);

  // Board overlay for the chosen frame.
  useEffect(() => {
    let alive = true;
    renderBoard({ frame, name, year: year ?? undefined }).then((b) => {
      if (!alive) { wipeCanvas(b); return; }
      wipeCanvas(boardSrc.current);
      boardSrc.current = b;
      const view = boardRef.current;
      if (view) {
        view.width = W / 2;
        view.height = H / 2;
        view.getContext("2d")!.drawImage(b, 0, 0, W / 2, H / 2);
      }
    });
    return () => { alive = false; };
  }, [frame, name, year]);

  useEffect(() => () => { wipeCanvas(boardSrc.current); wipeCanvas(boardRef.current); }, []);

  const shoot = () => {
    if (count !== null || status !== "live") return;
    let n = 3;
    setCount(n);
    play("beep");
    const id = setInterval(() => {
      n -= 1;
      if (n > 0) { setCount(n); play("beep"); return; }
      clearInterval(id);
      setCount(0);
      play("go");
      const v = videoRef.current;
      const b = boardSrc.current;
      if (!v || !b || !v.videoWidth) { setCount(null); return; }
      const shot = composeShot(v, b, frame);
      setFlashOn(true);
      setTimeout(() => { setFlashOn(false); setCount(null); onCaptured(shot); }, 380);
    }, 900);
  };

  if (status === "denied") {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-5 text-center">
        <span className="flex h-24 w-24 items-center justify-center rounded-full bg-cream/10 text-gold ring-1 ring-cream/20"><Icon.Camera className="h-12 w-12" /></span>
        <h1 className="text-4xl font-black">{photo.camDenied}</h1>
        <p className="max-w-[44ch] text-xl leading-relaxed text-cream/85">{photo.camDeniedBody}</p>
        <div className="flex gap-4">
          <Btn variant="gold" onClick={() => setAttempt((a) => a + 1)}><Icon.Retake className="h-6 w-6" />{photo.camRetry}</Btn>
          <Btn variant="ghost" onClick={onBack}>{photo.no}</Btn>
        </div>
        <RegisterCTA src="photo" className="mt-6 justify-center" />
      </div>
    );
  }

  const zoom = def.zoom;
  return (
    <div className="flex h-full items-center justify-center gap-8 max-md:flex-col">
      {/* Stage */}
      <div className="relative aspect-[4/5] h-full max-h-[640px] overflow-hidden rounded-[28px] bg-night shadow-lift ring-1 ring-cream/15 max-md:h-auto max-md:w-full">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className="absolute inset-0 h-full w-full object-cover"
          style={{ transform: `scaleX(-1) scale(${zoom})` }}
        />
        <canvas ref={boardRef} className="absolute inset-0 h-full w-full" />
        {count === null &&
          def.holes.map((h, i) => (
            <span
              key={i}
              className="pointer-events-none absolute flex items-end justify-center rounded-[50%] border-[3px] border-dashed border-gold/90"
              style={{ left: `${((h.cx - h.rx) / W) * 100}%`, top: `${((h.cy - h.ry) / H) * 100}%`, width: `${((h.rx * 2) / W) * 100}%`, height: `${((h.ry * 2) / H) * 100}%` }}
            >
              {i === 0 && frame !== "team" && <span className="mb-3 rounded-full bg-night/80 px-3 py-1 text-sm font-extrabold text-gold">{photo.guide}</span>}
            </span>
          ))}
        {frame === "team" && count === null && (
          <span className="absolute inset-x-0 top-[24%] mx-auto w-fit rounded-full bg-night/85 px-4 py-2 text-base font-extrabold text-gold">{photo.guideTeam}</span>
        )}
        {status === "starting" && <div className="absolute inset-0 flex items-center justify-center bg-night/60 text-xl font-bold">…</div>}
        <AnimatePresence>
          {count !== null && count > 0 && (
            <motion.span
              key={count}
              className="absolute inset-0 flex items-center justify-center text-[11rem] font-black text-cream drop-shadow-[0_8px_30px_rgba(0,0,0,0.6)]"
              initial={{ opacity: 0, transform: "scale(1.4)" }}
              animate={{ opacity: 1, transform: "scale(1)" }}
              exit={{ opacity: 0, transform: "scale(0.85)" }}
              transition={{ duration: 0.35, ease }}
            >
              <span className="num">{count}</span>
            </motion.span>
          )}
        </AnimatePresence>
        {flashOn && <div className="absolute inset-0 animate-[flash_380ms_ease-out_forwards] bg-white" />}
      </div>

      {/* Controls */}
      <div className="flex w-[260px] flex-col items-center gap-6 max-md:w-full">
        <p className="text-center text-2xl font-black">{count !== null ? photo.smile : frame === "team" ? photo.guideTeam : photo.guide}</p>
        <button
          onClick={shoot}
          disabled={status !== "live" || count !== null}
          aria-label={frame === "team" ? photo.shutterTeam : photo.shutter}
          className="press relative flex h-36 w-36 items-center justify-center rounded-full bg-cream text-night shadow-lift disabled:opacity-60"
        >
          <span className="absolute inset-2 rounded-full border-4 border-night/80" />
          <span className="relative flex flex-col items-center text-xl font-black">
            <Icon.Camera className="h-10 w-10" strokeWidth={2.2} />
            {frame === "team" ? photo.shutterTeam : photo.shutter}
          </span>
        </button>
        <div className="grid w-full grid-cols-4 gap-2">
          {FRAME_ORDER.map((id) => (
            <FrameThumb key={id} id={id} active={id === frame} onClick={() => setFrame(id)} compact />
          ))}
        </div>
        <Btn variant="ghost" onClick={onBack} className="w-full">{photo.chooseTitle}</Btn>
      </div>
    </div>
  );
}

function Result({ url, onDownload, onRetake, onRemove }: { url: string; onDownload: () => Promise<void>; onRetake: () => void; onRemove: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex h-full items-center justify-center gap-8 max-md:flex-col">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" className="aspect-[4/5] h-full max-h-[640px] rounded-[28px] object-cover shadow-lift ring-4 ring-cream max-md:h-auto max-md:w-full" />
      <div className="flex w-[340px] flex-col gap-4 max-md:w-full">
        <Btn variant="gold" size="lg" className="whitespace-nowrap !px-6" disabled={busy} onClick={async () => { setBusy(true); await onDownload(); setBusy(false); }}>
          <Icon.Download className="h-8 w-8" strokeWidth={2.4} />
          {busy ? photo.uploading : photo.download}
        </Btn>
        <Btn variant="cream" onClick={onRetake}><Icon.Retake className="h-6 w-6" />{photo.retake}</Btn>
        <Btn variant="danger" onClick={onRemove}><Icon.Trash className="h-6 w-6" />{photo.remove}</Btn>
      </div>
    </div>
  );
}

function QrView({ id, url, onRemove, onDone }: { id: string; url: string; onRemove: () => void; onDone: () => void }) {
  return (
    <div className="flex h-full items-center justify-center gap-10 max-md:flex-col">
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="" className="aspect-[4/5] h-[300px] rotate-[-4deg] rounded-[22px] object-cover shadow-lift ring-4 ring-cream" />
      </div>
      <div className="flex max-w-[520px] flex-col gap-5">
        <div className="flex items-center gap-6">
          <div className="rounded-[26px] bg-white p-4 shadow-lift">
            <QR path={`/p/${id}`} size={230} />
          </div>
          <div className="flex flex-col gap-2">
            <h1 className="text-[2.2rem] font-black leading-tight">{photo.scanTitle}</h1>
            <p className="text-lg leading-relaxed text-cream/80">{photo.scanNote}</p>
          </div>
        </div>
        <RegisterCTA src="photo" title={photo.afterCta} className="mt-2" />
        <div className="flex gap-3">
          <Btn variant="cream" onClick={onDone}><Icon.Check className="h-6 w-6" />تم</Btn>
          <Btn variant="danger" onClick={onRemove}><Icon.Trash className="h-6 w-6" />{photo.remove}</Btn>
        </div>
      </div>
    </div>
  );
}
