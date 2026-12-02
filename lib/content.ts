/**
 * All visitor-facing Arabic copy lives here so the council can review and edit wording in one file.
 * Tone: energetic, light Saudi dialect, gender-neutral wherever Arabic allows it.
 * Where a line must be gendered (photo captions), the visitor's frame choice decides it.
 */
import { config } from "./config";

export const brand = {
  name: "GradXThon",
  nameAr: "هاكاثون حفل التخرج",
  org: "المجلس الطلابي",
  footer: "هاكاثون حفل التخرج · المجلس الطلابي · KFUPM",
};

export const t = {
  home: "الرئيسية",
  back: "رجوع",
  sound: "الصوت",
  registerNow: "سجّل فريقك",
  registerShort: "سجّل الحين",
  closed: "التسجيل مغلق، تابعونا",
  closedSub: "الهاكاثون قريب… ترقّبوا الأخبار",
  scanToRegister: "امسح وسجّل من جوالك",
  orHere: "أو سجّل من هنا",
  sheetTitle: "سجّل من جوالك أسرع",
  sheetBody: "امسح الكود بكاميرا جوالك، وكمّل التسجيل مع فريقك على راحتك.",
  countdownLabel: "باقي على إغلاق التسجيل",
  units: { d: "يوم", h: "ساعة", m: "دقيقة", s: "ثانية" },
  noTeam: "ما عندك فريق؟ كلّم أحد أعضاء المجلس بالبوث 👋",
  teamFinder: "دوّر لك فريق",
};

export const home = {
  headlineA: "لأول مرة في تاريخ KFUPM…",
  headlineB: "حفل التخرج من تصميمك!",
  sub: "هاكاثون بمسارين، تقني واستشاري، وجوائز تصل إلى",
  riyal: "ريال",
  photo: { title: "شوف شكلك يوم تخرّجك", sub: "صورة بروب التخرج، وتاخذها على جوالك", cta: "يلا نصوّر" },
  game: { title: "تحدي القبعة", sub: "30 ثانية… كم قبعة تصيد؟", top: "أعلى نتيجة اليوم", none: "كن أول بطل اليوم" },
  vote: { title: "وش أسوأ شي بحفل التخرج؟", sub: "صوّت بضغطة وحدة" },
  wheel: { title: "دولاب الجوائز", sub: "سجّلوا فريقكم ولفّوا الدولاب", lock: "للفرق المسجّلة" },
  quiz: { title: "محتار بين المسارين؟", sub: "اعرف مسارك بـ3 أسئلة" },
};

export const tracks = {
  tech: { name: "المسار التقني", line: "تبني رحلة الخريج في موقع الحفل", team: "الفريق من 3 إلى 5" },
  consult: { name: "المسار الاستشاري", line: "تحل تحديات المواقف والتجمّع والتنقّل", team: "الفريق من 3 إلى 4" },
};

export const attract = {
  slides: [
    { big: "لأول مرة في تاريخ الجامعة 🎓", small: "هاكاثون يغيّر حفل التخرج" },
    { big: "جوائز تصل إلى", prize: true, small: "ريال سعودي 💰" },
    { big: "ماذا لو كان حفل التخرج من تصميمك؟!", small: "مسار تقني 💻 · مسار استشاري 💡" },
    { big: "باقي على إغلاق التسجيل", countdown: true, small: "جمّع فريقك وسجّل قبل لا يقفل التسجيل" },
  ],
  votesLive: (total: string, leader: string) => `حتى الآن: ${total} صوت، و«${leader}» في الصدارة`,
  votesTitle: "وش أسوأ شي بحفل التخرج؟",
  teams: (n: string) => `${n} فريق سجّلوا… وين فريقك؟`,
  touch: "المس الشاشة وابدأ",
};

export type FrameId = "male" | "female" | "classic" | "team";

