/**
 * All visitor-facing Arabic copy lives here so the council can review and edit wording in one file.
 * Tone: energetic, light Saudi dialect, gender-neutral wherever Arabic allows it.
 * Where a line must be gendered (photo captions), the visitor's frame choice decides it.
 */

export const brand = {
  name: "GradXThon",
  nameAr: "هاكاثون حفل التخرج",
  org: "المجلس الطلابي",
  footer: "هاكاثون حفل التخرج · المجلس الطلابي · KFUPM",
};

export const t = {
  sound: "الصوت",
  registerNow: "سجّل فريقك",
  registerShort: "سجّل الحين",
  closed: "التسجيل مغلق، تابعونا",
  closedSub: "الهاكاثون قريب… ترقّبوا الأخبار",
  scanToRegister: "امسح الكود وسجّل من جوالك",
  orHere: "أو سجّل من هنا",
  sheetTitle: "سجّل من جوالك أسرع",
  sheetBody: "امسح الكود بكاميرا جوالك، وكمّل التسجيل مع فريقك على راحتك.",
  countdownLabel: "باقي على إغلاق التسجيل",
  units: { d: "يوم", h: "ساعة", m: "دقيقة", s: "ثانية" },
  noTeam: "ما عندك فريق؟ كلّم أحد أعضاء المجلس بالبوث 👋",
};

export type FrameId = "male" | "female";

/**
 * KFUPM college colours (official palette). The satin sleeve stripes take the chosen colour.
 * `tint: null` keeps the stripes' original silver (Computing & Mathematics).
 */
export const colleges = [
  { id: "cgs", name: "الدراسات العامة", color: "#3D3C7F", tint: "#3D3C7F" },
  { id: "cpg", name: "البترول وعلوم الأرض", color: "#A31F34", tint: "#A31F34" },
  { id: "cbm", name: "إدارة الأعمال", color: "#004A81", tint: "#004A81" },
  { id: "ccm", name: "الحوسبة والرياضيات", color: "#BFC0C6", tint: null },
  { id: "cdb", name: "التصميم والبيئة العمرانية", color: "#8D5035", tint: "#8D5035" },
  { id: "cep", name: "الهندسة والفيزياء", color: "#F58220", tint: "#F58220" },
  { id: "ccmat", name: "الكيمياء والمواد", color: "#F0BA4F", tint: "#F0BA4F" },
] as const;
export type CollegeId = (typeof colleges)[number]["id"];
export const collegeById = (id: CollegeId | null) => colleges.find((c) => c.id === id) ?? null;
/** Default stripe colour: College of Computing & Mathematics. */
export const DEFAULT_COLLEGE: CollegeId = "ccm";

export const photo = {
  title: "شوف شكلك يوم تخرّجك 🎓",
  consent: "بناخذ لك صورة وحدة بس. ما تنحفظ عندنا: تنحذف تلقائيًا بعد ما تحمّلها أو بعد 10 دقائق.",
  frameLabel: "اختر الإطار",
  frames: {
    male: { name: "خرّيج", sub: "بالبشت والغترة" },
    female: { name: "خرّيجة", sub: "بالعباية والطرحة" },
  } satisfies Record<FrameId, { name: string; sub: string }>,
  collegeLabel: "كليتك (لون الشريط)",
  nameLabel: "اسمك على الصورة (الأول أو الكامل)",
  namePlaceholder: "مثلًا: سارة محمد",
  yearLabel: "سنة تخرّجك المتوقعة",
  years: ["2026", "2027", "2028", "2029", "2030"],
  defaultYear: "2027",
  classOf: (frame: FrameId, y: string) => (frame === "female" ? `خرّيجة سنة ${y}` : `خرّيج سنة ${y}`),
  start: "يلا نصوّر",
  guide: "حط وجهك هنا",
  shutter: "صوّرني",
  smile: "يلا… ابتسامة!",
  back: "رجوع",
  captions: {
    male: "إنت أحلى كخرّيج 🎓",
    female: "إنتِ أحلى كخرّيجة 🎓",
  } satisfies Record<FrameId, string>,
  collegeLine: (name: string) => `كلية ${name}`,
  download: "حمّلها على جوالك",
  retake: "صوّر مرة ثانية",
  remove: "احذف صورتي",
  removed: "انحذفت صورتك ✓",
  uploading: "نجهّز الرابط…",
  scanTitle: "امسح الكود بجوالك",
  scanNote: "الرابط يشتغل مرة وحدة، والصورة تنحذف خلال 10 دقائق.",
  uploadFailed: "الشبكة ضعيفة شوي. جرّب مرة ثانية.",
  afterCta: "الحين دورك: صمّم حفل تخرّجك بالهاكاثون",
  done: "تم",
  camDenied: "ما قدرنا نفتح الكاميرا",
  camDeniedBody: "فعّل الكاميرا من الإعدادات، وإذا احتجت مساعدة كلّم أحد أعضاء المجلس.",
  camRetry: "جرّب مرة ثانية",
};

export const phone = {
  title: "صورتك جاهزة 🎓",
  save: "حفظ الصورة",
  share: "شارك",
  iosHint: "على الآيفون: اضغط مطوّلًا على الصورة واختر «حفظ في الصور».",
  hashtagLead: "نزّلها بستوري وحط الهاشتاق",
  remove: "احذف صورتي الحين",
  removed: "انحذفت صورتك نهائيًا ✓",
  expiresIn: "تنحذف تلقائيًا خلال",
  ctaTitle: "الصورة حلوة… والأحلى إنك تصمّم الحفل بنفسك!",
  ctaBody: "سجّل فريقك بهاكاثون حفل التخرج، وجوائز تصل إلى",
  expired: "انتهت صلاحية الصورة وتم حذفها 🔒",
  expiredSub: "ولا يهمك، تقدر تصوّر مرة ثانية بالبوث.",
  loading: "نحمّل صورتك…",
};

/** Western digits with thousands separators. */
export const fmt = (n: number) => n.toLocaleString("en-US");
