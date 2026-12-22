import { Injectable } from "@nestjs/common";
import {
  type MonthlyTheme as MonthlyThemeDto,
  type MonthlyThemeSectionData,
  type ThemeAccent,
  ThemeAccentSchema,
  type ThemeGoal,
  type ThemeIcon,
  ThemeIconSchema,
  type ThemeMemory,
  type ThemeProgress,
  type ThemeSpotlight,
  type ThemeStory,
  type ThemeSurface,
  ThemeSurfaceSchema,
  type UnitDirectory,
  type ViewerScope,
} from "@moch/contracts";
import type { MonthlyTheme } from "@prisma/client";
import { audienceMatches, audienceWhere, toAudience } from "../audience/audience";
import { PrismaService } from "../common/prisma/prisma.service";
import { TtlCache } from "../common/ttl-cache";
import { initialsOf } from "../users/user.mapper";
import { dayToDate, jerusalemDay, sundayOf } from "../world/world-dates";
import { isJoint } from "./cross-unit";
import { isLive } from "./theme-window";

/** Themes change a few times a month; a short cache keeps the shell render cheap. */
const THEMES_TTL_MS = 30_000;
/** The mosaic is a Ministry-wide total; a minute old is fresh enough. */
const GOAL_TTL_MS = 60_000;

const EXCERPT = 140;

export interface UnitNames {
  departments: Map<string, { nameHe: string; nameEn: string }>;
  districts: Map<string, { nameHe: string; nameEn: string }>;
}

/**
 * The monthly theme engine — layer A of docs/planning/monthly-theme-collaboration.md.
 *
 * It answers "which theme is live for this viewer" and builds the parts of a
 * theme that come from data: the weekly spotlight, a story, and the shared goal.
 * It knows nothing about collaboration in particular; that is the theme's row.
 */
@Injectable()
export class ThemeService {
  private readonly themes = new TtlCache<MonthlyTheme[]>(THEMES_TTL_MS);
  private readonly goals = new TtlCache<number>(GOAL_TTL_MS);
  private readonly unitNames = new TtlCache<UnitNames>(THEMES_TTL_MS);

  constructor(private readonly prisma: PrismaService) {}

  /** Called after a console write so employees see the change at once. */
  invalidate(): void {
    this.themes.delete("scheduled");
    this.unitNames.delete("all");
  }

  private async scheduled(): Promise<MonthlyTheme[]> {
    const cached = this.themes.get("scheduled");
    if (cached) return cached;
    const rows = await this.prisma.monthlyTheme.findMany({
      where: { status: "SCHEDULED" },
      orderBy: { startsAt: "desc" },
    });
    this.themes.set("scheduled", rows);
    return rows;
  }

  /** The live theme row for this viewer, or null. */
  async liveFor(viewer: ViewerScope, now = new Date()): Promise<MonthlyTheme | null> {
    const rows = await this.scheduled();
    return rows.find((row) => isLive(row, now) && audienceMatches(toAudience(row), viewer)) ?? null;
  }

  async current(viewer: ViewerScope, now = new Date()): Promise<MonthlyThemeDto | null> {
    const row = await this.liveFor(viewer, now);
    return row ? toDto(row) : null;
  }

  /** For the login screen: only a whole-Ministry theme, and only its words. */
  async publicTheme(now = new Date()) {
    const rows = await this.scheduled();
    const row = rows.find((theme) => {
      const audience = toAudience(theme);
      const wholeMinistry =
        audience.departmentIds.length === 0 &&
        audience.districtIds.length === 0 &&
        audience.organizationIds.length === 0 &&
        audience.roles.length === 0;
      return isLive(theme, now) && wholeMinistry && theme.surfaces.includes("login");
    });
    return row
      ? { nameHe: row.nameHe, nameEn: row.nameEn, taglineHe: row.taglineHe, taglineEn: row.taglineEn }
      : null;
  }