export const photo = {
  consentTitle: "صورة تذكارية بروب التخرج",
  consentBody:
    "بناخذ لك صورة وحدة بس، عشان تشوف شكلك يوم التخرج. الصورة ما تنحفظ عندنا: تنحذف تلقائيًا بعد ما تحمّلها أو بعد 10 دقائق.",
  yes: "يلا نصوّر",
  no: "لا، شكرًا",
  chooseTitle: "اختر إطارك",
  frames: {
    male: { name: "خرّيج", sub: "بالمشلح والغترة" },
    female: { name: "خرّيجة", sub: "بالعباية والقبعة" },
    classic: { name: "الكلاسيكي", sub: "روب وقبعة" },
    team: { name: "صورة الفريق", sub: "جيبوا فريقكم كله!" },
  } satisfies Record<FrameId, { name: string; sub: string }>,
  yearLabel: "سنة تخرّجك",
  nameLabel: { solo: "اسمك الأول (اختياري)", team: "اسم فريقكم (اختياري)" },
  namePlaceholder: { solo: "مثلًا: سارة", team: "مثلًا: فريق الصقور" },
  next: "التالي",
  guide: "حط وجهك هنا",
  guideTeam: "كل واحد يحط وجهه بفتحة",
  shutter: "صوّرني",
  shutterTeam: "صوّرونا",
  smile: "يلا… ابتسامة!",
  captions: {
    male: "إنت أحلى كخرّيج 🎓",
    female: "إنتِ أحلى كخرّيجة 🎓",
    classic: "شكلك يجنّن يوم التخرج 🎓",
    team: "أحلى فريق تخرّج 🎓",
  } satisfies Record<FrameId, string>,
  nameLine: (frame: FrameId, name: string) =>
    frame === "male" ? `الخرّيج ${name}` : frame === "female" ? `الخرّيجة ${name}` : frame === "team" ? `فريق ${name}` : name,
  classOf: (y: string) => `دفعة ${y}`,
  download: "حمّلها على جوالك",
  retake: "صوّر مرة ثانية",
  remove: "احذف صورتي",
  removed: "انحذفت صورتك ✓",
  uploading: "نجهّز الرابط…",
  scanTitle: "امسح الكود بجوالك",
  scanNote: "الرابط يشتغل مرة وحدة، والصورة تنحذف خلال 10 دقائق.",
  uploadFailed: "الشبكة ضعيفة شوي. جرّب مرة ثانية.",
  afterCta: "الحين دورك: صمّم حفل تخرّجك بالهاكاثون",
  camDenied: "ما قدرنا نفتح الكاميرا",
  camDeniedBody: "فعّل الكاميرا من الإعدادات، أو جرّب الصورة الجماعية لاحقًا. وإذا احتجت مساعدة كلّم أحد أعضاء المجلس.",
  camRetry: "جرّب مرة ثانية",
};

export const phone = {
  title: "صورتك جاهزة 🎓",
  save: "حفظ الصورة",
  share: "شارك",
  iosHint: "على الآيفون: اضغط مطوّلًا على الصورة واختر «حفظ في الصور».",
  hashtag: (h: string) => `نزّلها بستوري وحط الهاشتاق ${h}`,
  remove: "احذف صورتي الحين",
  removed: "انحذفت صورتك نهائيًا ✓",
  expiresIn: "تنحذف تلقائيًا خلال",
  ctaTitle: "الصورة حلوة… والأحلى إنك تصمّم الحفل بنفسك!",
  ctaBody: "سجّل فريقك بهاكاثون حفل التخرج، وجوائز تصل إلى",
  expired: "انتهت صلاحية الصورة وتم حذفها 🔒",
  expiredSub: "ولا يهمك، تقدر تصوّر مرة ثانية بالبوث.",
  loading: "نحمّل صورتك…",
};

export const game = {
  title: "تحدي القبعة",
  howto: "اسحب الخرّيج وصِد القبعات، وابعد عن الزحمة والانتظار والتعليمات الطويلة!",
  legend: { cap: "+1", gold: "+5", bad: "تخسر قلب" },
  start: "ابدأ",
  time: "الوقت",
  score: "النقاط",
  combo: (n: number) => `كومبو ×${n}`,
  hits: { car: "زحمة!", wait: "انتظار!", doc: "20 صفحة!" },
  overTime: "خلص الوقت!",
  overLives: "خلصت القلوب!",
  yourScore: "نتيجتك",
  rank: (n: number) => `ترتيبك اليوم: ${n}`,
  top10: "دخلت توب 10 اليوم! اكتب اسمك",
  namePh: "اسمك (12 حرف بالكثير)",
  badName: "اختر اسم ثاني 🙏",
  saveName: "احفظ اسمي",
  saved: "انحفظ! شوف اسمك باللوحة",
  champPrize: "بطل اليوم ياخذ جائزة! 🏆 تُعلن نهاية البوث",
  cta: "مهاراتك هنا حلوة… ورّنا إياها بالهاكاثون",
  again: "العب مرة ثانية",
  board: "أبطال اليوم",
  champ: "بطل اليوم",
  allTime: "الأفضل على الإطلاق",
  empty: "ما فيه أحد للحين… كن أول بطل!",
  offline: "النتيجة انحفظت على الجهاز، وبتنرفع أول ما ترجع الشبكة.",
};

