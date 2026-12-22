/**
 * Adds this month's theme ("יחד בונים") to a running deployment through its own
 * API, as the demo accounts would — for an environment whose database cannot
 * be reached directly (production on Supabase). Everything goes through the
 * console's endpoints and the employee endpoints, with their validation, audit
 * log and permissions.
 *
 *   npx tsx prisma/seed-theme-api.ts https://shikun-api.vercel.app
 *
 * Safe to run again: unit cards and topics are written with the same values,
 * content is created only when its title is missing, the theme only when the
 * month has none, spotlights are upserts, and a thanks already given this week
 * is skipped. The Home section itself comes from migration
 * 20261222120000_monthly_theme_home_section.
 */
import {
  DISTRICT_CARDS,
  HELPER_TOPICS,
  JOINT_EVENT,
  JOINT_TRAINING,
  THEME,
  THEME_HELPERS,
  THEME_SPOTLIGHTS,
  THEME_STORIES,
  THEME_TAG,
  THEME_THANKS,
  UNIT_CARDS,
  spotlightWeeks,
  themeWindow,
} from "./theme-seed";

const BASE = (process.argv[2] ?? "http://localhost:4000").replace(/\/$/, "");
const PASSWORD = process.env.DEMO_PASSWORD ?? "Moch2026!";
/** The API allows 10 logins a minute from one address. */
const LOGIN_GAP_MS = 7_000;

type Token = string;
let lastLogin = 0;
const tokens = new Map<string, Token>();

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function call<T>(token: Token | null, method: string, path: string, body?: unknown): Promise<{ status: number; data: T }> {
  const response = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });
  const text = await response.text();
  const data = (text ? JSON.parse(text) : null) as T;
  return { status: response.status, data };
}

async function ok<T>(token: Token, method: string, path: string, body?: unknown): Promise<T> {
  const { status, data } = await call<T>(token, method, path, body);
  if (status >= 400) throw new Error(`${method} ${path} → ${status}: ${JSON.stringify(data).slice(0, 300)}`);
  return data;
}

async function login(email: string): Promise<Token> {
  const cached = tokens.get(email);
  if (cached) return cached;
  const wait = lastLogin + LOGIN_GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastLogin = Date.now();
  const { status, data } = await call<{ tokens?: { accessToken: string }; message?: string }>(null, "POST", "/auth/login", {
    email,
    password: PASSWORD,
  });
  if (status >= 400 || !data.tokens) throw new Error(`Login ${email} → ${status}: ${data.message ?? ""}`);
  tokens.set(email, data.tokens.accessToken);
  return data.tokens.accessToken;
}

interface Unit { id: string; nameHe: string; nameEn: string }
interface Department extends Unit { slug: string }
interface District extends Unit { code: string }
interface Employee { id: string; email: string }
interface Theme { id: string; month: string; spotlights: { weekOf: string }[] }

