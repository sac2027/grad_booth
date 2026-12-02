/** Public, client-safe configuration. Server secrets live in lib/server/env.ts. */
export const config = {
  registrationUrl:
    process.env.NEXT_PUBLIC_REGISTRATION_URL || "https://www.sac-dsa.org/ar/forms/5qmud66m",
  deadline: process.env.NEXT_PUBLIC_REGISTRATION_DEADLINE || "2026-12-04T23:59:59+03:00",
  hashtag: process.env.NEXT_PUBLIC_HASHTAG || "#GradXThon",
  prize: process.env.NEXT_PUBLIC_PRIZE_TEXT || "+25,000",
  eventDates: process.env.NEXT_PUBLIC_EVENT_DATES || "6–8 ديسمبر",
  eventPlace: process.env.NEXT_PUBLIC_EVENT_PLACE || "بهو مبنى 63",
  teamFinderUrl: process.env.NEXT_PUBLIC_TEAM_FINDER_URL || "",
  /** Seconds without a touch before the attract loop takes over. */
  idleSeconds: 40,
  gameSeconds: 30,
} as const;

export const deadlineMs = () => new Date(config.deadline).getTime();
export const isRegistrationOpen = (now = Date.now()) => now < deadlineMs();

/** Registration CTA link with an analytics source. */
export const regHref = (src: RegSource) => `/r?src=${src}`;
export type RegSource = "booth" | "home" | "photo" | "phone" | "game" | "vote" | "wheel" | "quiz" | "attract";