  /** Home's MONTHLY_THEME section. Null when no theme is live or Home is not one of its surfaces. */
  async section(viewer: ViewerScope, now = new Date()): Promise<MonthlyThemeSectionData | null> {
    const row = await this.liveFor(viewer, now);
    if (!row || !row.surfaces.includes("home")) return null;
    const [spotlight, story, goal] = await Promise.all([
      this.spotlight(row.id, now),
      this.story(row, viewer, now),
      this.goal(row),
    ]);
    return { theme: toDto(row), spotlight, story, goal };
  }

  /** העולם שלי: the live theme as it touches the viewer. */
  async progressFor(viewer: ViewerScope, now = new Date()): Promise<ThemeProgress | null> {
    const row = await this.liveFor(viewer, now);
    if (!row || !row.surfaces.includes("myWorld")) return null;
    const [participated, goal] = await Promise.all([this.participated(viewer.userId, row), this.goal(row)]);
    return { slug: row.slug, nameHe: row.nameHe, nameEn: row.nameEn, tagSlug: row.tagSlug, participated, goal };
  }

  /** Past scheduled themes the viewer took part in. Computed from timestamped acts, so nothing is stored. */
  async memories(viewer: ViewerScope, now = new Date()): Promise<ThemeMemory[]> {
    const rows = (await this.scheduled()).filter((row) => row.startsAt <= now);
    const result: ThemeMemory[] = [];
    for (const row of rows) {
      if (await this.participated(viewer.userId, row)) {
        result.push({ month: row.month, nameHe: row.nameHe, nameEn: row.nameEn });
      }
    }
    return result;
  }

  /**
   * One qualifying act inside the window: a first full read of theme content,
   * or a registration for a joint session. A thank-you does not count — if it
   * earned a badge, people would thank to earn it.
   */
  async participated(userId: string, theme: MonthlyTheme): Promise<boolean> {
    const window = { gte: theme.startsAt, lt: theme.endsAt };
    if (theme.tagSlug) {
      const read = await this.prisma.contentRead.findFirst({
        where: { userId, readAt: window, contentItem: { tags: { some: { slug: theme.tagSlug } } } },
        select: { id: true },
      });
      if (read) return true;
    }
    const joint = await this.jointContentIds();
    if (joint.length === 0) return false;
    const registration = await this.prisma.registration.findFirst({
      where: { userId, contentItemId: { in: joint }, createdAt: window },
      select: { id: true },
    });
    return registration !== null;
  }

  /**
   * The shared Ministry goal: one unit for each first read of theme content,
   * each registration for and each confirmed attendance at a joint session,
   * and each cross-unit thank-you, inside the window. A total for the whole
   * Ministry — never split by unit or by person.
   */
  async goal(theme: MonthlyTheme): Promise<ThemeGoal | null> {
    if (!theme.goalTarget) return null;
    const done = await this.goalDone(theme);
    return { done: Math.min(done, theme.goalTarget), target: theme.goalTarget, rewardHe: theme.goalRewardHe };
  }

  async goalDone(theme: MonthlyTheme): Promise<number> {
    const cached = this.goals.get(theme.id);
    if (cached !== undefined) return cached;

    const window = { gte: theme.startsAt, lt: theme.endsAt };
    const joint = await this.jointContentIds();
    const [reads, registered, attended, thanks] = await Promise.all([
      theme.tagSlug
        ? this.prisma.contentRead.count({
            where: { readAt: window, contentItem: { tags: { some: { slug: theme.tagSlug } } } },
          })
        : 0,
      joint.length ? this.prisma.registration.count({ where: { contentItemId: { in: joint }, createdAt: window } }) : 0,
      joint.length
        ? this.prisma.registration.count({
            where: { contentItemId: { in: joint }, attended: true, attendanceAt: window },
          })
        : 0,
      this.prisma.recognition.count({ where: { crossUnit: true, awardedAt: window } }),
    ]);
    const done = reads + registered + attended + thanks;
    this.goals.set(theme.id, done);
    return done;
  }

