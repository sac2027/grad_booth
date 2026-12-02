/** "Grad X Thon" wordmark rebuilt from the poster: cream DM Sans italic, teal X, mortarboard on the "n". */
export function Wordmark({ className = "", tone = "cream" }: { className?: string; tone?: "cream" | "night" }) {
  const ink = tone === "cream" ? "#F2EADA" : "#1A0438";
  return (
    <span dir="ltr" className={`relative inline-flex items-baseline font-brand italic font-extrabold leading-none tracking-[-0.02em] ${className}`} aria-label="GradXThon">
      <span style={{ color: ink }}>Grad</span>
      <span className="mx-[0.12em] text-teal">X</span>
      <span style={{ color: ink }}>Thon</span>
      <svg aria-hidden viewBox="0 0 64 44" className="absolute -top-[0.62em] -right-[0.42em] w-[0.95em] rotate-[14deg]">
        <path d="M32 3 62 15 32 27 2 15Z" fill={ink} />
        <path d="M14 20v10c0 4 8 8 18 8s18-4 18-8V20l-18 7Z" fill={ink} opacity=".9" />
        <path d="M56 17v14" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="56" cy="33" r="3" fill="#F8C53C" />
      </svg>
    </span>
  );
}
