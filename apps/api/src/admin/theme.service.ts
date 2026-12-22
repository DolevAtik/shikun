import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import {
  type AdminTheme,
  type AdminThemeList,
  type AdminUnit,
  type AdminUnitList,
  ThemeAccentSchema,
  type ThemeAnalytics,
  ThemeIconSchema,
  ThemeSurfaceSchema,
  type UnitKind,
  type UpdateUnit,
  type UpsertSpotlight,
  type UpsertTheme,
} from "@moch/contracts";
import { Prisma, type MonthlyTheme } from "@prisma/client";
import type { AuthenticatedUser } from "../auth/types";
import { PrismaService } from "../common/prisma/prisma.service";
import { HomeService } from "../home/home.service";
import { isLive, monthWindow } from "../theme/theme-window";
import { ThemeService } from "../theme/theme.service";
import { dayToDate, jerusalemDay, sundayOf } from "../world/world-dates";
import { AuditService } from "./audit.service";

const THEME_INCLUDE = {
  spotlights: { include: { department: true, district: true }, orderBy: { weekOf: "asc" as const } },
} satisfies Prisma.MonthlyThemeInclude;

type ThemeRow = Prisma.MonthlyThemeGetPayload<{ include: typeof THEME_INCLUDE }>;

/**
 * The console side of the monthly theme: create and schedule a theme, set the
 * weekly spotlights, edit the unit directory, and read whether it worked.
 * Every write is audited.
 */