  /** Content with two or more partner units. Prisma cannot filter by array length, so the rule runs here. */
  async jointContentIds(): Promise<string[]> {
    const rows = await this.prisma.contentItem.findMany({
      where: {
        status: "PUBLISHED",
        OR: [{ partnerDepartmentIds: { isEmpty: false } }, { partnerDistrictIds: { isEmpty: false } }],
      },
      select: { id: true, partnerDepartmentIds: true, partnerDistrictIds: true },
    });
    return rows.filter(isJoint).map((row) => row.id);
  }

  private async spotlight(themeId: string, now: Date): Promise<ThemeSpotlight | null> {
    const weekOf = dayToDate(sundayOf(jerusalemDay(now)));
    const row = await this.prisma.monthlyThemeSpotlight.findUnique({
      where: { themeId_weekOf: { themeId, weekOf } },
      include: { department: true, district: true },
    });
    const unit = row?.department ?? row?.district;
    if (!row || !unit) return null;
    return {
      unit: {
        kind: row.department ? "department" : "district",
        id: unit.id,
        nameHe: unit.nameHe,
        nameEn: unit.nameEn,
      },
      aboutHe: unit.aboutHe,
      askAboutHe: unit.askAboutHe,
      noteHe: row.noteHe,
    };
  }

  /** The newest theme story this viewer may see. */
  private async story(theme: MonthlyTheme, viewer: ViewerScope, now: Date): Promise<ThemeStory | null> {
    if (!theme.tagSlug) return null;
    const row = await this.prisma.contentItem.findFirst({
      where: {
        kind: "FEED_POST",
        status: "PUBLISHED",
        publishedAt: { lte: now },
        tags: { some: { slug: theme.tagSlug } },
        ...audienceWhere(viewer),
      },
      orderBy: { publishedAt: "desc" },
      select: { id: true, title: true, body: true, partnerDepartmentIds: true, partnerDistrictIds: true },
    });
    if (!row) return null;
    const body = row.body ?? "";
    return {
      id: row.id,
      title: row.title ?? body.slice(0, 60),
      excerpt: body.length > EXCERPT ? `${body.slice(0, EXCERPT).trimEnd()}…` : body,
      partners: await this.partnerNames(row),
    };
  }

  async names(): Promise<UnitNames> {
    const cached = this.unitNames.get("all");
    if (cached) return cached;
    const [departments, districts] = await Promise.all([
      this.prisma.department.findMany({ select: { id: true, nameHe: true, nameEn: true } }),
      this.prisma.district.findMany({ select: { id: true, nameHe: true, nameEn: true } }),
    ]);
    const names: UnitNames = {
      departments: new Map(departments.map((row) => [row.id, row])),
      districts: new Map(districts.map((row) => [row.id, row])),
    };
    this.unitNames.set("all", names);
    return names;
  }

  /** Hebrew names of an item's partner units, departments first. */
  async partnerNames(item: { partnerDepartmentIds: string[]; partnerDistrictIds: string[] }): Promise<string[]> {
    if (item.partnerDepartmentIds.length === 0 && item.partnerDistrictIds.length === 0) return [];
    return partnerNamesFrom(await this.names(), item);
  }

