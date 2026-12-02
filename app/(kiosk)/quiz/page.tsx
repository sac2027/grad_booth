"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { quiz, tracks } from "@/lib/content";
import { track } from "@/lib/api";
import { play } from "@/lib/sound";
import { celebrate } from "@/lib/confetti";
import { Btn } from "@/components/ui";
import { Icon } from "@/components/Icons";
import { RegisterCTA } from "@/components/Shell";

const ease = [0.23, 1, 0.32, 1] as const;

/** «وش مسارك؟» — three taps, then the track that fits, then register. */
export default function QuizPage() {
  const [answers, setAnswers] = useState<("tech" | "consult")[]>([]);
  const done = answers.length === quiz.questions.length;
  const tech = answers.filter((a) => a === "tech").length;
  const result: "tech" | "consult" = tech >= 2 ? "tech" : "consult";

  const answer = (t: "tech" | "consult") => {
    play("tap");
    const next = [...answers, t];
    setAnswers(next);
    if (next.length === quiz.questions.length) {
      track("quiz_done", next.filter((a) => a === "tech").length >= 2 ? "tech" : "consult");
      play("win");
      setTimeout(() => celebrate("small"), 200);
    }
  };

  return (
    <div className="flex h-full flex-col gap-6 px-6 pb-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-[3rem] font-black leading-tight">{quiz.title}</h1>
          <p className="text-xl font-semibold text-cream/80">{quiz.sub}</p>
        </div>
        {!done && (
          <div className="flex gap-2" aria-label={`${answers.length + 1} / ${quiz.questions.length}`}>
            {quiz.questions.map((_, i) => (
              <span key={i} className={`h-3 w-14 rounded-full ${i <= answers.length ? "bg-gold" : "bg-cream/15"}`} />
            ))}
          </div>
        )}
      </div>
      <AnimatePresence mode="wait">
        {!done ? (
          <motion.div
            key={answers.length}
            className="flex flex-1 flex-col justify-center gap-8"
            initial={{ opacity: 0, transform: "translateX(-24px)" }}
            animate={{ opacity: 1, transform: "translateX(0px)" }}
            exit={{ opacity: 0, transform: "translateX(24px)", transition: { duration: 0.15 } }}
            transition={{ duration: 0.35, ease }}
          >
            <p className="text-balance text-[clamp(2rem,3.6vw,3rem)] font-black leading-snug">{quiz.questions[answers.length].q}</p>
            <div className="grid grid-cols-2 gap-5 max-md:grid-cols-1">
              {quiz.questions[answers.length].a.map((a) => (
                <button
                  key={a.text}
                  onClick={() => answer(a.track)}
                  className="press min-h-[140px] rounded-[28px] bg-night/80 p-7 text-start text-[clamp(1.4rem,2.3vw,1.9rem)] font-extrabold leading-snug ring-1 ring-cream/20"
                >
                  {a.text}
                </button>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="result"
            className="flex flex-1 items-center gap-8 max-md:flex-col"
            initial={{ opacity: 0, transform: "scale(0.98)" }}
            animate={{ opacity: 1, transform: "scale(1)" }}
            transition={{ duration: 0.4, ease }}
          >
            <div className="flex flex-1 flex-col gap-4 rounded-[30px] bg-paper p-8 text-night shadow-lift">
              <p className="text-xl font-bold text-night/65">{quiz.result}</p>
              <p className="flex items-center gap-4 text-[3.4rem] font-black leading-tight">
                {result === "tech" ? <Icon.Laptop className="h-14 w-14 shrink-0 text-teal-deep" /> : <Icon.Bulb className="h-14 w-14 shrink-0 text-teal-deep" />}
                {tracks[result].name}
              </p>
              <p className="text-2xl font-bold leading-relaxed">{tracks[result].line}</p>
              <p className="text-lg font-semibold text-night/70">{tracks[result].team} · {quiz.both}</p>
            </div>
            <div className="flex w-[340px] flex-col gap-4 max-md:w-full">
              <RegisterCTA src="quiz" className="[&_button]:w-full" />
              <Btn variant="ghost" onClick={() => setAnswers([])}><Icon.Retake className="h-6 w-6" />{quiz.again}</Btn>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
