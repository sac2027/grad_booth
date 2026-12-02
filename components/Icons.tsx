/** One drawn icon set: 24px grid, 2px rounded strokes. */
type P = { className?: string; strokeWidth?: number };

const base = (className = "w-6 h-6", sw = 2) => ({
  className,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: sw,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

export const Icon = {
  Home: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v9.5h13V10" /><path d="M10 19.5v-5h4v5" /></svg>
  ),
  SoundOn: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15.5 9a4 4 0 0 1 0 6" /><path d="M18 6.5a7.5 7.5 0 0 1 0 11" /></svg>
  ),
  SoundOff: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="m16 9.5 5 5" /><path d="m21 9.5-5 5" /></svg>
  ),
  Camera: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="M4 8h3l1.6-2.4h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13" r="3.6" /></svg>
  ),
  Cap: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="M12 4.5 22 9l-10 4.5L2 9Z" /><path d="M6 11v4.5c0 1.6 2.7 3 6 3s6-1.4 6-3V11" /><path d="M20 10v5.5" /><circle cx="20" cy="17" r=".8" fill="currentColor" /></svg>
  ),
  Ballot: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="M4 13h16v7H4z" /><path d="M8 13V5.5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1V13" /><path d="m10 8.5 1.5 1.5 3-3" /><path d="M8 16.5h8" /></svg>
  ),
  Wheel: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="1.8" /><path d="M12 3.5v6.7M12 13.8v6.7M3.5 12h6.7M13.8 12h6.7M6 6l4.7 4.7M13.3 13.3 18 18M18 6l-4.7 4.7M10.7 13.3 6 18" /></svg>
  ),
  Lock: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><rect x="5" y="10.5" width="14" height="9.5" rx="2" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /><circle cx="12" cy="15" r="1.2" fill="currentColor" /></svg>
  ),
  Compass: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><circle cx="12" cy="12" r="8.5" /><path d="m15.5 8.5-2 5-5 2 2-5Z" /></svg>
  ),
  Car: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="M4 15.5V12l2-5h12l2 5v3.5" /><path d="M3 15.5h18v2.5H3z" /><circle cx="7.5" cy="18.5" r="1.5" /><circle cx="16.5" cy="18.5" r="1.5" /><path d="M5 12h14" /></svg>
  ),
  Hourglass: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="M6.5 3.5h11M6.5 20.5h11" /><path d="M7.5 3.5c0 4.5 4.5 5.5 4.5 8.5s-4.5 4-4.5 8.5M16.5 3.5c0 4.5-4.5 5.5-4.5 8.5s4.5 4 4.5 8.5" /><path d="M9.5 18h5" /></svg>
  ),
  Document: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="M6 3.5h8l4 4v13H6z" /><path d="M14 3.5v4h4" /><path d="M9 11.5h6M9 14.5h6M9 17.5h4" /></svg>
  ),
  Gate: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="M4 20.5V9a8 8 0 0 1 16 0v11.5" /><path d="M8 20.5V10a4 4 0 0 1 8 0v10.5" /><path d="M2.5 20.5h19" /><path d="m11 13.5 2 2-2 2" /></svg>
  ),
  Family: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><circle cx="7.5" cy="6.5" r="2.3" /><circle cx="16.5" cy="6.5" r="2.3" /><circle cx="12" cy="12.5" r="1.8" /><path d="M3.5 20v-5.5a4 4 0 0 1 8 0" /><path d="M12.5 14.5a4 4 0 0 1 8 0V20" /><path d="M9.5 20v-2.5a2.5 2.5 0 0 1 5 0V20" /></svg>
  ),
  Stadium: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><ellipse cx="12" cy="9" rx="9" ry="3.5" /><path d="M3 9v6c0 1.9 4 3.5 9 3.5s9-1.6 9-3.5V9" /><path d="M7.5 17.8V12M16.5 17.8V12M12 18.5V12.5" /></svg>
  ),
  Heart: ({ className }: P) => (
    <svg className={className} viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M12 20.5s-8-4.7-8-10.6A4.4 4.4 0 0 1 8.4 5.5c1.5 0 2.8.8 3.6 2 .8-1.2 2.1-2 3.6-2A4.4 4.4 0 0 1 20 9.9c0 5.9-8 10.6-8 10.6Z" /></svg>
  ),
  Crown: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="M3.5 8 7.5 12 12 5l4.5 7 4-4-1.5 10.5h-14Z" fill="currentColor" fillOpacity=".25" /><path d="M5 20.5h14" /></svg>
  ),
  Share: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="M12 15V3.5" /><path d="m7.5 8 4.5-4.5L16.5 8" /><path d="M5 12v7.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V12" /></svg>
  ),
  Download: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="M12 3.5V15" /><path d="m7.5 10.5 4.5 4.5 4.5-4.5" /><path d="M4.5 19.5h15" /></svg>
  ),
  Trash: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="M4.5 7h15" /><path d="M9.5 7V4.5h5V7" /><path d="M6.5 7l1 13h9l1-13" /><path d="M10 11v5.5M14 11v5.5" /></svg>
  ),
  Retake: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="M4.5 12a7.5 7.5 0 0 1 13-5.1L19.5 9" /><path d="M19.5 4v5h-5" /><path d="M19.5 12a7.5 7.5 0 0 1-13 5.1L4.5 15" /><path d="M4.5 20v-5h5" /></svg>
  ),
  Users: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><circle cx="9" cy="8" r="3" /><path d="M3.5 20v-1.5A4.5 4.5 0 0 1 8 14h2a4.5 4.5 0 0 1 4.5 4.5V20" /><path d="M15.5 5.3a3 3 0 0 1 0 5.4" /><path d="M17.5 14a4.5 4.5 0 0 1 3 4.3V20" /></svg>
  ),
  Arrow: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="M19 12H5" /><path d="m11 6-6 6 6 6" /></svg>
  ),
  Laptop: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><rect x="4.5" y="5" width="15" height="10.5" rx="1.2" /><path d="M2.5 19h19" /><path d="m10 9-1.8 1.8L10 12.5M14 9l1.8 1.8L14 12.5" /></svg>
  ),
  Bulb: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="M9 17.5h6M10 20.5h4" /><path d="M12 3.5a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2v1h5v-1c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3.5Z" /></svg>
  ),
  Check: ({ className, strokeWidth }: P) => (
    <svg {...base(className, strokeWidth)}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
  ),
};

export type IconName = keyof typeof Icon;
