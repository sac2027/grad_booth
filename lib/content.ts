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

export type FrameId = "male" | "female" | "team";

/** KFUPM college colours (official palette). The satin sleeve stripes take the chosen colour. */
export const colleges = [
  { id: "cgs", name: "الدراسات العامة", color: "#3D3C7F" },
  { id: "cpg", name: "البترول وعلوم الأرض", color: "#A31F34" },
  { id: "cbm", name: "إدارة الأعمال", color: "#004A81" },
  { id: "ccm", name: "الحوسبة والرياضيات", color: "#6BBDBE" },
  { id: "cdb", name: "التصميم والبيئة العمرانية", color: "#8D5035" },
  { id: "cep", name: "الهندسة والفيزياء", color: "#F58220" },
  { id: "ccmat", name: "الكيمياء والمواد", color: "#F0BA4F" },
] as const;
export type CollegeId = (typeof colleges)[number]["id"];
export const collegeById = (id: CollegeId | null) => colleges.find((c) => c.id === id) ?? null;

export const photo = {
  title: "شوف شكلك يوم تخرّجك 🎓",
  consent: "بناخذ لك صورة وحدة بس. ما تنحفظ عندنا: تنحذف تلقائيًا بعد ما تحمّلها أو بعد 10 دقائق.",
  frameLabel: "اختر الإطار",
  frames: {
    male: { name: "خرّيج", sub: "بالبشت والغترة" },
    female: { name: "خرّيجة", sub: "بالعباية والطرحة" },
    team: { name: "صورة الفريق", sub: "جيبوا فريقكم كله!" },
  } satisfies Record<FrameId, { name: string; sub: string }>,
  collegeLabel: "كليتك (لون الشريط)",
  noCollege: "بدون",
  nameLabel: { solo: "اسمك الأول (اختياري)", team: "اسم فريقكم (اختياري)" },
  namePlaceholder: { solo: "مثلًا: سارة", team: "مثلًا: فريق الصقور" },
  start: "يلا نصوّر",
  guide: "حط وجهك هنا",
  guideTeam: "كل واحد يحط وجهه بفتحة",
  shutter: "صوّرني",
  shutterTeam: "صوّرونا",
  smile: "يلا… ابتسامة!",
  back: "رجوع",
  captions: {
    male: "إنت أحلى كخرّيج 🎓",
    female: "إنتِ أحلى كخرّيجة 🎓",
    team: "أحلى فريق تخرّج 🎓",
  } satisfies Record<FrameId, string>,
  nameLine: (frame: FrameId, name: string) =>
    frame === "male" ? `الخرّيج ${name}` : frame === "female" ? `الخرّيجة ${name}` : `فريق ${name}`,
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
  camDeniedBody: "فعّل الكاميرا من الإعدادات، أو جرّب الصورة الجماعية لاحقًا. وإذا احتجت مساعدة كلّم أحد أعضاء المجلس.",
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
