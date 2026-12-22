import type { Department, District, PrismaClient, User } from "@prisma/client";

/**
 * The first monthly theme, collaboration between units, scheduled for the
 * month the seed runs in so it is always visible locally. See
 * docs/planning/monthly-theme-collaboration.md.
 *
 * Unit cards describe what the real units do in general terms; the people,
 * the stories and the thank-yous are fictional, like everything else here.
 */
export const UNIT_CARDS: Record<string, { aboutHe: string; askAboutHe: string[]; contactEmail?: string }> = {
  finance: { aboutHe: "מנהל את התקציב השוטף של המשרד, התשלומים לספקים והדיווח הכספי.", askAboutHe: ["תשלום לספק", "החזר הוצאות", "התחייבות תקציבית"] },
  digital: { aboutHe: "מפתח ומתחזק את המערכות הדיגיטליות של המשרד, כולל הבית הדיגיטלי.", askAboutHe: ["הרשאות למערכת", "תקלה במחשב", "פיתוח טופס דיגיטלי"], contactEmail: "digital@moch.gov.il" },
  budget: { aboutHe: "מתכנן ומקצה את תקציבי הפיתוח לפרויקטי דיור ולתשתיות ברשויות.", askAboutHe: ["תקציב פרויקט", "הסכמי גג", "העברה לרשות מקומית"] },
  assets: { aboutHe: "מנהל את נכסי המשרד ואת הקשר עם החברות הממשלתיות לדיור.", askAboutHe: ["נכסי המשרד", "עמידר וחלמיש"] },
  contractors: { aboutHe: "רושם ומפקח על קבלנים לעבודות הנדסה בנאיות בישראל.", askAboutHe: ["סיווג קבלן", "רישום קבלן", "תלונה על קבלן"] },
  marketing: { aboutHe: "משווק קרקעות ודירות בתוכניות הדיור הממשלתיות, כולל דירה בהנחה.", askAboutHe: ["הגרלות דירה בהנחה", "שיווק קרקע", "מחיר למשתכן"] },
  planning: { aboutHe: "מוביל את תכנון שכונות המגורים החדשות מול מוסדות התכנון.", askAboutHe: ["תוכנית מתאר", "ועדה מחוזית", "תכנון שכונה"] },
  "buyer-protection": { aboutHe: "מגן על רוכשי דירות מול יזמים וקבלנים, ומטפל בפניות הציבור.", askAboutHe: ["חוק המכר", "ערבות חוק מכר", "פניית רוכש"] },
  minorities: { aboutHe: "מקדם תכנון ודיור ביישובי החברה הערבית, הדרוזית והבדואית.", askAboutHe: ["דיור ביישובי מיעוטים", "תוכניות ממשלתיות ייעודיות"] },
  economics: { aboutHe: "מנתח את שוק הדיור ומספק נתונים ותחזיות לקבלת החלטות.", askAboutHe: ["נתוני שוק הדיור", "מחירי דירות", "ניתוח כלכלי לפרויקט"] },
  procurement: { aboutHe: "אחראי על רכש, מכרזים, לוגיסטיקה ומשאבי אנוש במשרד.", askAboutHe: ["מכרז", "הזמנת רכש", "קליטת עובד"] },
  "housing-aid": { aboutHe: "מעניק סיוע בשכר דירה, דיור ציבורי ומשכנתאות לזכאים.", askAboutHe: ["זכאות לסיוע", "דיור ציבורי", "משכנתא לזכאים"] },
  rural: { aboutHe: "מלווה את ההתיישבות הכפרית: מושבים, קיבוצים והרחבות.", askAboutHe: ["הרחבת יישוב", "בנייה כפרית"] },
  legal: { aboutHe: "מייעצת משפטית לכל יחידות המשרד, מנסחת הסכמים ומייצגת בהליכים.", askAboutHe: ["חוות דעת משפטית", "נוסח הסכם", "מכרז — היבט משפטי"], contactEmail: "legal@moch.gov.il" },
};

