/**
 * Basic nickname filter (Arabic + English). Normalises Arabic letter variants and
 * strips separators so simple tricks like "k.l.b" or repeated letters are caught.
 */
const BANNED = [
  // Arabic (normalised: ا for أإآ, ه for ة, ي for ى)
  "كلب", "حمار", "زق", "خرا", "خره", "تفو", "نيك", "منيوك", "شرموط", "قحبه", "عاهره", "زب", "طيز", "كس",
  "لوطي", "منيك", "حيوان", "غبي", "تبن", "وسخ", "حقير", "زباله", "انيك", "يلعن", "لعنه", "سكس", "عرص", "ديوث",
  // English
  "fuck", "shit", "bitch", "dick", "pussy", "cunt", "asshole", "bastard", "slut", "whore", "nigg", "fag", "sex", "porn", "nazi", "hitler", "kys",
];

const SHORT_EXACT = new Set(["زق", "كس", "زب", "ass", "fu"]);

export function normalise(s: string) {
  return s
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "") // tashkeel + tatweel
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[@]/g, "a").replace(/[0]/g, "o").replace(/[1!]/g, "i").replace(/[3]/g, "e").replace(/[$5]/g, "s")
    .replace(/[^a-zء-ي]/g, "")
    .replace(/(.)\1+/g, "$1");
}

export function isCleanName(raw: string) {
  const name = raw.trim();
  if (!name || [...name].length > 12) return false;
  if (/https?:|www\.|\.com/i.test(name)) return false;
  const n = normalise(name);
  if (!n) return false;
  const words = name.split(/\s+/).map(normalise);
  for (const b of BANNED) {
    const nb = normalise(b);
    if (SHORT_EXACT.has(b)) { if (words.includes(nb)) return false; continue; }
    if (n.includes(nb)) return false;
  }
  return true;
}

export function cleanNameInput(raw: string) {
  return [...raw.replace(/[<>"'`\\]/g, "")].slice(0, 12).join("");
}
