/**
 * Demo data for the Employee Experience Platform.
 *
 * The organizational structure is real: five districts, the senior divisions,
 * the administrations, and the subordinate bodies as separate legal entities.
 *
 * The people are not. Every employee here is a fictional persona, and the
 * Director-General's message is published by "לשכת המנכ״ל" rather than by a
 * named individual — we do not put invented words in a real official's mouth.
 */
import { PrismaClient, type District, type Department, type Organization, type User } from "@prisma/client";
import * as argon2 from "argon2";

const prisma = new PrismaClient();

/** Every demo account shares this password. Dev only — obviously. */
const DEMO_PASSWORD = "Moch2026!";

/**
 * Colors are CSS custom properties, not hexes. A district chip is colored text
 * on a tint of itself, and a single hex cannot clear WCAG contrast on both a
 * white card and a dark one — so the theme resolves the color, not the seed.
 */
const DISTRICT_SEED = [
  { code: "NORTH", nameHe: "מחוז צפון", nameEn: "North District", color: "var(--district-north)" },
  { code: "HAIFA", nameHe: "מחוז חיפה", nameEn: "Haifa District", color: "var(--district-haifa)" },
  { code: "CENTER", nameHe: "מחוז מרכז", nameEn: "Center District", color: "var(--district-center)" },
  { code: "JERUSALEM", nameHe: "מחוז ירושלים", nameEn: "Jerusalem District", color: "var(--district-jerusalem)" },
  { code: "SOUTH", nameHe: "מחוז דרום", nameEn: "South District", color: "var(--district-south)" },
] as const;

const DEPARTMENT_SEED = [
  { slug: "finance", kind: "SENIOR_DIVISION", nameHe: "אגף בכיר כספים", nameEn: "Finance" },
  { slug: "digital", kind: "SENIOR_DIVISION", nameHe: "אגף בכיר טכנולוגיות דיגיטליות ומידע", nameEn: "Digital Technologies and Information" },
  { slug: "budget", kind: "SENIOR_DIVISION", nameHe: "אגף בכיר מימון ותקציבים", nameEn: "Funding and Budgets" },
  { slug: "assets", kind: "SENIOR_DIVISION", nameHe: "אגף בכיר נכסים וחברות", nameEn: "Assets and Companies" },
  { slug: "contractors", kind: "SENIOR_DIVISION", nameHe: "אגף בכיר רשם הקבלנים", nameEn: "Registrar of Contractors" },
  { slug: "marketing", kind: "SENIOR_DIVISION", nameHe: "אגף בכיר שיווק", nameEn: "Marketing" },
  { slug: "planning", kind: "SENIOR_DIVISION", nameHe: "אגף בכיר תכנון", nameEn: "Planning" },
  { slug: "buyer-protection", kind: "SENIOR_DIVISION", nameHe: "אגף הגנה על רוכשי דירות", nameEn: "Apartment Buyer Protection" },
  { slug: "minorities", kind: "SENIOR_DIVISION", nameHe: "אגף מיעוטים", nameEn: "Minorities" },
  { slug: "economics", kind: "SENIOR_DIVISION", nameHe: "אגף ניתוח כלכלי", nameEn: "Economic Analysis" },
  { slug: "procurement", kind: "SENIOR_DIVISION", nameHe: "אגף רכש, נכסים ולוגיסטיקה", nameEn: "Procurement and Logistics" },
  { slug: "housing-aid", kind: "ADMINISTRATION", nameHe: "מינהל לסיוע בדיור", nameEn: "Housing Assistance Administration" },
  { slug: "rural", kind: "ADMINISTRATION", nameHe: "מינהל ענייני הכפר", nameEn: "Rural Affairs Administration" },
  { slug: "legal", kind: "BUREAU", nameHe: "הלשכה המשפטית", nameEn: "Legal Bureau" },
] as const;

/**
 * Subordinate bodies are Organizations, not Departments — separate legal
 * entities whose staff may eventually need scoped access.
 */
const ORGANIZATION_SEED = [
  { slug: "moch", nameHe: "משרד הבינוי והשיכון", nameEn: "Ministry of Construction and Housing", isMinistry: true },
  { slug: "rmi", nameHe: "רשות מקרקעי ישראל", nameEn: "Israel Land Authority", isMinistry: false },
  { slug: "amidar", nameHe: "עמידר", nameEn: "Amidar", isMinistry: false },
  { slug: "halamish", nameHe: "חלמיש", nameEn: "Halamish", isMinistry: false },
  { slug: "urban-renewal", nameHe: "הרשות להתחדשות עירונית", nameEn: "Urban Renewal Authority", isMinistry: false },
  { slug: "mapi", nameHe: "המרכז למיפוי ישראל", nameEn: "Survey of Israel", isMinistry: false },
  { slug: "dira-lehaskir", nameHe: "דירה להשכיר", nameEn: "Dira Lehaskir", isMinistry: false },
] as const;

const CHANNEL_SEED = [
  { slug: "organization", nameHe: "הארגון", nameEn: "Organization", descriptionHe: "הודעות רשמיות מהנהלת המשרד", descriptionEn: "Official Ministry announcements", icon: "landmark", color: "var(--brand-blue)", isMandatory: true, order: 0 },
  { slug: "districts", nameHe: "מחוזות", nameEn: "Districts", descriptionHe: "מה קורה בשטח, מכל חמשת המחוזות", descriptionEn: "From all five districts", icon: "map", color: "var(--accent-teal)", isMandatory: false, order: 1 },
  { slug: "projects", nameHe: "פרויקטים", nameEn: "Projects", descriptionHe: "עדכוני בנייה, שיווק ואכלוס", descriptionEn: "Construction and marketing updates", icon: "building", color: "var(--accent-red)", isMandatory: false, order: 2 },
  { slug: "people", nameHe: "אנשים", nameEn: "People", descriptionHe: "עובדים חדשים, מינויים ופרידות", descriptionEn: "New joiners and appointments", icon: "users", color: "var(--accent-green)", isMandatory: false, order: 3 },
  { slug: "leadership", nameHe: "הנהלה", nameEn: "Leadership", descriptionHe: "מסרים מההנהלה הבכירה", descriptionEn: "Messages from senior leadership", icon: "megaphone", color: "var(--brand-navy)", isMandatory: false, order: 4 },
  { slug: "innovation", nameHe: "חדשנות", nameEn: "Innovation", descriptionHe: "יוזמות, ניסויים וכלים חדשים", descriptionEn: "Initiatives and new tools", icon: "lightbulb", color: "var(--accent-violet)", isMandatory: false, order: 5 },
  { slug: "learning", nameHe: "למידה", nameEn: "Learning", descriptionHe: "הדרכות, קורסים והשתלמויות", descriptionEn: "Training and courses", icon: "book", color: "var(--accent-amber)", isMandatory: false, order: 6 },
  { slug: "career", nameHe: "קריירה", nameEn: "Career", descriptionHe: "משרות פנימיות והזדמנויות קידום", descriptionEn: "Internal roles and opportunities", icon: "briefcase", color: "var(--accent-blue)", isMandatory: false, order: 7 },
  { slug: "videos", nameHe: "וידאו", nameEn: "Videos", descriptionHe: "סרטונים מהמשרד ומהשטח", descriptionEn: "Videos from the Ministry", icon: "play", color: "var(--accent-red)", isMandatory: false, order: 8 },
  { slug: "success-stories", nameHe: "סיפורי הצלחה", nameEn: "Success Stories", descriptionHe: "מה עבד, ולמה", descriptionEn: "What worked, and why", icon: "award", color: "var(--accent-green)", isMandatory: false, order: 9 },
] as const;

const HOME_SECTIONS = [
  { type: "GREETING", order: 0 },
  // Returns nothing — and is dropped — while no monthly theme is live.
  { type: "MONTHLY_THEME", order: 1 },
  { type: "CEO_MESSAGE", order: 2 },
  { type: "EMERGENCY", order: 3 },
  { type: "ANNOUNCEMENTS", order: 4 },
  { type: "WEEKLY_SUMMARY", order: 5 },
  { type: "KEY_NUMBERS", order: 6 },
  { type: "EVENTS", order: 7 },
  { type: "PROJECTS", order: 8 },
  { type: "VIDEO_OF_WEEK", order: 9 },
  { type: "TRAININGS", order: 10 },
  { type: "CAREERS", order: 11 },
  { type: "BIRTHDAYS", order: 12 },
  { type: "RECOGNITION", order: 13 },
] as const;

