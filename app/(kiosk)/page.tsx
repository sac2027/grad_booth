"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { config } from "@/lib/config";
import { fmt, home } from "@/lib/content";
import { FRAMES, svgDataUrl } from "@/lib/photo/frames";
import { play } from "@/lib/sound";
import { Icon } from "@/components/Icons";
import { useBoothState } from "@/components/useBoothState";

const ease = [0.23, 1, 0.32, 1] as const;

export default function Home() {
  const { state } = useBoothState();
  return (
    <div className="flex h-full flex-col gap-5 px-6 pb-6">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, transform: "translateY(8px)" }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{ duration: 0.6, ease }}
      >
        <p className="text-[clamp(1.05rem,1.7vw,1.45rem)] font-bold text-cream/80">{home.headlineA}</p>
        <h1 className="mt-0.5 text-[clamp(2.2rem,4.3vw,3.7rem)] font-black leading-[1.15] text-cream">{home.headlineB}</h1>
        <p className="mt-2 text-[clamp(1rem,1.5vw,1.25rem)] font-semibold text-cream/85">
          {home.sub}{" "}
          <bdi dir="ltr" className="num font-black text-gold">{config.prize}</bdi> {home.riyal}
        </p>
      </motion.section>

      {/* Tiles: photo dominant on the right, four smaller on the left */}
      <section className="grid min-h-0 flex-1 grid-cols-1 gap-4 sm:grid-cols-[1fr_1.08fr]">
        <PhotoTile />
        <div className="grid min-h-0 grid-cols-2 grid-rows-[1fr_1fr_auto] gap-4">
          <Tile href="/vote" icon={<Icon.Ballot className="h-9 w-9" />} title={home.vote.title} accent="gold" className="col-span-2">
            <span className="text-cream/75">
              {home.vote.sub}
              {state && state.votes.total > 0 && (
                <>
                  {" · "}
                  <span className="num font-extrabold text-gold">{fmt(state.votes.total)}</span> صوت حتى الآن
                </>
              )}
            </span>
          </Tile>
          <Tile href="/game" icon={<Icon.Cap className="h-9 w-9" />} title={home.game.title} accent="teal">
            {state?.topScore != null ? (
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-cream/70">{home.game.top}</span>
                <span className="num text-2xl font-black text-gold">{fmt(state.topScore)}</span>
              </span>
            ) : (
              <span className="text-cream/75">{home.game.sub}</span>
            )}
          </Tile>
          <Tile href="/wheel" icon={<Icon.Wheel className="h-9 w-9" />} title={home.wheel.title} accent="violet">
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-cream px-2.5 py-1 text-[0.8rem] font-extrabold text-night">
              <Icon.Lock className="h-4 w-4" strokeWidth={2.4} />
              {home.wheel.lock}
            </span>
          </Tile>
          <Link
            href="/quiz"
            onClick={() => play("tap")}
            className="press col-span-2 flex min-h-[64px] items-center justify-between gap-3 rounded-[20px] px-5 py-3 ring-2 ring-cream/25 ring-inset"
          >
            <span className="flex items-center gap-3">
              <Icon.Compass className="h-7 w-7 text-teal" />
              <span className="whitespace-nowrap text-lg font-extrabold">{home.quiz.title}</span>
              <span className="hidden text-base font-semibold text-cream/70 xl:inline">{home.quiz.sub}</span>
            </span>
            <Icon.Arrow className="h-6 w-6 text-cream/80" />
          </Link>
        </div>
      </section>
    </div>
  );
}

function PhotoTile() {
  return (
    <Link
      href="/photo"
      onClick={() => play("tap")}
      className="press relative isolate flex min-h-[300px] flex-col justify-end overflow-hidden rounded-[30px] bg-plum p-6 shadow-lift ring-1 ring-cream/15"
    >
      {/* The cut-out board itself is the hero image */}
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[url('/brand/crowd-port.jpg')] bg-cover bg-center opacity-60" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(49,23,71,0.3),rgba(26,4,56,0.5)_40%,rgba(18,0,53,0.98)_78%)]" />
        <div className="absolute inset-x-0 -top-[2%] mx-auto aspect-[4/5] h-[82%]">
          <div className="absolute left-1/2 top-[43.7%] h-[25%] w-[24.5%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[radial-gradient(circle_at_50%_40%,#f8c53c_0%,#f08a24_60%,#573c88_100%)]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={svgDataUrl(FRAMES.male.svg)} alt="" className="relative h-full w-full object-contain [mask-image:linear-gradient(180deg,#000_62%,transparent_92%)]" />
          <span className="absolute left-1/2 top-[43.7%] -translate-x-1/2 -translate-y-1/2 text-center text-[clamp(0.8rem,1.3vw,1.1rem)] font-black leading-tight text-night">
            وجهك
            <br />
            هنا
          </span>
        </div>
      </div>
      <h2 className="text-[clamp(1.8rem,2.9vw,2.5rem)] font-black leading-[1.15]">{home.photo.title}</h2>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="flex min-w-0 items-center gap-2 text-cream/85">
          <Icon.Camera className="h-5 w-5 shrink-0 text-gold" />
          <span className="text-[0.95rem] font-semibold leading-snug">{home.photo.sub}</span>
        </p>
        <span className="flex h-16 shrink-0 items-center rounded-2xl bg-gold px-6 text-xl font-black text-night shadow-glow-gold">{home.photo.cta}</span>
      </div>
    </Link>
  );
}

const accents = {
  teal: "text-teal",
  gold: "text-gold",
  violet: "text-lilac",
};

function Tile({ href, icon, title, children, accent, className = "" }: { href: string; icon: React.ReactNode; title: string; children: React.ReactNode; accent: keyof typeof accents; className?: string }) {
  return (
    <Link
      href={href}
      onClick={() => play("tap")}
      className={`press relative flex min-h-[120px] flex-col justify-between gap-3 overflow-hidden rounded-[24px] bg-night/80 p-5 ring-1 ring-cream/15 ${className}`}
    >
      <span className={accents[accent]}>{icon}</span>
      <div>
        <h3 className="text-balance text-[clamp(1.1rem,1.7vw,1.45rem)] font-extrabold leading-snug">{title}</h3>
        <div className="mt-1 text-[0.95rem] font-semibold">{children}</div>
      </div>
    </Link>
  );
}