export const DISTRICT_CARDS: Record<string, { aboutHe: string; askAboutHe: string[] }> = {
  NORTH: { aboutHe: "מלווה פרויקטי דיור ותכנון בגליל, בעמקים וברמת הגולן.", askAboutHe: ["פרויקטים בצפון", "רשויות בגליל"] },
  HAIFA: { aboutHe: "מוביל את ההתחדשות העירונית והפיקוח על הבנייה במרחב חיפה והקריות.", askAboutHe: ["התחדשות עירונית בחיפה", "פיקוח בנייה"] },
  CENTER: { aboutHe: "מטפל במתחמי דיור גדולים במרכז הארץ ובשרון.", askAboutHe: ["מתחם הרכבת לוד", "פרויקטים במרכז"] },
  JERUSALEM: { aboutHe: "מלווה תכנון, פינוי-בינוי ושיווק בירושלים ובסביבתה.", askAboutHe: ["פינוי-בינוי בירושלים", "שיווק בירושלים"] },
  SOUTH: { aboutHe: "מוביל את פיתוח השכונות החדשות בנגב ובערי הדרום.", askAboutHe: ["שכונות בנגב", "אכלוס בדרום"] },
};

export const THEME_TAG = "יחד-בונים";

/** The theme row, minus its month and window (always the current Jerusalem month). */
export const THEME = {
  slug: "collaboration",
  status: "SCHEDULED" as const,
  nameHe: "יחד בונים",
  nameEn: "Building Together",
  taglineHe: "שיתוף פעולה בין היחידות של המשרד",
  taglineEn: "Collaboration between the Ministry's units",
  accent: "brand" as const,
  icon: "users" as const,
  tagSlug: THEME_TAG,
  surfaces: ["header", "login", "home", "feed", "services", "myWorld", "profile"] as ("header" | "login" | "home" | "feed" | "services" | "myWorld" | "profile")[],
  goalTarget: 120,
  goalRewardHe: "בוקר משותף לכל היחידות בסוף החודש",
};

/** A few people who chose to say what they can help with. נועה (employee@) has not — her profile shows the empty, inviting state. */
export const THEME_HELPERS: [email: string, topics: string[]][] = [
  ["haifa.employee@moch.gov.il", ["פיקוח בנייה", "בטיחות באתר"]],
  ["jerusalem.employee@moch.gov.il", ["תוכנית מתאר", "פינוי-בינוי"]],
  ["manager@moch.gov.il", ["ועדה מחוזית", "תכנון שכונה"]],
  ["editor@moch.gov.il", ["כתיבה נגישה", "פרסום בבית הדיגיטלי"]],
  ["hr@moch.gov.il", ["קליטת עובד", "מנטורינג"]],
  ["admin@moch.gov.il", ["הרשאות למערכת", "אקסל"]],
];
export const HELPER_TOPICS = ["מכרזים", "נתוני שוק", "חוק המכר", "אקסל", "שיווק קרקע", "דיור ציבורי", "תקציב פרויקט", "GIS ומיפוי"];

export interface ThemeStory {
  channel: "success-stories" | "districts" | "innovation";
  title: string;
  body: string;
  authorEmail: string;
  district?: string;
  daysAgo: number;
  departments: string[];
  districts: string[];
  image?: string;
  alt?: string;
}

export const THEME_STORIES: ThemeStory[] = [
  {
    channel: "success-stories",
    title: "חיפה והלשכה המשפטית: היתר לקריית אליעזר בשלושה שבועות במקום שלושה חודשים",
    body:
      "צוות הפיקוח במחוז חיפה והלשכה המשפטית ישבו יחד על כל ההסכמים של שלב ב' בקריית אליעזר, במקום להעביר אותם הלוך ושוב בדואר. " +
      "שלוש פגישות עבודה, מסמך אחד משותף, ושאלה פתוחה אחת שנסגרה בטלפון. ההיתר יצא בתוך שלושה שבועות.",
    authorEmail: "haifa.manager@moch.gov.il", district: "HAIFA", daysAgo: 1,
    departments: ["legal"], districts: ["HAIFA"],
    image: "https://images.unsplash.com/photo-1521791136064-7986c2920216?w=1200&q=80",
    alt: "שני אנשים לוחצים ידיים מעל שולחן עבודה",
  },
  {
    channel: "districts",
    title: "דרום ומינהל הסיוע בדיור: עמדת שירות אחת לתושבי נווה מדבר",
    body:
      "במקום שתושב יפנה פעם למחוז ופעם למינהל הסיוע, הוקמה בבאר שבע עמדה משותפת פעם בשבוע. נציג משני הצדדים יושב באותו חדר, " +
      "ופנייה שהייתה לוקחת שבועיים נסגרת לרוב באותו יום.",
    authorEmail: "editor@moch.gov.il", district: "SOUTH", daysAgo: 2,
    departments: ["housing-aid"], districts: ["SOUTH"],
  },
  {
    channel: "success-stories",
    title: "כלכלה ושיווק: לוח נתונים משותף לקביעת מחירי מטרה",
    body:
      "אגף ניתוח כלכלי ואגף השיווק בנו יחד לוח אחד שמציג את נתוני השוק לצד תוצאות ההגרלות. " +
      "צוותי השיווק במחוזות כבר משתמשים בו לפני כל הגרלה, והשאלות שהיו מגיעות במייל ירדו בחצי.",
    authorEmail: "editor@moch.gov.il", daysAgo: 3,
    departments: ["economics", "marketing"], districts: [],
  },
  {
    channel: "innovation",
    title: "טופס דיגיטלי אחד במקום ארבעה: אגף הדיגיטל ומינהל הסיוע",
    body:
      "ארבעה טפסי נייר לבקשת סיוע בשכר דירה הפכו לטופס דיגיטלי אחד. אגף הטכנולוגיות בנה, מינהל הסיוע הגדיר את השדות, והלשכה המשפטית אישרה את הנוסח.",
    authorEmail: "editor@moch.gov.il", daysAgo: 4,
    departments: ["digital", "housing-aid", "legal"], districts: [],
  },
];