@Injectable()
export class AdminThemeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly themes: ThemeService,
    private readonly home: HomeService,
    private readonly audit: AuditService,
  ) {}

  async list(now = new Date()): Promise<AdminThemeList> {
    const rows = await this.prisma.monthlyTheme.findMany({ include: THEME_INCLUDE, orderBy: { month: "desc" } });
    return { items: rows.map((row) => toAdmin(row, now)) };
  }

  async create(actor: AuthenticatedUser, input: UpsertTheme): Promise<AdminTheme> {
    const existing = await this.prisma.monthlyTheme.findUnique({ where: { month: input.month } });
    if (existing) throw new ConflictException("כבר יש נושא לחודש הזה");
    const row = await this.prisma.monthlyTheme.create({ data: toData(input), include: THEME_INCLUDE });
    await this.audit.record(actor, {
      action: "theme.create",
      entityType: "MonthlyTheme",
      entityId: row.id,
      summary: `נושא חודשי "${row.nameHe}" (${row.month}) נוצר`,
      after: input,
    });
    this.changed();
    return toAdmin(row, new Date());
  }

  async update(actor: AuthenticatedUser, id: string, input: UpsertTheme): Promise<AdminTheme> {
    const before = await this.prisma.monthlyTheme.findUnique({ where: { id } });
    if (!before) throw new NotFoundException();
    if (before.month !== input.month) {
      const clash = await this.prisma.monthlyTheme.findUnique({ where: { month: input.month } });
      if (clash) throw new ConflictException("כבר יש נושא לחודש הזה");
    }
    const row = await this.prisma.monthlyTheme.update({ where: { id }, data: toData(input), include: THEME_INCLUDE });
    await this.audit.record(actor, {
      action: before.status !== row.status ? `theme.${row.status === "SCHEDULED" ? "schedule" : "unschedule"}` : "theme.update",
      entityType: "MonthlyTheme",
      entityId: row.id,
      summary: `נושא חודשי "${row.nameHe}" (${row.month}) עודכן`,
      before: plain(before),
      after: input,
    });
    this.changed();
    return toAdmin(row, new Date());
  }

  async remove(actor: AuthenticatedUser, id: string): Promise<void> {
    const before = await this.prisma.monthlyTheme.findUnique({ where: { id } });
    if (!before) throw new NotFoundException();
    await this.prisma.monthlyTheme.delete({ where: { id } });
    await this.audit.record(actor, {
      action: "theme.delete",
      entityType: "MonthlyTheme",
      entityId: id,
      summary: `נושא חודשי "${before.nameHe}" (${before.month}) נמחק`,
      before: plain(before),
    });
    this.changed();
  }

  async setSpotlight(actor: AuthenticatedUser, themeId: string, input: UpsertSpotlight): Promise<AdminTheme> {
    const theme = await this.prisma.monthlyTheme.findUnique({ where: { id: themeId } });
    if (!theme) throw new NotFoundException();
    const weekOf = dayToDate(sundayOf(input.weekOf));
    const unit = await this.unit(input.unitKind, input.unitId);
    const data = {
      departmentId: input.unitKind === "department" ? input.unitId : null,
      districtId: input.unitKind === "district" ? input.unitId : null,
      noteHe: input.noteHe || null,
    };
    await this.prisma.monthlyThemeSpotlight.upsert({
      where: { themeId_weekOf: { themeId, weekOf } },
      create: { themeId, weekOf, ...data },
      update: data,
    });
    await this.audit.record(actor, {
      action: "theme.spotlight",
      entityType: "MonthlyTheme",
      entityId: themeId,
      summary: `"${unit.nameHe}" בשבוע ${jerusalemDay(weekOf)} — ${theme.nameHe}`,
      after: input,
    });
    this.changed();
    return this.one(themeId);
  }

  async removeSpotlight(actor: AuthenticatedUser, themeId: string, spotlightId: string): Promise<AdminTheme> {
    const row = await this.prisma.monthlyThemeSpotlight.findFirst({ where: { id: spotlightId, themeId } });
    if (!row) throw new NotFoundException();
    await this.prisma.monthlyThemeSpotlight.delete({ where: { id: spotlightId } });
    await this.audit.record(actor, {
      action: "theme.spotlight.delete",
      entityType: "MonthlyTheme",
      entityId: themeId,
      summary: `הוסרה יחידת השבוע ${jerusalemDay(row.weekOf)}`,
      before: plain(row),
    });
    this.changed();
    return this.one(themeId);
  }

  async units(): Promise<AdminUnitList> {
    const [departments, districts, unassigned] = await Promise.all([
      this.prisma.department.findMany({
        orderBy: { nameHe: "asc" },
        include: { _count: { select: { users: { where: { isActive: true } } } } },
      }),
      this.prisma.district.findMany({
        orderBy: { nameHe: "asc" },
        include: { _count: { select: { users: { where: { isActive: true } } } } },
      }),
      this.prisma.user.count({ where: { isActive: true, departmentId: null, districtId: null } }),
    ]);
    const map = (kind: UnitKind) => (row: (typeof departments)[number] | (typeof districts)[number]): AdminUnit => ({
      kind,
      id: row.id,
      nameHe: row.nameHe,
      nameEn: row.nameEn,
      aboutHe: row.aboutHe,
      aboutEn: row.aboutEn,
      askAboutHe: row.askAboutHe,
      contactEmail: row.contactEmail,
      contactPhone: row.contactPhone,
      members: row._count.users,
    });
    return { items: [...districts.map(map("district")), ...departments.map(map("department"))], unassigned };
  }

  async updateUnit(actor: AuthenticatedUser, kind: UnitKind, id: string, input: UpdateUnit): Promise<AdminUnitList> {
    const before = await this.unit(kind, id);
    const data = {
      aboutHe: input.aboutHe || null,
      aboutEn: input.aboutEn || null,
      askAboutHe: input.askAboutHe,
      contactEmail: input.contactEmail || null,
      contactPhone: input.contactPhone || null,
    };
    if (kind === "department") await this.prisma.department.update({ where: { id }, data });
    else await this.prisma.district.update({ where: { id }, data });
    await this.audit.record(actor, {
      action: "unit.update",
      entityType: kind === "department" ? "Department" : "District",
      entityId: id,
      summary: `כרטיס היחידה "${before.nameHe}" עודכן`,
      before: plain(before),
      after: input,
    });
    this.themes.invalidate();
    return this.units();
  }

  /** Did the theme work? Aggregates only — never a list of units by performance. */
  async analytics(now = new Date()): Promise<ThemeAnalytics> {
    const month = monthOfNow(now);
    const theme =
      (await this.prisma.monthlyTheme.findFirst({
        where: { status: "SCHEDULED", startsAt: { lte: now }, endsAt: { gt: now } },
      })) ?? (await this.prisma.monthlyTheme.findUnique({ where: { month } }));

    const current = theme ? { gte: theme.startsAt, lt: theme.endsAt } : rangeOf(monthWindow(month));
    const previous = rangeOf(monthWindow(previousMonth(theme?.month ?? month)));
    const joint = await this.themes.jointContentIds();

    const [thisMonth, previousMonthCount, thanksRows, themeReads, registered, attended, views, directory] =
      await Promise.all([
        this.prisma.recognition.count({ where: { crossUnit: true, awardedAt: current } }),
        this.prisma.recognition.count({ where: { crossUnit: true, awardedAt: previous } }),
        this.prisma.recognition.findMany({
          where: { crossUnit: true, awardedAt: current },
          select: { awardedAt: true },
        }),
        theme?.tagSlug
          ? this.prisma.contentRead.count({
              where: { readAt: current, contentItem: { tags: { some: { slug: theme.tagSlug } } } },
            })
          : 0,
        joint.length ? this.prisma.registration.count({ where: { contentItemId: { in: joint }, createdAt: current } }) : 0,
        joint.length
          ? this.prisma.registration.count({ where: { contentItemId: { in: joint }, attended: true, attendanceAt: current } })
          : 0,
        this.prisma.analyticsEvent.count({ where: { type: "theme.view", ts: current } }),
        this.prisma.analyticsEvent.count({ where: { type: "theme.directory", ts: current } }),
      ]);

    const byWeek = new Map<string, number>();
    for (const row of thanksRows) {
      const week = sundayOf(jerusalemDay(row.awardedAt));
      byWeek.set(week, (byWeek.get(week) ?? 0) + 1);
    }

    return {
      theme: theme ? { nameHe: theme.nameHe, month: theme.month } : null,
      crossUnitThanks: {
        thisMonth,
        previousMonth: previousMonthCount,
        byWeek: [...byWeek.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([weekOf, count]) => ({ weekOf, count })),
      },
      themeReads,
      jointSessions: { registered, attended },
      sectionViews: views,
      directoryOpens: directory,
      unitsTookPart: await this.unitsTookPart(current, theme, joint),
      goal: theme ? await this.themes.goal(theme) : null,
    };
  }

  /** Distinct units with at least one theme act. A count — the list is never shown. */
  private async unitsTookPart(
    window: { gte: Date; lt: Date },
    theme: MonthlyTheme | null,
    joint: string[],
  ): Promise<number> {
    const [readers, registrants, givers] = await Promise.all([
      theme?.tagSlug
        ? this.prisma.contentRead.findMany({
            where: { readAt: window, contentItem: { tags: { some: { slug: theme.tagSlug } } } },
            select: { user: { select: { departmentId: true, districtId: true } } },
          })
        : [],
      joint.length
        ? this.prisma.registration.findMany({
            where: { contentItemId: { in: joint }, createdAt: window },
            select: { user: { select: { departmentId: true, districtId: true } } },
          })
        : [],
      this.prisma.recognition.findMany({
        where: { crossUnit: true, awardedAt: window },
        select: { giver: { select: { departmentId: true, districtId: true } } },
      }),
    ]);
    const units = new Set<string>();
    for (const person of [...readers.map((r) => r.user), ...registrants.map((r) => r.user), ...givers.map((g) => g.giver)]) {
      if (!person) continue;
      if (person.departmentId) units.add(`department:${person.departmentId}`);
      if (person.districtId) units.add(`district:${person.districtId}`);
    }
    return units.size;
  }

  private async one(id: string): Promise<AdminTheme> {
    const row = await this.prisma.monthlyTheme.findUniqueOrThrow({ where: { id }, include: THEME_INCLUDE });
    return toAdmin(row, new Date());
  }

  private async unit(kind: UnitKind, id: string) {
    const row =
      kind === "department"
        ? await this.prisma.department.findUnique({ where: { id } })
        : await this.prisma.district.findUnique({ where: { id } });
    if (!row) throw new NotFoundException("יחידה לא נמצאה");
    return row;
  }

  private changed(): void {
    this.themes.invalidate();
    this.home.invalidateSectionConfigCache();
  }
}

