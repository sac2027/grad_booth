"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { colleges, DEFAULT_COLLEGE, photo, type CollegeId, type FrameId } from "@/lib/content";
import { FRAMES, FRAME_ORDER, H, W } from "@/lib/photo/frames";
import { canvasToJpeg, composeShot, renderBoard, wipeCanvas } from "@/lib/photo/compose";
import { track } from "@/lib/api";
import { play } from "@/lib/sound";
import { celebrate } from "@/lib/confetti";
import { Btn, Toast } from "@/components/ui";
import { Icon } from "@/components/Icons";
import { QR } from "@/components/QR";
import { IDLE_EVENT, RegisterCTA } from "@/components/Shell";

type Step = "start" | "camera" | "result" | "qr";
const ease = [0.23, 1, 0.32, 1] as const;

const cleanName = (raw: string) => [...raw.replace(/[<>"'`\\]/g, "")].slice(0, 40).join("");

export default function PhotoBooth() {
  const [step, setStep] = useState<Step>("start");
  const [frame, setFrame] = useState<FrameId>("male");
  const [college, setCollege] = useState<CollegeId>(DEFAULT_COLLEGE);
  const [year, setYear] = useState<string>(photo.defaultYear);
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

  // 40 s without a touch: wipe everything and go back to the start screen for the next visitor.
  useEffect(() => {
    const reset = () => {
      forgetShot();
      setName("");
      setCollege(DEFAULT_COLLEGE);
      setYear(photo.defaultYear);
      setFrame("male");
      setStep("start");
    };
    window.addEventListener(IDLE_EVENT, reset);
    return () => window.removeEventListener(IDLE_EVENT, reset);
  }, [forgetShot]);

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
    setStep("start");
  };

  const upload = async () => {
    const c = shotCanvas.current;
    if (!c) return;
    const blob = await canvasToJpeg(c, 0.86);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    try {
      const r = await fetch("/api/photo", { method: "POST", headers: { "content-type": "image/jpeg" }, body: blob, signal: ctrl.signal });
      if (!r.ok) throw new Error("upload");
      const { id } = (await r.json()) as { id: string };
      setPhotoId(id);
      setStep("qr");
    } catch {
      flash(photo.uploadFailed);
    } finally {
      clearTimeout(timer);
    }
  };

  return (
    <div className="min-h-full p-6 pe-10">
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          className="min-h-full"
          initial={{ opacity: 0, transform: "translateY(10px)" }}
          animate={{ opacity: 1, transform: "translateY(0px)" }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          transition={{ duration: 0.32, ease }}
        >
          {step === "start" && (
            <Start frame={frame} setFrame={setFrame} college={college} setCollege={setCollege} year={year} setYear={setYear} name={name} setName={setName} onStart={() => setStep("camera")} />
          )}
          {step === "camera" && <Camera frame={frame} name={name} college={college} year={year} onCaptured={onCaptured} onBack={() => setStep("start")} />}
          {step === "result" && shotUrl && (
            <Result url={shotUrl} onDownload={upload} onRetake={() => { forgetShot(); setStep("camera"); }} onRemove={removeMine} />
          )}
          {step === "qr" && photoId && shotUrl && (
            <QrView id={photoId} url={shotUrl} onRemove={removeMine} onDone={() => { forgetShot(); setName(""); setStep("start"); }} />
          )}
        </motion.div>
      </AnimatePresence>
      {toast && <Toast>{toast}</Toast>}
    </div>
  );
}

/** Live board preview (half resolution) for a frame + college. */
function BoardPreview({ frame, college, year, name = "", className = "" }: { frame: FrameId; college: CollegeId; year: string; name?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let alive = true;
    renderBoard({ frame, college, name, year }, 0.4).then((b) => {
      const v = ref.current;
      if (alive && v) {
        v.width = b.width;
        v.height = b.height;
        v.getContext("2d")!.drawImage(b, 0, 0);
      }
      wipeCanvas(b);
    });
    return () => { alive = false; };
  }, [frame, college, name, year]);
  return (
    <div className={`relative aspect-[4/5] overflow-hidden bg-plum ${className}`}>
      {FRAMES[frame].holes.map((h, i) => (
        <span
          key={i}
          className="absolute rounded-[50%] bg-[radial-gradient(circle_at_50%_40%,#f8c53c,#f08a24_60%,#573c88)]"
          style={{ left: `${((h.cx - h.rx) / W) * 100}%`, top: `${((h.cy - h.ry) / H) * 100}%`, width: `${((h.rx * 2) / W) * 100}%`, height: `${((h.ry * 2) / H) * 100}%` }}
        />
      ))}
      <canvas ref={ref} className="relative h-full w-full" />
    </div>
  );
}

function Start(props: {
  frame: FrameId; setFrame: (f: FrameId) => void;
  college: CollegeId; setCollege: (c: CollegeId) => void;
  year: string; setYear: (y: string) => void;
  name: string; setName: (n: string) => void;
  onStart: () => void;
}) {
  return (
    <div className="flex min-h-full items-center gap-6 max-md:flex-col max-md:gap-4">
      {/* Live preview of the chosen board, with the name field and start button under it */}
      <div className="flex w-[min(40%,calc((100dvh-270px)*0.8))] shrink-0 flex-col gap-3 max-md:order-2 max-md:w-full">
        <BoardPreview
          frame={props.frame}
          college={props.college}
          year={props.year}
          name={props.name}
          className="w-full rounded-[28px] shadow-lift ring-1 ring-cream/15 max-md:mx-auto max-md:w-2/3"
        />
        <label className="flex flex-col gap-2">
          <span className="text-lg font-extrabold text-cream">{photo.nameLabel}</span>
          <input
            value={props.name}
            onChange={(e) => props.setName(cleanName(e.target.value))}
            placeholder={photo.namePlaceholder}
            maxLength={40}
            className="h-16 w-full rounded-[18px] bg-night/85 px-5 text-2xl font-extrabold text-gold placeholder:text-lg placeholder:font-bold placeholder:text-cream/55 ring-1 ring-inset ring-cream/35 focus:outline-none focus:ring-2 focus:ring-gold"
            enterKeyHint="done"
            autoComplete="off"
          />
        </label>

        <Btn variant="gold" size="lg" onClick={props.onStart} className="h-[72px] w-full shrink-0 text-[1.6rem]">
          <Icon.Camera className="h-9 w-9" />
          {photo.start}
        </Btn>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-4 py-1 max-md:w-full">
        <div>
          <h1 className="text-[clamp(2rem,3.2vw,2.9rem)] font-black leading-tight text-cream">{photo.title}</h1>
          <p className="mt-2 max-w-[48ch] text-[clamp(1rem,1.35vw,1.15rem)] font-semibold leading-relaxed text-cream">{photo.consent}</p>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-lg font-extrabold text-cream">{photo.frameLabel}</span>
          <div className="grid grid-cols-2 gap-3">
          {FRAME_ORDER.map((id) => {
            const active = props.frame === id;
            return (
              <button
                key={id}
                onClick={() => { play("tap"); props.setFrame(id); }}
                aria-pressed={active}
                className={`press flex flex-col overflow-hidden rounded-[20px] text-start ${active ? "bg-cream text-night ring-4 ring-gold" : "bg-night/70 text-cream ring-1 ring-cream/20"}`}
              >
                <div className="flex min-h-[72px] flex-col justify-center px-4 py-2">
                  <span className="text-[1.45rem] font-black leading-tight">{photo.frames[id].name}</span>
                  <span className={`text-base font-bold ${active ? "text-night/80" : "text-cream/90"}`}>{photo.frames[id].sub}</span>
                </div>
              </button>
            );
          })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-lg font-extrabold text-cream">{photo.collegeLabel}</span>
          <div className="grid grid-cols-2 gap-2">
            {colleges.map((c) => {
              const active = props.college === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => { play("tap"); props.setCollege(c.id); }}
                  aria-pressed={active}
                  className={`press flex min-h-[60px] items-center gap-2.5 rounded-2xl px-3 py-1.5 text-start text-[clamp(0.95rem,1.25vw,1.1rem)] font-extrabold leading-tight ${active ? "bg-cream text-night ring-4 ring-gold" : "bg-night/85 text-cream ring-1 ring-inset ring-cream/30"}`}
                >
                  <span className="h-7 w-7 shrink-0 rounded-full ring-2 ring-white/80" style={{ background: c.color }} />
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-lg font-extrabold text-cream">{photo.yearLabel}</span>
          <div className="grid grid-cols-5 gap-2">
            {photo.years.map((y) => {
              const active = props.year === y;
              return (
                <button
                  key={y}
                  onClick={() => { play("tap"); props.setYear(y); }}
                  aria-pressed={active}
                  className={`press num h-14 rounded-2xl text-xl font-black ${active ? "bg-gold text-night ring-4 ring-gold/40" : "bg-night/85 text-cream ring-1 ring-inset ring-cream/30"}`}
                >
                  {y}
                </button>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}

function Camera({ frame, name, college, year, onCaptured, onBack }: {
  frame: FrameId; name: string; college: CollegeId; year: string;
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

  // Full-resolution board for the capture; half-resolution copy for the live overlay.
  useEffect(() => {
    let alive = true;
    renderBoard({ frame, name, college, year }).then((b) => {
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
  }, [frame, name, college, year]);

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
      <div className="flex min-h-full flex-col items-center justify-center gap-5 text-center">
        <span className="flex h-24 w-24 items-center justify-center rounded-full bg-cream/10 text-gold ring-1 ring-cream/20"><Icon.Camera className="h-12 w-12" /></span>
        <h1 className="text-4xl font-black">{photo.camDenied}</h1>
        <p className="max-w-[44ch] text-xl leading-relaxed text-cream/85">{photo.camDeniedBody}</p>
        <div className="flex gap-4">
          <Btn variant="gold" onClick={() => setAttempt((a) => a + 1)}><Icon.Retake className="h-6 w-6" />{photo.camRetry}</Btn>
          <Btn variant="ghost" onClick={onBack}>{photo.back}</Btn>
        </div>
        <RegisterCTA src="photo" className="mt-6 justify-center" />
      </div>
    );
  }

  return (
    <div className="flex min-h-full items-center justify-center gap-8 max-md:flex-col">
      {/* Stage */}
      <div className="relative aspect-[4/5] w-[min(calc(100%-232px),calc((100dvh-48px)*0.8))] overflow-hidden rounded-[28px] bg-night shadow-lift ring-1 ring-cream/15 max-md:w-full">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className="absolute inset-0 h-full w-full object-cover"
          style={{ transform: `scaleX(-1) scale(${def.zoom})` }}
        />
        <canvas ref={boardRef} className="absolute inset-0 h-full w-full" />
        {count === null &&
          def.holes.map((h, i) => (
            <span
              key={i}
              className="pointer-events-none absolute flex items-end justify-center rounded-[50%] border-[3px] border-dashed border-gold/90"
              style={{ left: `${((h.cx - h.rx) / W) * 100}%`, top: `${((h.cy - h.ry) / H) * 100}%`, width: `${((h.rx * 2) / W) * 100}%`, height: `${((h.ry * 2) / H) * 100}%` }}
            >
              {i === 0 && <span className="mb-3 rounded-full bg-night/80 px-3 py-1 text-sm font-extrabold text-gold">{photo.guide}</span>}
            </span>
          ))}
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
      <div className="flex w-[200px] shrink-0 flex-col items-center gap-6 max-md:w-full">
        <p className="text-center text-2xl font-black leading-snug">{count !== null ? photo.smile : photo.guide}</p>
        <button
          onClick={shoot}
          disabled={status !== "live" || count !== null}
          aria-label={photo.shutter}
          className="press relative flex h-40 w-40 items-center justify-center rounded-full bg-cream text-night shadow-lift disabled:opacity-60"
        >
          <span className="absolute inset-2 rounded-full border-4 border-night/80" />
          <span className="relative flex flex-col items-center text-xl font-black">
            <Icon.Camera className="h-11 w-11" strokeWidth={2.2} />
            {photo.shutter}
          </span>
        </button>
        <Btn variant="ghost" onClick={onBack} className="w-full"><Icon.Arrow className="h-6 w-6 rotate-180" />{photo.back}</Btn>
      </div>
    </div>
  );
}

function Result({ url, onDownload, onRetake, onRemove }: { url: string; onDownload: () => Promise<void>; onRetake: () => void; onRemove: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex min-h-full items-center justify-center gap-8 max-md:flex-col">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" className="aspect-[4/5] w-[min(calc(100%-330px),calc((100dvh-48px)*0.8))] rounded-[28px] object-cover shadow-lift ring-4 ring-cream max-md:w-full" />
      <div className="flex w-[300px] shrink-0 flex-col gap-4 max-md:w-full">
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
    <div className="flex min-h-full items-center justify-center gap-10 max-md:flex-col">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" className="aspect-[4/5] h-[min(340px,45vh)] rotate-[-4deg] rounded-[22px] object-cover shadow-lift ring-4 ring-cream" />
      <div className="flex max-w-[460px] flex-col gap-5">
        <div className="flex items-center gap-6 max-xl:flex-col max-xl:items-start">
          <div className="rounded-[26px] bg-white p-4 shadow-lift">
            <QR path={`/p/${id}`} size={220} />
          </div>
          <div className="flex flex-col gap-2">
            <h1 className="text-[2.1rem] font-black leading-tight">{photo.scanTitle}</h1>
            <p className="text-lg leading-relaxed text-cream/80">{photo.scanNote}</p>
          </div>
        </div>
        <RegisterCTA src="photo" title={photo.afterCta} className="mt-1" />
        <div className="flex gap-3">
          <Btn variant="cream" onClick={onDone}><Icon.Check className="h-6 w-6" />{photo.done}</Btn>
          <Btn variant="danger" onClick={onRemove}><Icon.Trash className="h-6 w-6" />{photo.remove}</Btn>
        </div>
      </div>
    </div>
  );
}