/** Two joint sessions: hosted by more than one unit. */
export const JOINT_EVENT = {
  title: "בוקר היכרות: תכנון, משפטית ומחוזות",
  body: "שעתיים של היכרות בין צוותי התכנון במטה, הלשכה המשפטית ורכזי התכנון במחוזות. כל יחידה מציגה במה היא יכולה לעזור, ומה היא צריכה מהאחרות.",
  inDays: 3,
  location: "בית המשרד, ירושלים — אולם 3",
  imageUrl: photo("1556761175-5973dc0f32e7"),
  capacity: 80,
  departments: ["planning", "legal"],
  districts: ["HAIFA", "JERUSALEM"],
};
export const JOINT_TRAINING = {
  title: "סדנה משותפת: לעבוד עם נתונים בין יחידות",
  body: "אגף ניתוח כלכלי ואגף הדיגיטל מלמדים יחד איך מושכים נתונים מהמערכות, ואיך משתפים אותם עם יחידה אחרת בלי לשלוח קבצים.",
  inDays: 6,
  capacity: 50,
  departments: ["economics", "digital"],
  districts: [] as string[],
};

/** Thank-yous that crossed a unit line, each with its giver. */
export const THEME_THANKS: [giver: string, recipient: string, badge: "BRIDGE_BUILDER" | "KNOWLEDGE_SHARER" | "COMMUNITY_CONTRIBUTOR", reason: string, daysAgo: number][] = [
  ["haifa.employee@moch.gov.il", "editor@moch.gov.il", "BRIDGE_BUILDER", "עזרה לנו לנסח את העדכון לתושבים כך שכולם הבינו אותו בפעם הראשונה", 1],
  ["jerusalem.employee@moch.gov.il", "manager@moch.gov.il", "KNOWLEDGE_SHARER", "הסביר לצוות שלנו את כל שלבי הוועדה המחוזית לפני הדיון החשוב", 2],
  ["hr@moch.gov.il", "haifa.manager@moch.gov.il", "BRIDGE_BUILDER", "פתח את הדלת לחניכים מהמטה להתלוות לסיורי הפיקוח במחוז", 3],
  ["admin@moch.gov.il", "jerusalem.employee@moch.gov.il", "COMMUNITY_CONTRIBUTOR", "נתנה משוב מפורט על הטופס החדש שחסך לנו שבוע של תיקונים", 4],
];

/** One unit per week, in order from the first week of the month. */
export const THEME_SPOTLIGHTS: { department?: string; district?: string; noteHe: string }[] = [
  { department: "legal", noteHe: "שאלה משפטית קטנה? עדיף לשאול מוקדם, בטלפון, מאשר לחכות לחוות דעת מלאה." },
  { district: "SOUTH", noteHe: "המחוז מארח השבוע עמדת שירות משותפת עם מינהל הסיוע בדיור." },
  { department: "economics", noteHe: "צריכים נתון על שוק הדיור לפני ישיבה? כתבו לנו, ונחזור עם מספר אחד ברור." },
  { department: "planning", noteHe: "רכזי התכנון במטה ובמחוזות נפגשים השבוע — בואו להכיר." },
  { department: "housing-aid", noteHe: "מה קורה לבקשת סיוע אחרי שהיא נשלחת, ואיך אפשר לעזור לתושב לעקוב." },
];