function toData(input: UpsertTheme) {
  const bounds = monthWindow(input.month);
  return {
    slug: input.slug,
    month: input.month,
    startsAt: input.startsAt ? new Date(input.startsAt) : bounds.startsAt,
    endsAt: input.endsAt ? new Date(input.endsAt) : bounds.endsAt,
    status: input.status,
    nameHe: input.nameHe,
    nameEn: input.nameEn,
    taglineHe: input.taglineHe,
    taglineEn: input.taglineEn,
    accent: input.accent,
    icon: input.icon,
    tagSlug: input.tagSlug || null,
    surfaces: input.surfaces,
    goalTarget: input.goalTarget,
    goalRewardHe: input.goalRewardHe || null,
    audDepartmentIds: input.audience.departmentIds,
    audDistrictIds: input.audience.districtIds,
    audOrganizationIds: input.audience.organizationIds,
    audRoles: input.audience.roles,
  };
}

function toAdmin(row: ThemeRow, now: Date): AdminTheme {
  return {
    id: row.id,
    slug: row.slug,
    month: row.month,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    status: row.status,
    nameHe: row.nameHe,
    nameEn: row.nameEn,
    taglineHe: row.taglineHe,
    taglineEn: row.taglineEn,
    accent: ThemeAccentSchema.catch("brand").parse(row.accent),
    icon: ThemeIconSchema.catch("users").parse(row.icon),
    tagSlug: row.tagSlug,
    surfaces: row.surfaces.filter((value) => ThemeSurfaceSchema.safeParse(value).success) as AdminTheme["surfaces"],
    goalTarget: row.goalTarget,
    goalRewardHe: row.goalRewardHe,
    audience: {
      departmentIds: row.audDepartmentIds,
      districtIds: row.audDistrictIds,
      organizationIds: row.audOrganizationIds,
      roles: row.audRoles,
    },
    spotlights: row.spotlights.map((spot) => {
      const unit = spot.department ?? spot.district;
      return {
        id: spot.id,
        weekOf: jerusalemDay(spot.weekOf),
        unit: unit
          ? { kind: spot.department ? "department" : "district", id: unit.id, nameHe: unit.nameHe, nameEn: unit.nameEn }
          : null,
        noteHe: spot.noteHe,
      };
    }),
    isLive: isLive(row, now),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function plain(value: object): Record<string, unknown> {
  return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
}

function monthOfNow(now: Date): string {
  return jerusalemDay(now).slice(0, 7);
}

function previousMonth(month: string): string {
  const [year, index] = month.split("-").map(Number);
  return index === 1 ? `${year! - 1}-12` : `${year}-${String(index! - 1).padStart(2, "0")}`;
}

function rangeOf(window: { startsAt: Date; endsAt: Date }) {
  return { gte: window.startsAt, lt: window.endsAt };
}