const FIRST_NAMES = [
  "נועה", "איתי", "שירה", "יונתן", "מאיה", "עומר", "תמר", "אורי", "ליאת", "רועי",
  "הדס", "אמיר", "יעל", "דניאל", "מיכל", "אלון", "רותם", "גיא", "אביגיל", "נדב",
  "סיון", "ערן", "טל", "אסף", "הילה", "בועז", "ענת", "יובל", "שני", "רן",
  "לינוי", "אדם", "מור", "עידו", "כרמל", "נטע", "יפעת", "משה", "אורית", "סאמר",
  "רים", "חוסאם", "לילך", "ציון", "אביב", "דנה", "ניר", "שקד", "עמית", "גלית",
];

const LAST_NAMES = [
  "כהן", "לוי", "מזרחי", "פרץ", "ביטון", "אברהם", "פרידמן", "שפירא", "אזולאי", "דהן",
  "בר-און", "גולן", "נחמיאס", "אלמוג", "שרון", "רוזן", "טל", "חדד", "אוחיון", "ברקת",
  "סלים", "חורי", "מנסור", "עבאס", "שמעוני", "וייס", "קפלן", "אדרי", "ניסים", "בן-דוד",
];

const TITLES = [
  "רכז/ת תכנון", "מנהל/ת פרויקט", "כלכלן/ית", "יועץ/ת משפטי/ת", "מפקח/ת בנייה",
  "רכז/ת שיווק", "אנליסט/ית נתונים", "מנהל/ת מערכות מידע", "רפרנט/ית תקציב",
  "עובד/ת סוציאלי/ת בדיור", "מהנדס/ת", "רכז/ת הדרכה", "מבקר/ת פנים", "דובר/ת",
];

async function main() {
  console.log("Resetting demo data…");
  await resetAll();

  const passwordHash = await argon2.hash(DEMO_PASSWORD);

  const districts = await seedDistricts();
  const departments = await seedDepartments();
  const organizations = await seedOrganizations();
  const ministry = organizations.find((org) => org.isMinistry)!;

  const users = await seedUsers({ passwordHash, districts, departments, ministry });
  const channels = await seedChannels();

  await seedHomeLayout();
  await seedProjects(districts);
  await seedMetrics();
  await seedQuickLinksAndActions();
  await seedWeeklySummary();
  await seedRecognition(users);
  await seedContent({ users, districts, departments, channels });
  await seedProgress(users);
  await seedTheme({ users, districts, departments, channels });

  console.log("\nSeed complete.\n");
  printLogins();
}

async function resetAll() {
  // Order matters: children before parents.
  await prisma.commentLike.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.interaction.deleteMany();
  await prisma.registration.deleteMany();
  await prisma.media.deleteMany();
  await prisma.announcementDetail.deleteMany();
  await prisma.feedPostDetail.deleteMany();
  await prisma.eventDetail.deleteMany();
  await prisma.careerDetail.deleteMany();
  await prisma.trainingDetail.deleteMany();
  await prisma.videoDetail.deleteMany();
  await prisma.ceoMessageDetail.deleteMany();
  await prisma.alertDetail.deleteMany();
  await prisma.contentItem.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.follow.deleteMany();
  await prisma.channel.deleteMany();
  await prisma.recognition.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.project.deleteMany();
  await prisma.keyMetric.deleteMany();
  await prisma.quickLink.deleteMany();
  await prisma.quickAction.deleteMany();
  await prisma.weeklySummary.deleteMany();
  await prisma.homeSectionConfig.deleteMany();
  await prisma.monthlyTheme.deleteMany();
  await prisma.departmentQuestReward.deleteMany();
  await prisma.user.deleteMany();
  await prisma.department.deleteMany();
  await prisma.district.deleteMany();
  await prisma.organization.deleteMany();
}

async function seedDistricts(): Promise<District[]> {
  return Promise.all(
    DISTRICT_SEED.map((district) => prisma.district.create({ data: { ...district } })),
  );
}

async function seedDepartments(): Promise<Department[]> {
  return Promise.all(
    DEPARTMENT_SEED.map((department) => prisma.department.create({ data: { ...department } })),
  );
}

async function seedOrganizations(): Promise<Organization[]> {
  return Promise.all(
    ORGANIZATION_SEED.map((organization) => prisma.organization.create({ data: { ...organization } })),
  );
}

interface SeedUsersArgs {
  passwordHash: string;
  districts: District[];
  departments: Department[];
  ministry: Organization;
}

async function seedUsers({ passwordHash, districts, departments, ministry }: SeedUsersArgs): Promise<User[]> {
  const byDept = (slug: string) => departments.find((d) => d.slug === slug)!.id;
  const byDistrict = (code: string) => districts.find((d) => d.code === code)!.id;

  const named = [
    // The Director-General's office publishes as an office, not as a person.
    {
      email: "mankal@moch.gov.il",
      firstName: "לשכת",
      lastName: "המנכ״ל",
      title: "מנכ״ל משרד הבינוי והשיכון",
      roles: ["EXECUTIVE", "ADMIN"] as const,
      departmentId: null,
      districtId: null,
    },
    {
      email: "admin@moch.gov.il",
      firstName: "דנה",
      lastName: "אלמוג",
      title: "מנהלת מערכת",
      roles: ["ADMIN"] as const,
      departmentId: byDept("digital"),
      districtId: null,
    },
    {
      email: "editor@moch.gov.il",
      firstName: "יעל",
      lastName: "רוזן",
      title: "עורכת תוכן ארגוני",
      roles: ["CONTENT_EDITOR"] as const,
      departmentId: byDept("digital"),
      districtId: null,
    },
    {
      email: "hr@moch.gov.il",
      firstName: "מיכל",
      lastName: "שפירא",
      title: "מנהלת משאבי אנוש",
      roles: ["HR"] as const,
      departmentId: byDept("procurement"),
      districtId: null,
    },
    {
      email: "haifa.manager@moch.gov.il",
      firstName: "רועי",
      lastName: "ברקת",
      title: "מנהל מחוז חיפה",
      roles: ["DISTRICT_MANAGER"] as const,
      departmentId: byDept("planning"),
      districtId: byDistrict("HAIFA"),
    },
    {
      email: "haifa.employee@moch.gov.il",
      firstName: "עומר",
      lastName: "חדד",
      title: "מפקח בנייה",
      roles: ["EMPLOYEE"] as const,
      departmentId: byDept("planning"),
      districtId: byDistrict("HAIFA"),
    },
    {
      email: "jerusalem.employee@moch.gov.il",
      firstName: "תמר",
      lastName: "בן-דוד",
      title: "רכזת תכנון",
      roles: ["EMPLOYEE"] as const,
      departmentId: byDept("planning"),
      districtId: byDistrict("JERUSALEM"),
    },
    {
      email: "manager@moch.gov.il",
      firstName: "אמיר",
      lastName: "פרידמן",
      title: "מנהל אגף תכנון",
      roles: ["MANAGER"] as const,
      departmentId: byDept("planning"),
      districtId: null,
    },
    {
      email: "employee@moch.gov.il",
      firstName: "נועה",
      lastName: "כהן",
      title: "רפרנטית תקציב",
      roles: ["EMPLOYEE"] as const,
      departmentId: byDept("budget"),
      districtId: null,
    },
  ];

  const users: User[] = [];

  for (const [index, person] of named.entries()) {
    users.push(
      await prisma.user.create({
        data: {
          email: person.email,
          passwordHash,
          firstName: person.firstName,
          lastName: person.lastName,
          title: person.title,
          roles: [...person.roles],
          departmentId: person.departmentId,
          districtId: person.districtId,
          organizationId: ministry.id,
          birthday: birthdayNear(index * 2),
          // נועה's seventh year at the Ministry turns over in two days, so the
          // anniversary moment on העולם שלי has a real date to show.
          startedAt: person.email === "employee@moch.gov.il" ? anniversaryIn(2, 7) : new Date(2019, index % 12, 1),
          bio: null,
          phone: `02-584${String(1000 + index).slice(-4)}`,
        },
      }),
    );
  }

  // The rest of the Ministry: spread across every district and division so that
  // targeting has something to actually target.
  for (let i = 0; i < 55; i++) {
    const firstName = FIRST_NAMES[i % FIRST_NAMES.length]!;
    const lastName = LAST_NAMES[(i * 7) % LAST_NAMES.length]!;
    const department = departments[i % departments.length]!;
    // Roughly a third of staff sit at headquarters, with no district.
    const district = i % 3 === 0 ? null : districts[i % districts.length]!;

    users.push(
      await prisma.user.create({
        data: {
          email: `user${i + 1}@moch.gov.il`,
          passwordHash,
          firstName,
          lastName,
          title: TITLES[i % TITLES.length]!,
          roles: i % 11 === 0 ? ["MANAGER"] : ["EMPLOYEE"],
          departmentId: department.id,
          districtId: district?.id ?? null,
          organizationId: ministry.id,
          birthday: birthdayNear(i - 3),
          startedAt: new Date(2015 + (i % 10), i % 12, ((i * 3) % 27) + 1),
          phone: `02-584${String(2000 + i).slice(-4)}`,
        },
      }),
    );
  }

  return users;
}