/** Projects (by order) that more than one unit works on. */
export const PROJECT_PARTNERS: Record<number, string[]> = {
  0: ["planning", "legal"],
  2: ["planning", "marketing", "budget"],
  3: ["planning", "housing-aid"],
};

/** The month's window: Jerusalem midnight on the 1st to Jerusalem midnight on the next 1st. */
export function themeWindow(now = new Date()) {
  const month = jerusalemMonth(now);
  const [year, monthIndex] = month.split("-").map(Number) as [number, number];
  const next = monthIndex === 12 ? `${year + 1}-01` : `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
  return { month, startsAt: jerusalemMidnightOf(`${month}-01`), endsAt: jerusalemMidnightOf(`${next}-01`) };
}

/** The Sundays (YYYY-MM-DD) the spotlights fall on: one per week of the month. */
export function spotlightWeeks(startsAt: Date, endsAt: Date): string[] {
  const out: string[] = [];
  let week = startOfWeek(new Date(startsAt.getTime() + 12 * 3_600_000));
  while (week < endsAt && out.length < THEME_SPOTLIGHTS.length) {
    out.push(`${week.getFullYear()}-${String(week.getMonth() + 1).padStart(2, "0")}-${String(week.getDate()).padStart(2, "0")}`);
    week = new Date(week.getTime() + 7 * 86_400_000);
  }
  return out;
}

export interface ThemeSeedArgs {
  users: User[];
  districts: District[];
  departments: Department[];
  channels: { id: string; slug: string }[];
}

export async function seedCollaborationTheme(prisma: PrismaClient, { users, districts, departments, channels }: ThemeSeedArgs) {
  const must = <T>(value: T | undefined, what: string): T => {
    if (value === undefined) throw new Error(`Theme seed: ${what} not found`);
    return value;
  };
  const dept = (slug: string) => must(departments.find((d) => d.slug === slug), `department ${slug}`);
  const district = (code: string) => must(districts.find((d) => d.code === code), `district ${code}`);
  const channel = (slug: string) => must(channels.find((c) => c.slug === slug), `channel ${slug}`).id;
  const user = (email: string) => must(users.find((u) => u.email === email), `user ${email}`);

  // Unit cards for the directory.
  for (const [slug, card] of Object.entries(UNIT_CARDS)) {
    await prisma.department.update({ where: { id: dept(slug).id }, data: card });
  }
  for (const [code, card] of Object.entries(DISTRICT_CARDS)) {
    await prisma.district.update({ where: { id: district(code).id }, data: card });
  }

  for (const [email, askMeAbout] of THEME_HELPERS) {
    await prisma.user.update({ where: { id: user(email).id }, data: { askMeAbout } });
  }
  const others = users.filter((u) => !u.email.endsWith("@moch.gov.il") || u.email.startsWith("user"));
  for (const [index, person] of others.slice(0, 16).entries()) {
    await prisma.user.update({
      where: { id: person.id },
      data: { askMeAbout: [HELPER_TOPICS[index % HELPER_TOPICS.length]!, HELPER_TOPICS[(index + 3) % HELPER_TOPICS.length]!] },
    });
  }

  const projects = await prisma.project.findMany({ orderBy: { order: "asc" } });
  for (const [index, project] of projects.entries()) {
    const partners = PROJECT_PARTNERS[index];
    if (!partners) continue;
    await prisma.project.update({ where: { id: project.id }, data: { partnerDepartmentIds: partners.map((slug) => dept(slug).id) } });
  }

  const tag = await prisma.tag.upsert({ where: { slug: THEME_TAG }, update: {}, create: { slug: THEME_TAG, label: THEME.nameHe } });
  const storyIds: string[] = [];
  for (const story of THEME_STORIES) {
    const created = await prisma.contentItem.create({
      data: {
        kind: "FEED_POST", status: "PUBLISHED",
        title: story.title, body: story.body,
        authorId: user(story.authorEmail).id,
        districtId: story.district ? district(story.district).id : null,
        publishedAt: daysAgo(story.daysAgo),
        partnerDepartmentIds: story.departments.map((slug) => dept(slug).id),
        partnerDistrictIds: story.districts.map((code) => district(code).id),
        feedPost: { create: { channelId: channel(story.channel) } },
        tags: { connect: [{ id: tag.id }] },
        ...(story.image
          ? { media: { create: [{ kind: "IMAGE" as const, url: story.image, alt: story.alt ?? null, order: 0 }] } }
          : {}),
      },
    });
    storyIds.push(created.id);
  }

  const hr = user("hr@moch.gov.il");
  await prisma.contentItem.create({
    data: {
      kind: "EVENT", status: "PUBLISHED",
      title: JOINT_EVENT.title, body: JOINT_EVENT.body,
      authorId: hr.id, publishedAt: daysAgo(2),
      partnerDepartmentIds: JOINT_EVENT.departments.map((slug) => dept(slug).id),
      partnerDistrictIds: JOINT_EVENT.districts.map((code) => district(code).id),
      tags: { connect: [{ id: tag.id }] },
      event: { create: { startsAt: daysFromNow(JOINT_EVENT.inDays), endsAt: daysFromNow(JOINT_EVENT.inDays), location: JOINT_EVENT.location, isOnline: false, imageUrl: JOINT_EVENT.imageUrl, capacity: JOINT_EVENT.capacity } },
    },
  });
  await prisma.contentItem.create({
    data: {
      kind: "TRAINING", status: "PUBLISHED",
      title: JOINT_TRAINING.title, body: JOINT_TRAINING.body,
      authorId: hr.id, publishedAt: daysAgo(1),
      partnerDepartmentIds: JOINT_TRAINING.departments.map((slug) => dept(slug).id),
      tags: { connect: [{ id: tag.id }] },
      training: { create: { startsAt: daysFromNow(JOINT_TRAINING.inDays), format: "ONLINE", capacity: JOINT_TRAINING.capacity } },
    },
  });

  for (const [giverEmail, recipientEmail, badge, reason, ago] of THEME_THANKS) {
    const giver = user(giverEmail);
    const recipient = user(recipientEmail);
    const crossUnit =
      giver.departmentId !== recipient.departmentId ||
      giver.districtId !== recipient.districtId ||
      giver.organizationId !== recipient.organizationId;
    await prisma.recognition.create({
      data: { giverId: giver.id, recipientId: recipient.id, badge, reason, awardedAt: daysAgo(ago), crossUnit },
    });
  }

  // Some colleagues read the stories, so the shared mosaic starts with real tiles. נועה has not — her first read is hers to make.
  const readers = users.filter((u) => u.email !== "employee@moch.gov.il").slice(0, 24);
  for (const [index, reader] of readers.entries()) {
    const storyId = storyIds[index % storyIds.length]!;
    await prisma.contentRead.create({ data: { userId: reader.id, contentItemId: storyId, readAt: daysAgo(index % 3) } });
  }

  const { month, startsAt, endsAt } = themeWindow();
  const theme = await prisma.monthlyTheme.create({ data: { ...THEME, month, startsAt, endsAt } });
  for (const [index, weekOf] of spotlightWeeks(startsAt, endsAt).entries()) {
    const unit = THEME_SPOTLIGHTS[index]!;
    await prisma.monthlyThemeSpotlight.create({
      data: {
        themeId: theme.id,
        weekOf: new Date(`${weekOf}T00:00:00.000Z`),
        noteHe: unit.noteHe,
        ...(unit.department ? { departmentId: dept(unit.department).id } : { districtId: district(unit.district!).id }),
      },
    });
  }
}

/** 00:00 in Jerusalem on `day`, as an instant — the same rule as apps/api/src/theme/theme-window.ts. */
function jerusalemMidnightOf(day: string): Date {
  const offset = (instant: Date) => {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Jerusalem", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    }).formatToParts(instant);
    const get = (type: string) => Number(parts.find((part) => part.type === type)!.value);
    return (Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute")) - instant.getTime()) / 60_000;
  };
  const [y, m, d] = day.split("-").map(Number);
  const guess = new Date(Date.UTC(y!, m! - 1, d!));
  const first = new Date(guess.getTime() - offset(guess) * 60_000);
  return new Date(guess.getTime() - offset(first) * 60_000);
}

function daysAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function daysFromNow(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

function photo(id: string): string {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=70`;
}

export function jerusalemMonth(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit" }).format(date);
}

function startOfWeek(date: Date): Date {
  const result = new Date(date);
  // The Israeli work week starts on Sunday.
  result.setDate(result.getDate() - result.getDay());
  result.setHours(0, 0, 0, 0);
  return result;
}