async function main() {
  console.log(`Target: ${BASE}`);
  const admin = await login("admin@moch.gov.il");

  const [departments, districts] = await Promise.all([
    ok<Department[]>(admin, "GET", "/org/departments"),
    ok<District[]>(admin, "GET", "/org/districts"),
  ]);
  const dept = (slug: string) => {
    const found = departments.find((d) => d.slug === slug);
    if (!found) throw new Error(`No department ${slug}`);
    return found.id;
  };
  const district = (code: string) => {
    const found = districts.find((d) => d.code === code);
    if (!found) throw new Error(`No district ${code}`);
    return found.id;
  };

  // 1. Unit cards for "למי פונים?".
  for (const [slug, card] of Object.entries(UNIT_CARDS)) {
    await ok(admin, "PUT", `/admin/units/department/${dept(slug)}`, {
      aboutHe: card.aboutHe, aboutEn: null, askAboutHe: card.askAboutHe, contactEmail: card.contactEmail ?? null, contactPhone: null,
    });
  }
  for (const [code, card] of Object.entries(DISTRICT_CARDS)) {
    await ok(admin, "PUT", `/admin/units/district/${district(code)}`, {
      aboutHe: card.aboutHe, aboutEn: null, askAboutHe: card.askAboutHe, contactEmail: null, contactPhone: null,
    });
  }
  console.log(`Unit cards: ${Object.keys(UNIT_CARDS).length} units, ${Object.keys(DISTRICT_CARDS).length} districts.`);

  // 2. Content: four stories and two joint sessions, tagged and with their partner units.
  const editor = await login("editor@moch.gov.il");
  const existing = async (title: string) => {
    const page = await ok<{ items: { id: string; title: string }[] }>(editor, "GET", `/admin/content?q=${encodeURIComponent(title)}&pageSize=5`);
    return page.items.find((item) => item.title === title)?.id ?? null;
  };
  const storyIds: string[] = [];
  for (const story of THEME_STORIES) {
    let id = await existing(story.title);
    if (!id) {
      const created = await ok<{ id: string }>(editor, "POST", "/admin/content", {
        kind: "FEED_POST", title: story.title, body: story.body, channelSlug: story.channel,
        districtId: story.district ? district(story.district) : null,
        partnerDepartmentIds: story.departments.map(dept), partnerDistrictIds: story.districts.map(district),
        tags: [THEME_TAG], publish: true,
      });
      id = created.id;
    }
    storyIds.push(id);
  }
  const at = (inDays: number, hour: number) => {
    const date = new Date(Date.now() + inDays * 86_400_000);
    date.setUTCHours(hour - 2, 0, 0, 0);
    return date.toISOString();
  };
  if (!(await existing(JOINT_EVENT.title))) {
    await ok(editor, "POST", "/admin/content", {
      kind: "EVENT", title: JOINT_EVENT.title, body: JOINT_EVENT.body, startsAt: at(JOINT_EVENT.inDays, 9), endsAt: at(JOINT_EVENT.inDays, 11),
      location: JOINT_EVENT.location, isOnline: false, imageUrl: JOINT_EVENT.imageUrl, capacity: JOINT_EVENT.capacity,
      partnerDepartmentIds: JOINT_EVENT.departments.map(dept), partnerDistrictIds: JOINT_EVENT.districts.map(district),
      tags: [THEME_TAG], publish: true,
    });
  }
  if (!(await existing(JOINT_TRAINING.title))) {
    await ok(editor, "POST", "/admin/content", {
      kind: "TRAINING", title: JOINT_TRAINING.title, body: JOINT_TRAINING.body, startsAt: at(JOINT_TRAINING.inDays, 10),
      format: "ONLINE", capacity: JOINT_TRAINING.capacity,
      partnerDepartmentIds: JOINT_TRAINING.departments.map(dept), tags: [THEME_TAG], publish: true,
    });
  }
  console.log("Content: 4 stories, a joint event and a joint training.");

  // 3. The theme for this month, and a unit for each week.
  const { month, startsAt, endsAt } = themeWindow();
  const themes = await ok<{ items: Theme[] }>(admin, "GET", "/admin/themes");
  let theme = themes.items.find((item) => item.month === month);
  if (!theme) {
    theme = await ok<Theme>(admin, "POST", "/admin/themes", {
      ...THEME, month, audience: { departmentIds: [], districtIds: [], organizationIds: [], roles: [] },
    });
    console.log(`Theme created for ${month}.`);
  } else {
    console.log(`Theme for ${month} already exists; kept.`);
  }
  for (const [index, weekOf] of spotlightWeeks(startsAt, endsAt).entries()) {
    const unit = THEME_SPOTLIGHTS[index]!;
    await ok(admin, "PUT", `/admin/themes/${theme.id}/spotlights`, {
      weekOf,
      unitKind: unit.department ? "department" : "district",
      unitId: unit.department ? dept(unit.department) : district(unit.district!),
      noteHe: unit.noteHe,
    });
  }
  console.log("Spotlights set.");

  // 4. People who chose topics, as themselves.
  const employees = await ok<{ items: Employee[] }>(admin, "GET", "/admin/employees?q=user&pageSize=100");
  const others = employees.items.filter((person) => person.email.startsWith("user")).slice(0, 16);
  const helpers: [string, string[]][] = [
    ...THEME_HELPERS,
    ...others.map((person, index): [string, string[]] => [
      person.email,
      [HELPER_TOPICS[index % HELPER_TOPICS.length]!, HELPER_TOPICS[(index + 3) % HELPER_TOPICS.length]!],
    ]),
  ];
  for (const [email, topics] of helpers) {
    await ok(await login(email), "PUT", "/theme/ask-me-about", { topics });
  }
  console.log(`Ask-me-about: ${helpers.length} people.`);

  // 5. Thanks across units, each from its giver.
  const idOf = async (email: string) => {
    const page = await ok<{ items: Employee[] }>(admin, "GET", `/admin/employees?q=${encodeURIComponent(email)}&pageSize=5`);
    const found = page.items.find((person) => person.email === email);
    if (!found) throw new Error(`No employee ${email}`);
    return found.id;
  };
  for (const [giver, recipient, badge, reason] of THEME_THANKS) {
    const { status, data } = await call<{ message?: string }>(await login(giver), "POST", "/me/recognitions", {
      recipientId: await idOf(recipient), badge, reason,
    });
    if (status === 409) console.log(`Thanks ${giver} → ${recipient}: already given this week, skipped.`);
    else if (status >= 400) throw new Error(`Thanks ${giver} → ${recipient} → ${status}: ${data?.message ?? ""}`);
  }
  console.log("Thanks given.");

  // 6. The people signed in above read a story each, so the mosaic starts with real tiles.
  let reads = 0;
  for (const [index, [email]] of [...tokens.entries()].entries()) {
    if (email === "employee@moch.gov.il") continue;
    const { status } = await call(tokens.get(email)!, "GET", `/feed/posts/${storyIds[index % storyIds.length]}`);
    if (status < 400) reads++;
  }
  console.log(`Reads: ${reads}.`);

  const check = await call<{ theme: { nameHe: string } | null }>(null, "GET", "/theme/public");
  console.log(`Public theme now: ${check.data.theme ? check.data.theme.nameHe : "none"}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