/**
 * Cover photos for events and projects. Real photography is the difference
 * between an intranet and a registration form, and the demo has no media bucket
 * of its own — so the seed points at Unsplash, sized for a card and no larger.
 * Production content replaces these the moment an editor uploads anything.
 */
function photo(id: string): string {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=70`;
}

/** Spreads birthdays around today so the Home birthdays card is never empty. */
function birthdayNear(offsetDays: number): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offsetDays);
  date.setUTCFullYear(1985 + (Math.abs(offsetDays) % 15));
  return date;
}

async function seedChannels() {
  return Promise.all(CHANNEL_SEED.map((channel) => prisma.channel.create({ data: { ...channel } })));
}

async function seedHomeLayout() {
  await prisma.homeSectionConfig.createMany({
    data: HOME_SECTIONS.map((section) => ({ type: section.type, order: section.order })),
  });
}

async function seedProjects(districts: District[]) {
  const byCode = (code: string) => districts.find((d) => d.code === code)!.id;

  await prisma.project.createMany({
    data: [
      { name: "התחדשות עירונית — קריית אליעזר", city: "חיפה", districtId: byCode("HAIFA"), status: "BUILDING", progress: 62, housingUnits: 840, imageUrl: photo("1596541513035-630fea51dbb4"), order: 0 },
      { name: "שכונת הרקפות", city: "כרמיאל", districtId: byCode("NORTH"), status: "MARKETING", progress: 35, housingUnits: 1200, imageUrl: photo("1545324418-cc1a3fa10c00"), order: 1 },
      { name: "מתחם הרכבת", city: "לוד", districtId: byCode("CENTER"), status: "PLANNING", progress: 15, housingUnits: 2100, imageUrl: photo("1433840496881-cbd845929862"), order: 2 },
      { name: "פינוי-בינוי גבעת שאול", city: "ירושלים", districtId: byCode("JERUSALEM"), status: "BUILDING", progress: 48, housingUnits: 640, imageUrl: photo("1601074231509-dce351c05199"), order: 3 },
      { name: "שכונת נווה מדבר", city: "באר שבע", districtId: byCode("SOUTH"), status: "COMPLETED", progress: 100, housingUnits: 950, imageUrl: photo("1612597412360-0612edc938b1"), order: 4 },
      { name: "מתחם התעשייה הישנה", city: "עכו", districtId: byCode("NORTH"), status: "PLANNING", progress: 8, housingUnits: 480, imageUrl: photo("1460317442991-0ec209397118"), order: 5 },
    ],
  });
}

async function seedMetrics() {
  await prisma.keyMetric.createMany({
    data: [
      { key: "units-marketed", label: "יחידות דיור ששווקו השנה", value: 18400, unit: "יח״ד", changePct: 12.4, period: "מתחילת השנה", order: 0 },
      { key: "permits", label: "היתרי בנייה שאושרו", value: 9250, unit: null, changePct: -3.1, period: "רבעון אחרון", order: 1 },
      { key: "urban-renewal", label: "פרויקטי התחדשות עירונית פעילים", value: 312, unit: null, changePct: 8.0, period: "מתחילת השנה", order: 2 },
      { key: "aid-recipients", label: "משפחות שקיבלו סיוע בדיור", value: 47600, unit: null, changePct: 5.2, period: "מתחילת השנה", order: 3 },
    ],
  });
}

async function seedQuickLinksAndActions() {
  await prisma.quickAction.createMany({
    data: [
      { label: "דיווח שעות", icon: "clock", href: "/services/timesheet", order: 0 },
      { label: "הגשת בקשה", icon: "file-plus", href: "/services/forms", order: 1 },
      { label: "ספר טלפונים", icon: "phone", href: "/services/directory", order: 2 },
      { label: "הרשמה להדרכה", icon: "graduation-cap", href: "/services/training", order: 3 },
      { label: "החזר הוצאות", icon: "receipt", href: "/services/expenses", order: 4 },
      { label: "פנייה למשאבי אנוש", icon: "user-round", href: "/services/hr", order: 5 },
    ],
  });

  await prisma.quickLink.createMany({
    data: [
      { label: "אתר המשרד", url: "https://www.gov.il/he/departments/ministry_of_construction_and_housing", icon: "landmark", isExternal: true, order: 0 },
      { label: "מרכז הידע", url: "/services/knowledge", icon: "book-open", isExternal: false, order: 1 },
      { label: "נהלים ומדיניות", url: "/services/policies", icon: "scroll-text", isExternal: false, order: 2 },
      { label: "טפסים", url: "/services/forms", icon: "file-text", isExternal: false, order: 3 },
      { label: "מערכת שכר", url: "https://example.gov.il/payroll", icon: "wallet", isExternal: true, order: 4 },
      { label: "דירה בהנחה", url: "https://www.dira.moch.gov.il", icon: "home", isExternal: true, order: 5 },
    ],
  });
}

async function seedWeeklySummary() {
  const weekOf = startOfWeek(new Date());
  await prisma.weeklySummary.create({
    data: {
      weekOf,
      title: "השבוע במשרד",
      teaser: "שיווק 1,240 יחידות דיור בצפון, פתיחת מסלול חדש לרוכשי דירה ראשונה, והשקת מערכת רישוי דיגיטלית.",
      highlights: [
        "1,240 יח״ד שווקו במחוז צפון — הרבעון החזק ביותר מזה שנתיים",
        "מסלול חדש לרוכשי דירה ראשונה נכנס לתוקף ב-1 בחודש",
        "מערכת רישוי דיגיטלית עולה לאוויר במחוז חיפה כפיילוט",
        "נפתחה ההרשמה לתוכנית המנטורינג הארגונית",
      ],
    },
  });
}

async function seedRecognition(users: User[]) {
  const pick = (index: number) => users[index % users.length]!;
  // Every thanks has someone who said it: [giver, recipient, badge, reason, days ago].
  const rows: [User, User, "KNOWLEDGE_SHARER" | "DISTRICT_AMBASSADOR" | "INNOVATION_CHAMPION", string, number][] = [
    [pick(15), pick(12), "KNOWLEDGE_SHARER", "העבירה סדנה על תכנון סטטוטורי לכל רכזי התכנון במחוזות", 2],
    [pick(23), pick(19), "DISTRICT_AMBASSADOR", "חיבר בין מחוז דרום למטה בפרויקט נווה מדבר", 5],
    [pick(31), pick(27), "INNOVATION_CHAMPION", "יזם את אוטומציית דוחות הפיקוח שחסכה כ-30 שעות עבודה בחודש", 9],
  ];
  for (const [giver, recipient, badge, reason, ago] of rows) {
    const crossUnit =
      giver.departmentId !== recipient.departmentId ||
      giver.districtId !== recipient.districtId ||
      giver.organizationId !== recipient.organizationId;
    await prisma.recognition.create({
      data: { giverId: giver.id, recipientId: recipient.id, badge, reason, awardedAt: daysAgo(ago), crossUnit },
    });
  }
}

/**
 * History for העולם שלי, written into the same tables the product writes:
 * `ContentRead` (a full read of a post) and `Registration`. Nothing here is a
 * score — XP, level, streak and achievements are computed from these rows.
 *
 * נועה (employee@) has read five posts across three worlds on recent days,
 * registered for one training ahead, attended one three weeks ago, and has an
 * event from three days ago waiting for "were you there?". She has thanked one
 * colleague this week and has not written a bio yet, so the profile mission is
 * open. Her department colleagues have read a little this month and in the
 * months before, so the department bar and its history are real totals
 * without naming anyone, and HR has set this month's reward.
 */
async function seedProgress(users: User[]) {
  const noa = users.find((u) => u.email === "employee@moch.gov.il")!;
  const hr = users.find((u) => u.email === "hr@moch.gov.il")!;
  const manager = users.find((u) => u.email === "manager@moch.gov.il")!;

  const posts = await prisma.contentItem.findMany({
    where: { kind: "FEED_POST" },
    select: { id: true, feedPost: { select: { channel: { select: { slug: true } } } } },
    orderBy: { publishedAt: "desc" },
  });
  const bySlug = (slug: string) => posts.find((post) => post.feedPost?.channel.slug === slug)?.id;
  const history: { slug: string; daysAgo: number }[] = [
    { slug: "projects", daysAgo: 7 },
    { slug: "innovation", daysAgo: 6 },
    { slug: "people", daysAgo: 3 },
    { slug: "learning", daysAgo: 2 },
    { slug: "success-stories", daysAgo: 1 },
  ];
  for (const read of history) {
    const contentItemId = bySlug(read.slug);
    if (!contentItemId) continue;
    await prisma.contentRead.create({ data: { userId: noa.id, contentItemId, readAt: daysAgo(read.daysAgo) } });
  }

  const writing = await prisma.contentItem.findFirst({
    where: { kind: "TRAINING", title: { contains: "כתיבה" } },
    select: { id: true },
  });
  if (writing) {
    await prisma.registration.create({ data: { userId: noa.id, contentItemId: writing.id, createdAt: daysAgo(1) } });
  }

  const excel = await prisma.contentItem.findFirst({ where: { kind: "TRAINING", title: { contains: "אקסל" } }, select: { id: true } });
  if (excel) {
    await prisma.registration.create({
      data: { userId: noa.id, contentItemId: excel.id, createdAt: daysAgo(26), attended: true, attendanceAt: daysAgo(20) },
    });
  }
  const quarter = await prisma.contentItem.findFirst({ where: { kind: "EVENT", title: { contains: "רבעון" } }, select: { id: true } });
  if (quarter) {
    await prisma.registration.create({ data: { userId: noa.id, contentItemId: quarter.id, createdAt: daysAgo(10) } });
  }

  const colleagues = users.filter((u) => u.departmentId === noa.departmentId && u.id !== noa.id);
  for (const [index, colleague] of colleagues.entries()) {
    const thisMonth = posts.slice(index, index + 2 + (index % 3));
    const reads = [
      ...thisMonth.map((post) => ({ post, daysAgo: (index % 4) + 1 })),
      // Last month, everything else: enough that the department reached that
      // month's goal, so its history and "months in a row" have something true to show.
      ...posts.filter((post) => !thisMonth.includes(post)).map((post) => ({ post, daysAgo: 33 + (index % 5) })),
    ];
    for (const read of reads) {
      await prisma.contentRead.create({
        data: { userId: colleague.id, contentItemId: read.post.id, readAt: daysAgo(read.daysAgo) },
      });
    }
  }

  const thanked = colleagues[0];
  if (thanked) {
    await prisma.recognition.create({
      data: {
        recipientId: thanked.id,
        giverId: noa.id,
        badge: "MENTOR",
        reason: "עזר לי לסגור את דוח הביצוע הרבעוני, והסביר כל שלב בסבלנות",
        awardedAt: daysAgo(0),
      },
    });
  }

  if (noa.departmentId) {
    await prisma.departmentQuestReward.create({
      data: {
        departmentId: noa.departmentId,
        month: jerusalemMonth(new Date()),
        reward: "ארוחת בוקר צוותית ביום חמישי האחרון של החודש",
        setById: hr.id,
      },
    });
  }

  await prisma.recognition.createMany({
    data: [
      {
        recipientId: noa.id,
        giverId: manager.id,
        badge: "KNOWLEDGE_SHARER",
        reason: "בנתה לצוות תבנית אחידה לבקשות תקציב, וחסכה לכולנו סבב תיקונים שלם",
        awardedAt: daysAgo(4),
      },
      {
        recipientId: noa.id,
        giverId: hr.id,
        badge: "COMMUNITY_CONTRIBUTOR",
        reason: "ליוותה שלושה עובדים חדשים בשבועות הראשונים שלהם באגף",
        awardedAt: daysAgo(18),
      },
    ],
  });
}

interface SeedContentArgs {
  users: User[];
  districts: District[];
  departments: Department[];
  channels: { id: string; slug: string }[];
}

async function seedContent({ users, districts, departments, channels }: SeedContentArgs) {
  const mankal = users.find((u) => u.email === "mankal@moch.gov.il")!;
  const editor = users.find((u) => u.email === "editor@moch.gov.il")!;
  const hr = users.find((u) => u.email === "hr@moch.gov.il")!;
  const haifaManager = users.find((u) => u.email === "haifa.manager@moch.gov.il")!;

  const haifa = districts.find((d) => d.code === "HAIFA")!;
  const north = districts.find((d) => d.code === "NORTH")!;
  const south = districts.find((d) => d.code === "SOUTH")!;
  const channel = (slug: string) => channels.find((c) => c.slug === slug)!.id;
  const department = (slug: string) => departments.find((d) => d.slug === slug)!.id;

  // ── Announcements ─────────────────────────────────────────────────────────
  // Note the third one: targeted at Haifa only. It is the proof that targeting
  // works — a Jerusalem employee must never see it.
  await prisma.contentItem.create({
    data: {
      kind: "ANNOUNCEMENT", status: "PUBLISHED", isPinned: true,
      title: "מסלול חדש לרוכשי דירה ראשונה נכנס לתוקף",
      body: "החל מה-1 בחודש ייכנס לתוקף מסלול סיוע מעודכן לרוכשי דירה ראשונה. המסלול מרחיב את הזכאות ומקצר את זמן הטיפול בבקשה.",
      authorId: editor.id, publishedAt: daysAgo(1),
      announcement: { create: { summary: "הרחבת הזכאות וקיצור זמני הטיפול. הנוהל המלא פורסם במרכז הידע." } },
    },
  });

  await prisma.contentItem.create({
    data: {
      kind: "ANNOUNCEMENT", status: "PUBLISHED",
      title: "מערכת הרישוי הדיגיטלית — פיילוט",
      body: "מערכת הרישוי הדיגיטלית עולה לאוויר כפיילוט. בשלב הראשון היא תשמש את צוותי הפיקוח בלבד.",
      authorId: editor.id, publishedAt: daysAgo(3),
      announcement: { create: { summary: "בשלב הראשון — צוותי פיקוח בלבד. הרחבה למחוזות נוספים ברבעון הבא." } },
    },
  });

  await prisma.contentItem.create({
    data: {
      kind: "ANNOUNCEMENT", status: "PUBLISHED",
      title: "שינוי במיקום משרדי מחוז חיפה",
      body: "החל מהחודש הבא יעברו משרדי המחוז לקומה 4 בבניין הסמוך. מפת הגעה מפורטת נשלחה בדוא״ל.",
      authorId: haifaManager.id, districtId: haifa.id, publishedAt: daysAgo(2),
      audDistrictIds: [haifa.id],
      announcement: { create: { summary: "מעבר לקומה 4 בבניין הסמוך. רלוונטי לעובדי מחוז חיפה בלבד." } },
    },
  });

  // ── Emergency alert ───────────────────────────────────────────────────────
  await prisma.contentItem.create({
    data: {
      kind: "ALERT", status: "PUBLISHED",
      title: "תרגיל חירום ארצי — יום שלישי",
      body: "ביום שלישי בשעה 10:05 יתקיים תרגיל חירום ארצי. יש להתכנס במרחב המוגן בהתאם להנחיות הממונה.",
      authorId: editor.id, publishedAt: daysAgo(0),
      alert: { create: { severity: "WARNING", expiresAt: daysFromNow(4) } },
    },
  });

  // ── Director-General's message ────────────────────────────────────────────
  await prisma.contentItem.create({
    data: {
      kind: "CEO_MESSAGE", status: "PUBLISHED",
      title: "על הקצב שבו אנחנו עובדים",
      body:
        "עמיתות ועמיתים,\n\n" +
        "הרבעון האחרון היה מהעמוסים שידע המשרד. שיווקנו יותר יחידות דיור מבכל רבעון בשנתיים האחרונות, " +
        "ובמקביל הכנסנו לתוקף מסלול סיוע חדש — שני דברים שכל אחד מהם לבדו היה נחשב שנה טובה.\n\n" +
        "אני רוצה לעצור רגע ולומר משהו על האנשים מאחורי המספרים האלה. הם לא קרו בזכות תוכנית עבודה. " +
        "הם קרו כי רכזת תכנון במחוז צפון נשארה לסגור תיק, כי מפקח בחיפה מצא דרך לקצר תהליך, " +
        "וכי מישהו באגף המשפטי ענה לשאלה בשש בערב.\n\n" +
        "המקום הזה, שאתם קוראים בו עכשיו, נבנה כדי שהעבודה הזאת תהיה גלויה. שמה שקורה במחוז אחד ייראה בשני, " +
        "ושלא נצטרך לחכות לישיבת הנהלה כדי לדעת מה הצליח.\n\n" +
        "תודה על העבודה. היא נושאת פרי.",
      authorId: mankal.id, publishedAt: daysAgo(4),
      // Served by the web app from apps/web/public/videos.
      ceoMessage: { create: { videoUrl: "/videos/ceo-message.mp4" } },
    },
  });

  // ── Video of the week ─────────────────────────────────────────────────────
  // The Ministry's own clip, on the Ministry's own channel. The card links out
  // to YouTube rather than embedding it: an intranet has no business shipping
  // Google's player and its cookies to every employee who scrolls past Home.
  await prisma.contentItem.create({
    data: {
      kind: "VIDEO", status: "PUBLISHED",
      title: "יש לכם כתובת! משרד הבינוי והשיכון בשבילכם",
      body: "סרטון ההסברה של המשרד — מה אנחנו עושים, ולמי זה מגיע.",
      authorId: editor.id, publishedAt: daysAgo(2),
      video: {
        create: {
          videoUrl: "https://www.youtube.com/watch?v=ETGuwz5FRaY",
          thumbnailUrl: "https://img.youtube.com/vi/ETGuwz5FRaY/maxresdefault.jpg",
          durationSeconds: null, viewCount: 418, isVideoOfWeek: true,
        },
      },
    },
  });

  // ── Events ────────────────────────────────────────────────────────────────
  await prisma.contentItem.create({
    data: {
      kind: "EVENT", status: "PUBLISHED",
      title: "יום עיון: התחדשות עירונית 2026",
      body: "יום עיון מקצועי לכלל רכזי התכנון והפיקוח, עם מפגשי עומק לפי מחוז.",
      authorId: hr.id, publishedAt: daysAgo(6),
      event: { create: { startsAt: daysFromNow(5), endsAt: daysFromNow(5), location: "אולם הכנסים, ירושלים", isOnline: false, imageUrl: photo("1540575467063-178a50c2df87"), capacity: 120 } },
    },
  });

  await prisma.contentItem.create({
    data: {
      kind: "EVENT", status: "PUBLISHED",
      title: "מפגש מחוזי — מחוז דרום",
      body: "מפגש עובדי המחוז עם הנהלת המשרד.",
      authorId: hr.id, districtId: south.id, publishedAt: daysAgo(3),
      audDistrictIds: [south.id],
      event: { create: { startsAt: daysFromNow(9), location: "באר שבע", isOnline: false, imageUrl: photo("1517245386807-bb43f82c33c4"), capacity: 60 } },
    },
  });

  await prisma.contentItem.create({
    data: {
      kind: "EVENT", status: "PUBLISHED",
      title: "וובינר: מה חדש במערכת הרישוי",
      body: "הדגמה חיה של המערכת החדשה, עם זמן לשאלות.",
      authorId: editor.id, publishedAt: daysAgo(1),
      event: { create: { startsAt: daysFromNow(2), isOnline: true, location: null, imageUrl: photo("1588196749597-9ff075ee6b5b"), capacity: null } },
    },
  });

  // ── Trainings ─────────────────────────────────────────────────────────────
  await prisma.contentItem.create({
    data: {
      kind: "TRAINING", status: "PUBLISHED",
      title: "קורס: תכנון סטטוטורי מתקדם",
      body: "ארבעה מפגשים, לרכזי תכנון בכל המחוזות.",
      authorId: hr.id, publishedAt: daysAgo(7),
      training: { create: { startsAt: daysFromNow(12), format: "HYBRID", capacity: 40 } },
    },
  });

  await prisma.contentItem.create({
    data: {
      kind: "TRAINING", status: "PUBLISHED",
      title: "סדנת כתיבה שלטונית נגישה",
      body: "איך כותבים מסמך שאזרח מבין מהקריאה הראשונה.",
      authorId: hr.id, publishedAt: daysAgo(4),
      training: { create: { startsAt: daysFromNow(6), format: "ONLINE", capacity: 100 } },
    },
  });

  // Two sessions that already happened. Home and the missions only offer what
  // is ahead; these exist so a registration can be followed by "were you there?".
  await prisma.contentItem.create({
    data: {
      kind: "TRAINING", status: "PUBLISHED",
      title: "הדרכה: אקסל לניתוח תקציב",
      body: "טבלאות ציר ותרחישים לרפרנטים ולכלכלנים.",
      authorId: hr.id, publishedAt: daysAgo(30),
      training: { create: { startsAt: daysAgo(20), format: "IN_PERSON", capacity: 25 } },
    },
  });

  await prisma.contentItem.create({
    data: {
      kind: "EVENT", status: "PUBLISHED",
      title: "מפגש סיכום רבעון באגף",
      body: "מה הושג ברבעון, ומה הלאה.",
      authorId: hr.id, publishedAt: daysAgo(12),
      event: { create: { startsAt: daysAgo(3), endsAt: daysAgo(3), location: "חדר הישיבות, קומה 4", isOnline: false, capacity: 40 } },
    },
  });

  // ── Careers ───────────────────────────────────────────────────────────────
  // The job board reads these, and Home shows the first few of the same rows.
  // The mix is deliberate: internal roles and public tenders, deadlines near and
  // far, one position open until it is filled — and one targeted at Haifa, which
  // is the board's own proof that a job is only shown to who it is meant for.
  const careers = [
    {
      title: "מנהל/ת תחום רכש",
      body: "מכרז פומבי. ניהול תחום הרכש והלוגיסטיקה במטה המשרד, כולל אחריות על התקשרויות וספקים.",
      departmentId: department("procurement"),
      districtId: null,
      audDistrictIds: [] as string[],
      publishedAt: daysAgo(20),
      closesAt: daysFromNow(2),
      isInternal: false,
      href: "https://www.gov.il/he/departments/dynamiccollectors/moch-jobs",
    },
    {
      title: "רכז/ת סיוע בדיור — מחוז דרום",
      body: "משרה פנימית. טיפול בבקשות זכאות לסיוע בדיור ומתן מענה לפונים במחוז דרום.",
      departmentId: department("housing-aid"),
      districtId: south.id,
      audDistrictIds: [] as string[],
      publishedAt: daysAgo(12),
      closesAt: daysFromNow(4),
      isInternal: true,
      href: "/services/forms",
    },
    {
      title: "מפקח/ת בנייה — מחוז חיפה",
      body: "משרה פנימית לעובדי מחוז חיפה. פיקוח על אתרי בנייה מאושרים ודיווח על חריגות.",
      departmentId: department("planning"),
      districtId: haifa.id,
      audDistrictIds: [haifa.id],
      publishedAt: daysAgo(2),
      closesAt: daysFromNow(9),
      isInternal: true,
      href: "/services/forms",
    },
    {
      title: "מנהל/ת פרויקטים בכיר/ה — אגף תכנון",
      body: "משרה פנימית. ניסיון של שלוש שנים לפחות בניהול פרויקטים תכנוניים מול ועדות מקומיות ומחוזיות.",
      departmentId: department("planning"),
      districtId: null,
      audDistrictIds: [] as string[],
      publishedAt: daysAgo(5),
      closesAt: daysFromNow(14),
      isInternal: true,
      href: "/services/forms",
    },
    {
      title: "אנליסט/ית נתונים — אגף ניתוח כלכלי",
      body: "משרה פנימית. עבודה עם נתוני שיווק ואכלוס ברמה הארצית, ובניית תחזיות לביקוש לדיור.",
      departmentId: department("economics"),
      districtId: null,
      audDistrictIds: [] as string[],
      publishedAt: daysAgo(8),
      closesAt: daysFromNow(21),
      isInternal: true,
      href: "/services/forms",
    },
    {
      title: "מפתח/ת Full-Stack — אגף דיגיטל",
      body: "משרה פנימית. פיתוח מערכות פנים-ארגוניות בעברית, בדגש על נגישות ועל חוויית שימוש בנייד.",
      departmentId: department("digital"),
      districtId: null,
      audDistrictIds: [] as string[],
      publishedAt: daysAgo(3),
      closesAt: daysFromNow(30),
      isInternal: true,
      href: "/services/forms",
    },
    {
      title: "יועץ/ת משפטי/ת בכיר/ה",
      body: "מכרז פומבי. ליווי משפטי של הליכי תכנון ושיווק קרקעות, וייצוג המשרד בוועדות.",
      departmentId: department("legal"),
      districtId: null,
      audDistrictIds: [] as string[],
      publishedAt: daysAgo(6),
      closesAt: daysFromNow(45),
      isInternal: false,
      href: "https://www.gov.il/he/departments/dynamiccollectors/moch-jobs",
    },
    {
      // No deadline and nowhere to click: the position stays open until it is
      // filled, and the application goes through HR. The board draws both.
      title: "רכז/ת שיווק קרקעות",
      body: "משרה פנימית. ריכוז הליכי שיווק קרקעות מול רשות מקרקעי ישראל. הפנייה דרך משאבי אנוש.",
      departmentId: department("marketing"),
      districtId: null,
      audDistrictIds: [] as string[],
      publishedAt: daysAgo(10),
      closesAt: null,
      isInternal: true,
      href: null,
    },
  ];

  for (const job of careers) {
    await prisma.contentItem.create({
      data: {
        kind: "CAREER", status: "PUBLISHED",
        title: job.title,
        body: job.body,
        authorId: hr.id,
        districtId: job.districtId,
        audDistrictIds: job.audDistrictIds,
        publishedAt: job.publishedAt,
        career: {
          create: {
            departmentId: job.departmentId,
            closesAt: job.closesAt,
            isInternal: job.isInternal,
            href: job.href,
          },
        },
      },
    });
  }

  // ── Feed posts ────────────────────────────────────────────────────────────
  const tagIds = await seedTags();

  const posts: {
    channel: string; title: string; body: string; author: User; districtId?: string;
    audDistrictIds?: string[]; tags?: string[]; daysAgo: number; image?: string; alt?: string;
  }[] = [
    {
      channel: "organization", title: "יעדי העבודה לרבעון הקרוב פורסמו",
      body: "תוכנית העבודה לרבעון פורסמה במרכז הידע. שלושה יעדים מרכזיים: קיצור זמני רישוי, הרחבת ההתחדשות העירונית בפריפריה, ושיפור זמינות המידע לאזרח.",
      author: editor, daysAgo: 1, tags: ["תוכנית-עבודה"],
    },
    {
      channel: "districts", title: "מחוז צפון סיים את הרבעון החזק ביותר מזה שנתיים",
      body: "1,240 יחידות דיור שווקו במחוז ברבעון האחרון. הצוות במחוז עבד מול שש רשויות מקומיות במקביל.",
      author: haifaManager, districtId: north.id, daysAgo: 2, tags: ["שיווק", "מחוז-צפון"],
      image: "https://images.unsplash.com/photo-1487958449943-2429e8be8625?w=1200&q=80",
      alt: "מבנה מגורים חדש בבנייה על רקע שמיים בהירים",
    },
    {
      channel: "projects", title: "קריית אליעזר: הושלמה יציקת השלד בבניין הראשון",
      body: "הבניין הראשון במתחם ההתחדשות בקריית אליעזר הגיע לשלב גמר שלד. 840 יחידות דיור במתחם כולו.",
      author: haifaManager, districtId: haifa.id, daysAgo: 3, tags: ["התחדשות-עירונית"],
      image: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=1200&q=80",
      alt: "אתר בנייה עם מנוף ובניין בשלבי שלד",
    },
    {
      channel: "innovation", title: "אוטומציה שחוסכת 30 שעות בחודש",
      body: "צוות הפיקוח בנה תהליך אוטומטי שמרכיב את דוח הפיקוח החודשי מתוך הנתונים הקיימים, במקום להקליד אותו מחדש. התהליך נבדק שלושה חודשים ועכשיו נפתח לכל המחוזות.",
      author: editor, daysAgo: 4, tags: ["חדשנות", "אוטומציה"],
    },
    {
      channel: "people", title: "ברוכים הבאים: 12 עובדים ועובדות חדשים הצטרפו החודש",
      body: "החודש הצטרפו למשרד 12 עובדים חדשים, בחמישה אגפים ובארבעה מחוזות. ביום שלישי ייערך מפגש קליטה משותף.",
      author: hr, daysAgo: 5, tags: ["אנשים"],
    },
    {
      channel: "learning", title: "נפתחה ההרשמה לתוכנית המנטורינג",
      body: "התוכנית מחברת עובדים ותיקים עם עובדים חדשים בליווי של חצי שנה. ההרשמה פתוחה לשני הצדדים.",
      author: hr, daysAgo: 6, tags: ["למידה", "מנטורינג"],
    },
    {
      channel: "success-stories", title: "איך קיצרנו את זמן הטיפול בבקשת סיוע מ-21 ל-9 ימים",
      body: "צוות מינהל הסיוע בדיור מיפה את כל שלבי הטיפול בבקשה, מצא ארבעה שלבים שהתבצעו בטור ויכלו להתבצע במקביל, ובנה מחדש את התהליך. התוצאה: זמן טיפול ממוצע של 9 ימים.",
      author: editor, daysAgo: 7, tags: ["סיפור-הצלחה", "שירות"],
    },
    {
      channel: "leadership", title: "סיכום ישיבת ההנהלה החודשית",
      body: "עיקרי הדיון: קצב השיווק בפריפריה, היערכות לתקציב הבא, ומצב יישום מערכת הרישוי הדיגיטלית.",
      author: mankal, daysAgo: 8, tags: ["הנהלה"],
    },
    {
      channel: "districts", title: "מחוז דרום: סיור מנכ״ל בנווה מדבר",
      body: "השכונה אוכלסה במלואה. הסיור כלל מפגש עם ועד השכונה ועם צוות הפיקוח שליווה את הפרויקט מהיום הראשון.",
      author: editor, districtId: south.id, daysAgo: 9, tags: ["מחוז-דרום"],
      image: "https://images.unsplash.com/photo-1449844908441-8829872d2607?w=1200&q=80",
      alt: "שכונת מגורים חדשה עם בתים ורחוב",
    },
    {
      channel: "videos", title: "שלוש דקות: מה עושה רשם הקבלנים",
      body: "הסבר קצר על עבודת האגף, למי שאף פעם לא היה בטוח.",
      author: editor, daysAgo: 10, tags: ["וידאו"],
    },
  ];

  for (const post of posts) {
    await prisma.contentItem.create({
      data: {
        kind: "FEED_POST", status: "PUBLISHED",
        title: post.title, body: post.body,
        authorId: post.author.id,
        districtId: post.districtId ?? null,
        publishedAt: daysAgo(post.daysAgo),
        audDistrictIds: post.audDistrictIds ?? [],
        feedPost: { create: { channelId: channel(post.channel) } },
        tags: { connect: (post.tags ?? []).map((label) => ({ id: tagIds.get(label)! })) },
        ...(post.image
          ? { media: { create: [{ kind: "IMAGE" as const, url: post.image, alt: post.alt ?? null, order: 0 }] } }
          : {}),
      },
    });
  }

  // A handful of likes and comments, so the feed does not look abandoned.
  const allPosts = await prisma.contentItem.findMany({ where: { kind: "FEED_POST" }, select: { id: true } });
  for (const [index, post] of allPosts.entries()) {
    const likers = users.slice(index, index + 3 + (index % 5));
    for (const liker of likers) {
      await prisma.interaction.create({
        data: { userId: liker.id, contentItemId: post.id, type: "LIKE" },
      });
    }
    if (index % 3 === 0) {
      await prisma.comment.create({
        data: {
          contentItemId: post.id,
          authorId: users[(index + 5) % users.length]!.id,
          body: "תודה על העדכון — שווה להעביר את זה גם לצוותים במחוזות.",
        },
      });
    }
  }
}

async function seedTags(): Promise<Map<string, string>> {
  const labels = [
    "תוכנית-עבודה", "שיווק", "מחוז-צפון", "מחוז-דרום", "התחדשות-עירונית",
    "חדשנות", "אוטומציה", "אנשים", "למידה", "מנטורינג", "סיפור-הצלחה",
    "שירות", "הנהלה", "וידאו",
  ];

  const map = new Map<string, string>();
  for (const label of labels) {
    const tag = await prisma.tag.create({ data: { slug: label, label } });
    map.set(label, tag.id);
  }
  return map;
}

// ─── Monthly theme: "יחד בונים" ──────────────────────────────────────────────

/**
 * The first monthly theme, collaboration between units, scheduled for the
 * month the seed runs in so it is always visible locally. See
 * docs/planning/monthly-theme-collaboration.md.
 *
 * Unit cards describe what the real units do in general terms; the people,
 * the stories and the thank-yous are fictional, like everything else here.
 */
const UNIT_CARDS: Record<string, { aboutHe: string; askAboutHe: string[]; contactEmail?: string }> = {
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

const DISTRICT_CARDS: Record<string, { aboutHe: string; askAboutHe: string[] }> = {
  NORTH: { aboutHe: "מלווה פרויקטי דיור ותכנון בגליל, בעמקים וברמת הגולן.", askAboutHe: ["פרויקטים בצפון", "רשויות בגליל"] },
  HAIFA: { aboutHe: "מוביל את ההתחדשות העירונית והפיקוח על הבנייה במרחב חיפה והקריות.", askAboutHe: ["התחדשות עירונית בחיפה", "פיקוח בנייה"] },
  CENTER: { aboutHe: "מטפל במתחמי דיור גדולים במרכז הארץ ובשרון.", askAboutHe: ["מתחם הרכבת לוד", "פרויקטים במרכז"] },
  JERUSALEM: { aboutHe: "מלווה תכנון, פינוי-בינוי ושיווק בירושלים ובסביבתה.", askAboutHe: ["פינוי-בינוי בירושלים", "שיווק בירושלים"] },
  SOUTH: { aboutHe: "מוביל את פיתוח השכונות החדשות בנגב ובערי הדרום.", askAboutHe: ["שכונות בנגב", "אכלוס בדרום"] },
};

async function seedTheme({ users, districts, departments, channels }: SeedContentArgs) {
  const dept = (slug: string) => departments.find((d) => d.slug === slug)!;
  const district = (code: string) => districts.find((d) => d.code === code)!;
  const channel = (slug: string) => channels.find((c) => c.slug === slug)!.id;
  const user = (email: string) => users.find((u) => u.email === email)!;

  // Unit cards for the directory.
  for (const [slug, card] of Object.entries(UNIT_CARDS)) {
    await prisma.department.update({ where: { id: dept(slug).id }, data: card });
  }
  for (const [code, card] of Object.entries(DISTRICT_CARDS)) {
    await prisma.district.update({ where: { id: district(code).id }, data: card });
  }

  // A few people who chose to say what they can help with. נועה has not — her profile shows the empty, inviting state.
  const helpers: [string, string[]][] = [
    ["haifa.employee@moch.gov.il", ["פיקוח בנייה", "בטיחות באתר"]],
    ["jerusalem.employee@moch.gov.il", ["תוכנית מתאר", "פינוי-בינוי"]],
    ["manager@moch.gov.il", ["ועדה מחוזית", "תכנון שכונה"]],
    ["editor@moch.gov.il", ["כתיבה נגישה", "פרסום בבית הדיגיטלי"]],
    ["hr@moch.gov.il", ["קליטת עובד", "מנטורינג"]],
    ["admin@moch.gov.il", ["הרשאות למערכת", "אקסל"]],
  ];
  for (const [email, askMeAbout] of helpers) {
    await prisma.user.update({ where: { email }, data: { askMeAbout } });
  }
  const others = users.filter((u) => !u.email.endsWith("@moch.gov.il") || u.email.startsWith("user"));
  const topics = ["מכרזים", "נתוני שוק", "חוק המכר", "אקסל", "שיווק קרקע", "דיור ציבורי", "תקציב פרויקט", "GIS ומיפוי"];
  for (const [index, person] of others.slice(0, 16).entries()) {
    await prisma.user.update({
      where: { id: person.id },
      data: { askMeAbout: [topics[index % topics.length]!, topics[(index + 3) % topics.length]!] },
    });
  }

  // Projects that more than one unit works on.
  const projects = await prisma.project.findMany({ orderBy: { order: "asc" } });
  const partnersFor: Record<number, { d: string[]; z: string[] }> = {
    0: { d: ["planning", "legal"], z: [] },
    2: { d: ["planning", "marketing", "budget"], z: [] },
    3: { d: ["planning", "housing-aid"], z: [] },
  };
  for (const [index, project] of projects.entries()) {
    const partners = partnersFor[index];
    if (!partners) continue;
    await prisma.project.update({
      where: { id: project.id },
      data: { partnerDepartmentIds: partners.d.map((slug) => dept(slug).id), partnerDistrictIds: partners.z.map((code) => district(code).id) },
    });
  }

  // The theme tag and four collaboration stories.
  const TAG = "יחד-בונים";
  const tag = await prisma.tag.create({ data: { slug: TAG, label: "יחד בונים" } });
  const editor = user("editor@moch.gov.il");
  const haifaManager = user("haifa.manager@moch.gov.il");
  const stories = [
    {
      channel: "success-stories",
      title: "חיפה והלשכה המשפטית: היתר לקריית אליעזר בשלושה שבועות במקום שלושה חודשים",
      body:
        "צוות הפיקוח במחוז חיפה והלשכה המשפטית ישבו יחד על כל ההסכמים של שלב ב' בקריית אליעזר, במקום להעביר אותם הלוך ושוב בדואר. " +
        "שלוש פגישות עבודה, מסמך אחד משותף, ושאלה פתוחה אחת שנסגרה בטלפון. ההיתר יצא בתוך שלושה שבועות.",
      author: haifaManager, districtId: district("HAIFA").id, daysAgo: 1,
      d: ["legal"], z: ["HAIFA"],
      image: "https://images.unsplash.com/photo-1521791136064-7986c2920216?w=1200&q=80",
      alt: "שני אנשים לוחצים ידיים מעל שולחן עבודה",
    },
    {
      channel: "districts",
      title: "דרום ומינהל הסיוע בדיור: עמדת שירות אחת לתושבי נווה מדבר",
      body:
        "במקום שתושב יפנה פעם למחוז ופעם למינהל הסיוע, הוקמה בבאר שבע עמדה משותפת פעם בשבוע. נציג משני הצדדים יושב באותו חדר, " +
        "ופנייה שהייתה לוקחת שבועיים נסגרת לרוב באותו יום.",
      author: editor, districtId: district("SOUTH").id, daysAgo: 2,
      d: ["housing-aid"], z: ["SOUTH"],
    },
    {
      channel: "success-stories",
      title: "כלכלה ושיווק: לוח נתונים משותף לקביעת מחירי מטרה",
      body:
        "אגף ניתוח כלכלי ואגף השיווק בנו יחד לוח אחד שמציג את נתוני השוק לצד תוצאות ההגרלות. " +
        "צוותי השיווק במחוזות כבר משתמשים בו לפני כל הגרלה, והשאלות שהיו מגיעות במייל ירדו בחצי.",
      author: editor, daysAgo: 3,
      d: ["economics", "marketing"], z: [],
    },
    {
      channel: "innovation",
      title: "טופס דיגיטלי אחד במקום ארבעה: אגף הדיגיטל ומינהל הסיוע",
      body:
        "ארבעה טפסי נייר לבקשת סיוע בשכר דירה הפכו לטופס דיגיטלי אחד. אגף הטכנולוגיות בנה, מינהל הסיוע הגדיר את השדות, והלשכה המשפטית אישרה את הנוסח.",
      author: editor, daysAgo: 4,
      d: ["digital", "housing-aid", "legal"], z: [],
    },
  ];
  const storyIds: string[] = [];
  for (const story of stories) {
    const created = await prisma.contentItem.create({
      data: {
        kind: "FEED_POST", status: "PUBLISHED",
        title: story.title, body: story.body,
        authorId: story.author.id,
        districtId: story.districtId ?? null,
        publishedAt: daysAgo(story.daysAgo),
        partnerDepartmentIds: story.d.map((slug) => dept(slug).id),
        partnerDistrictIds: story.z.map((code) => district(code).id),
        feedPost: { create: { channelId: channel(story.channel) } },
        tags: { connect: [{ id: tag.id }] },
        ...(story.image
          ? { media: { create: [{ kind: "IMAGE" as const, url: story.image, alt: story.alt ?? null, order: 0 }] } }
          : {}),
      },
    });
    storyIds.push(created.id);
  }

  // Two joint sessions: hosted by more than one unit.
  const hr = user("hr@moch.gov.il");
  await prisma.contentItem.create({
    data: {
      kind: "EVENT", status: "PUBLISHED",
      title: "בוקר היכרות: תכנון, משפטית ומחוזות",
      body: "שעתיים של היכרות בין צוותי התכנון במטה, הלשכה המשפטית ורכזי התכנון במחוזות. כל יחידה מציגה במה היא יכולה לעזור, ומה היא צריכה מהאחרות.",
      authorId: hr.id, publishedAt: daysAgo(2),
      partnerDepartmentIds: [dept("planning").id, dept("legal").id],
      partnerDistrictIds: [district("HAIFA").id, district("JERUSALEM").id],
      tags: { connect: [{ id: tag.id }] },
      event: { create: { startsAt: daysFromNow(3), endsAt: daysFromNow(3), location: "בית המשרד, ירושלים — אולם 3", isOnline: false, imageUrl: photo("1556761175-5973dc0f32e7"), capacity: 80 } },
    },
  });
  await prisma.contentItem.create({
    data: {
      kind: "TRAINING", status: "PUBLISHED",
      title: "סדנה משותפת: לעבוד עם נתונים בין יחידות",
      body: "אגף ניתוח כלכלי ואגף הדיגיטל מלמדים יחד איך מושכים נתונים מהמערכות, ואיך משתפים אותם עם יחידה אחרת בלי לשלוח קבצים.",
      authorId: hr.id, publishedAt: daysAgo(1),
      partnerDepartmentIds: [dept("economics").id, dept("digital").id],
      tags: { connect: [{ id: tag.id }] },
      training: { create: { startsAt: daysFromNow(6), format: "ONLINE", capacity: 50 } },
    },
  });

  // Thank-yous that crossed a unit line, with a giver this time, so the wall and the mosaic have something true to show.
  const thanks: [string, string, "BRIDGE_BUILDER" | "KNOWLEDGE_SHARER" | "COMMUNITY_CONTRIBUTOR", string, number][] = [
    ["haifa.employee@moch.gov.il", "editor@moch.gov.il", "BRIDGE_BUILDER", "עזרה לנו לנסח את העדכון לתושבים כך שכולם הבינו אותו בפעם הראשונה", 1],
    ["jerusalem.employee@moch.gov.il", "manager@moch.gov.il", "KNOWLEDGE_SHARER", "הסביר לצוות שלנו את כל שלבי הוועדה המחוזית לפני הדיון החשוב", 2],
    ["hr@moch.gov.il", "haifa.manager@moch.gov.il", "BRIDGE_BUILDER", "פתח את הדלת לחניכים מהמטה להתלוות לסיורי הפיקוח במחוז", 3],
    ["admin@moch.gov.il", "jerusalem.employee@moch.gov.il", "COMMUNITY_CONTRIBUTOR", "נתנה משוב מפורט על הטופס החדש שחסך לנו שבוע של תיקונים", 4],
  ];
  for (const [giverEmail, recipientEmail, badge, reason, ago] of thanks) {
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

  // The theme itself, for this Jerusalem month, with a unit spotlight for every week.
  const month = jerusalemMonth(new Date());
  const [year, monthIndex] = month.split("-").map(Number);
  const startsAt = jerusalemMidnightOf(`${month}-01`);
  const next = monthIndex === 12 ? `${year! + 1}-01` : `${year}-${String(monthIndex! + 1).padStart(2, "0")}`;
  const endsAt = jerusalemMidnightOf(`${next}-01`);

  const theme = await prisma.monthlyTheme.create({
    data: {
      slug: "collaboration",
      month,
      startsAt,
      endsAt,
      status: "SCHEDULED",
      nameHe: "יחד בונים",
      nameEn: "Building Together",
      taglineHe: "שיתוף פעולה בין היחידות של המשרד",
      taglineEn: "Collaboration between the Ministry's units",
      accent: "brand",
      icon: "users",
      tagSlug: TAG,
      surfaces: ["header", "login", "home", "feed", "services", "myWorld", "profile"],
      goalTarget: 120,
      goalRewardHe: "בוקר משותף לכל היחידות בסוף החודש",
    },
  });

  const spotlightUnits: { departmentId?: string; districtId?: string; noteHe: string }[] = [
    { departmentId: dept("legal").id, noteHe: "שאלה משפטית קטנה? עדיף לשאול מוקדם, בטלפון, מאשר לחכות לחוות דעת מלאה." },
    { districtId: district("SOUTH").id, noteHe: "המחוז מארח השבוע עמדת שירות משותפת עם מינהל הסיוע בדיור." },
    { departmentId: dept("economics").id, noteHe: "צריכים נתון על שוק הדיור לפני ישיבה? כתבו לנו, ונחזור עם מספר אחד ברור." },
    { departmentId: dept("planning").id, noteHe: "רכזי התכנון במטה ובמחוזות נפגשים השבוע — בואו להכיר." },
    { departmentId: dept("housing-aid").id, noteHe: "מה קורה לבקשת סיוע אחרי שהיא נשלחת, ואיך אפשר לעזור לתושב לעקוב." },
  ];
  let week = startOfWeek(new Date(startsAt.getTime() + 12 * 3_600_000));
  for (let index = 0; week < endsAt && index < spotlightUnits.length; index++) {
    const weekOf = new Date(`${week.getFullYear()}-${String(week.getMonth() + 1).padStart(2, "0")}-${String(week.getDate()).padStart(2, "0")}T00:00:00.000Z`);
    await prisma.monthlyThemeSpotlight.create({ data: { themeId: theme.id, weekOf, ...spotlightUnits[index]! } });
    week = new Date(week.getTime() + 7 * 86_400_000);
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

/** A start date whose `years`-th anniversary is `days` from today. */
function anniversaryIn(days: number, years: number): Date {
  const date = daysFromNow(days);
  date.setFullYear(date.getFullYear() - years);
  return date;
}

function jerusalemMonth(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit" }).format(date);
}

function daysFromNow(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

function startOfWeek(date: Date): Date {
  const result = new Date(date);
  // The Israeli work week starts on Sunday.
  result.setDate(result.getDate() - result.getDay());
  result.setHours(0, 0, 0, 0);
  return result;
}

function printLogins() {
  console.log("Demo accounts — password for all: " + DEMO_PASSWORD + "\n");
  const rows = [
    ["mankal@moch.gov.il", "EXECUTIVE + ADMIN", "לשכת המנכ״ל"],
    ["admin@moch.gov.il", "ADMIN", "מטה"],
    ["editor@moch.gov.il", "CONTENT_EDITOR", "מטה"],
    ["hr@moch.gov.il", "HR", "מטה"],
    ["haifa.manager@moch.gov.il", "DISTRICT_MANAGER", "מחוז חיפה"],
    ["haifa.employee@moch.gov.il", "EMPLOYEE", "מחוז חיפה"],
    ["jerusalem.employee@moch.gov.il", "EMPLOYEE", "מחוז ירושלים"],
    ["manager@moch.gov.il", "MANAGER", "מטה"],
    ["employee@moch.gov.il", "EMPLOYEE", "מטה"],
  ];
  for (const [email, role, scope] of rows) {
    console.log(`  ${email.padEnd(32)} ${role.padEnd(20)} ${scope}`);
  }
  console.log(
    "\nTargeting check: haifa.employee sees the Haifa office-move announcement; jerusalem.employee must not.\n",
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