  /**
   * "למי פונים?" — the units that wrote what they do, and the people who chose
   * to say what they can help with. A unit with no `about` yet is left out, so
   * nobody scrolls a page of empty cards.
   */
  async directory(query: string | undefined, viewerId: string): Promise<UnitDirectory> {
    const q = (query ?? "").trim();
    const [departments, districts] = await Promise.all([
      this.prisma.department.findMany({ where: { aboutHe: { not: null } }, orderBy: { nameHe: "asc" } }),
      this.prisma.district.findMany({ where: { aboutHe: { not: null } }, orderBy: { nameHe: "asc" } }),
    ]);
    const units = [
      ...districts.map((row) => ({ kind: "district" as const, row })),
      ...departments.map((row) => ({ kind: "department" as const, row })),
    ]
      .filter(({ row }) => !q || matches([row.nameHe, row.nameEn, row.aboutHe ?? "", ...row.askAboutHe], q))
      .map(({ kind, row }) => ({
        kind,
        id: row.id,
        nameHe: row.nameHe,
        nameEn: row.nameEn,
        aboutHe: row.aboutHe ?? "",
        askAboutHe: row.askAboutHe,
        contactEmail: row.contactEmail,
        contactPhone: row.contactPhone,
      }));

    // A topic that contains the query, or a name that does. Only people who
    // chose to share topics are listed: the directory is opt-in.
    const ids =
      q.length >= 2
        ? await this.prisma.$queryRaw<{ id: string }[]>`
            SELECT "id" FROM "User"
            WHERE "isActive" = true AND "id" <> ${viewerId}
              AND cardinality("askMeAbout") > 0
              AND (
                EXISTS (SELECT 1 FROM unnest("askMeAbout") AS topic WHERE topic ILIKE ${"%" + q + "%"})
                OR "firstName" ILIKE ${"%" + q + "%"}
                OR "lastName" ILIKE ${"%" + q + "%"}
              )
            ORDER BY "firstName"
            LIMIT 12`
        : [];
    const helpers = ids.length
      ? await this.prisma.user.findMany({
          where: { id: { in: ids.map((row) => row.id) } },
          orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
          select: {
            id: true,
            firstName: true,
            lastName: true,
            title: true,
            avatarUrl: true,
            askMeAbout: true,
            department: { select: { nameHe: true } },
            district: { select: { nameHe: true } },
          },
        })
      : [];

    return {
      units,
      helpers: helpers.map((row) => ({
        id: row.id,
        fullName: `${row.firstName} ${row.lastName}`,
        initials: initialsOf(row.firstName, row.lastName),
        avatarUrl: row.avatarUrl,
        title: row.title,
        unitName: row.district?.nameHe ?? row.department?.nameHe ?? null,
        askMeAbout: row.askMeAbout,
      })),
    };
  }

  async askMeAbout(userId: string): Promise<string[]> {
    const row = await this.prisma.user.findUnique({ where: { id: userId }, select: { askMeAbout: true } });
    return row?.askMeAbout ?? [];
  }

  async setAskMeAbout(userId: string, topics: string[]): Promise<string[]> {
    const clean = [...new Set(topics.map((topic) => topic.trim()).filter(Boolean))];
    const row = await this.prisma.user.update({
      where: { id: userId },
      data: { askMeAbout: clean },
      select: { askMeAbout: true },
    });
    return row.askMeAbout;
  }
}

/** The same, when the names are already at hand (a page of posts). */
export function partnerNamesFrom(
  names: UnitNames,
  item: { partnerDepartmentIds: string[]; partnerDistrictIds: string[] },
): string[] {
  return [
    ...new Set([
      ...item.partnerDepartmentIds.map((id) => names.departments.get(id)?.nameHe),
      ...item.partnerDistrictIds.map((id) => names.districts.get(id)?.nameHe),
    ]),
  ].filter((name): name is string => Boolean(name));
}

function matches(fields: string[], query: string): boolean {
  const needle = query.toLowerCase();
  return fields.some((field) => field.toLowerCase().includes(needle));
}

export function toDto(row: MonthlyTheme): MonthlyThemeDto {
  return {
    slug: row.slug,
    month: row.month,
    nameHe: row.nameHe,
    nameEn: row.nameEn,
    taglineHe: row.taglineHe,
    taglineEn: row.taglineEn,
    accent: ThemeAccentSchema.catch("brand").parse(row.accent) as ThemeAccent,
    icon: ThemeIconSchema.catch("users").parse(row.icon) as ThemeIcon,
    tagSlug: row.tagSlug,
    surfaces: row.surfaces.filter((value): value is ThemeSurface => ThemeSurfaceSchema.safeParse(value).success),
    endsAt: row.endsAt.toISOString(),
  };
}