export type VoteId = "parking" | "wait54" | "instructions" | "gates" | "family" | "exit";
export type TrackKey = "consult" | "tech" | "both";

export const vote = {
  title: "وش أسوأ شي بحفل التخرج؟",
  sub: "صوتك يحدد وش نحل بالهاكاثون",
  options: [
    { id: "parking", label: "المواقف والزحمة", short: "المواقف", track: "consult" },
    { id: "wait54", label: "الانتظار الطويل في مبنى 54", short: "الانتظار", track: "consult" },
    { id: "instructions", label: "التعليمات الطويلة اللي ما تلقى فيها اللي يخصك", short: "التعليمات", track: "tech" },
    { id: "gates", label: "وين أدخل؟ البوابات والمسارات", short: "البوابات", track: "tech" },
    { id: "family", label: "تنظيم دخول الأهل والضيوف", short: "دخول الأهل", track: "consult" },
    { id: "exit", label: "الخروج بعد الحفل", short: "الخروج", track: "both" },
  ] as { id: VoteId; label: string; short: string; track: TrackKey }[],
  total: (n: string) => `${n} صوت`,
  already: "صوّتت قبل! هذي النتائج للحين",
  payoff: {
    consult: "هذا بالضبط تحدي المسار الاستشاري 💡",
    tech: "هذا اللي يبنيه المسار التقني 💻",
    both: "هذا تحدي للمسارين: التقني والاستشاري 💡💻",
  } satisfies Record<TrackKey, string>,
  closing: "من صوتك، نطوّر تجربة تخرجك. سجّل فريقك",
  yourPick: "اخترت",
};

export const wheel = {
  title: "دولاب الجوائز",
  locked: "الدولاب للفرق اللي سجّلت اليوم 🔒",
  lockedSub: "سجّلوا من الباركود، ووروا رسالة التأكيد لأحد أعضاء المجلس.",
  staff: "للمنظّمين",
  pinTitle: "رمز المنظّم",
  pinWrong: "الرمز غلط",
  pinLimited: "محاولات كثيرة. انتظر دقيقة.",
  ready: "جاهزين؟ لفّوا الدولاب!",
  spin: "لِف!",
  spinning: "يلف…",
  won: "مبروك! 🎉 جايزتكم",
  handover: "وروا هذي الشاشة لعضو المجلس واستلموا هديتكم.",
  luck: "وبالتوفيق بالهاكاثون… الجائزة الكبرى تنتظركم",
  out: (prize: string) => `خلصت الهدايا لليوم… بس الجائزة الكبرى (${prize}) لسا موجودة 😉`,
  offline: "الدولاب يحتاج إنترنت. كلّموا أحد أعضاء المجلس.",
  cancel: "إلغاء",
  done: "تم",
};

export const quiz = {
  title: "وش مسارك؟",
  sub: "3 أسئلة سريعة ونقول لك",
  questions: [
    {
      q: "لو شفت مشكلة بحفل التخرج، وش أول شي تسويه؟",
      a: [
        { text: "أفتح لابتوبي وأبني لها حل", track: "tech" },
        { text: "أرسم خطة وأوزّع المهام", track: "consult" },
      ],
    },
    {
      q: "وش يحمّسك أكثر؟",
      a: [
        { text: "موقع يستخدمه آلاف الخريجين", track: "tech" },
        { text: "أنظّم دخول آلاف الناس بدون زحمة", track: "consult" },
      ],
    },
    {
      q: "فريقك يحتاجك في…",
      a: [
        { text: "التصميم والبرمجة", track: "tech" },
        { text: "التحليل والعرض والإقناع", track: "consult" },
      ],
    },
  ] as { q: string; a: { text: string; track: "tech" | "consult" }[] }[],
  result: "مسارك هو",
  both: "وإذا فريقك فيه الاثنين؟ أحسن وأحسن!",
  again: "أعيد",
};

/** Western digits with thousands separators, kept LTR inside RTL text. */
export const fmt = (n: number) => n.toLocaleString("en-US");
export const prizeText = () => config.prize;
