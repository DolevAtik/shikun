import { z } from "zod";
import { AudienceSchema } from "./audience";

/**
 * A monthly theme — layer A of docs/planning/monthly-theme-collaboration.md.
 *
 * The engine knows nothing about any particular theme. A theme is a row: a
 * month, a window, a name, an accent from a closed list, the surfaces it shows
 * on, a tag that marks its content, and an optional shared Ministry goal.
 */

/** Accents are names of tokens that already exist and are contrast-checked. Never a hex. */
export const THEME_ACCENTS = ["brand", "teal", "violet", "green", "amber", "blue", "red"] as const;
export const ThemeAccentSchema = z.enum(THEME_ACCENTS);
export type ThemeAccent = z.infer<typeof ThemeAccentSchema>;

/** Where a theme may show. The console can switch one off without switching off the theme. */
export const THEME_SURFACES = ["header", "login", "home", "feed", "services", "myWorld", "profile"] as const;
export const ThemeSurfaceSchema = z.enum(THEME_SURFACES);
export type ThemeSurface = z.infer<typeof ThemeSurfaceSchema>;

/** Icons the employee app can draw (a subset of its icon map). */
export const THEME_ICONS = ["users", "building", "landmark", "lightbulb", "award", "book-open", "map", "megaphone"] as const;
export const ThemeIconSchema = z.enum(THEME_ICONS);
export type ThemeIcon = z.infer<typeof ThemeIconSchema>;

export const ThemeSlugSchema = z
  .string()
  .trim()
  .regex(/^[a-z][a-z0-9-]{1,30}$/, "אותיות לועזיות קטנות, ספרות ומקף");

/** The live theme, as the employee app gets it. */
export const MonthlyThemeSchema = z.object({
  slug: z.string(),
  month: z.string(),
  nameHe: z.string(),
  nameEn: z.string(),
  taglineHe: z.string(),
  taglineEn: z.string(),
  accent: ThemeAccentSchema,
  icon: ThemeIconSchema,
  tagSlug: z.string().nullable(),
  surfaces: z.array(ThemeSurfaceSchema),
  endsAt: z.string(),
});
export type MonthlyTheme = z.infer<typeof MonthlyThemeSchema>;

export const CurrentThemeSchema = z.object({ theme: MonthlyThemeSchema.nullable() });
export type CurrentTheme = z.infer<typeof CurrentThemeSchema>;

/** For the login screen: only a whole-Ministry theme, and only its words. */
export const PublicThemeSchema = z.object({
  theme: z
    .object({ nameHe: z.string(), nameEn: z.string(), taglineHe: z.string(), taglineEn: z.string() })
    .nullable(),
});
export type PublicTheme = z.infer<typeof PublicThemeSchema>;

/** A unit: a department (division, administration, bureau) or a district. */
export const UnitKindSchema = z.enum(["department", "district"]);
export type UnitKind = z.infer<typeof UnitKindSchema>;

export const UnitRefSchema = z.object({
  kind: UnitKindSchema,
  id: z.string(),
  nameHe: z.string(),
  nameEn: z.string(),
});
export type UnitRef = z.infer<typeof UnitRefSchema>;

/** The shared Ministry goal. A total and a target — never a per-unit or per-person share. */
export const ThemeGoalSchema = z.object({
  done: z.number().int(),
  target: z.number().int(),
  rewardHe: z.string().nullable(),
});
export type ThemeGoal = z.infer<typeof ThemeGoalSchema>;

export const ThemeSpotlightSchema = z.object({
  unit: UnitRefSchema,
  aboutHe: z.string().nullable(),
  askAboutHe: z.array(z.string()),
  noteHe: z.string().nullable(),
});
export type ThemeSpotlight = z.infer<typeof ThemeSpotlightSchema>;

export const ThemeStorySchema = z.object({
  id: z.string(),
  title: z.string(),
  excerpt: z.string(),
  partners: z.array(z.string()),
});
export type ThemeStory = z.infer<typeof ThemeStorySchema>;

/** The data of Home's MONTHLY_THEME section. Every part is optional and dropped when empty. */
export const MonthlyThemeSectionDataSchema = z.object({
  theme: MonthlyThemeSchema,
  spotlight: ThemeSpotlightSchema.nullable(),
  story: ThemeStorySchema.nullable(),
  goal: ThemeGoalSchema.nullable(),
});
export type MonthlyThemeSectionData = z.infer<typeof MonthlyThemeSectionDataSchema>;

/** העולם שלי: the theme as it touches the viewer. */
export const ThemeProgressSchema = z.object({
  slug: z.string(),
  nameHe: z.string(),
  nameEn: z.string(),
  tagSlug: z.string().nullable(),
  /** One qualifying act inside the window: a read of theme content, or a joint session. Thanks do not count. */
  participated: z.boolean(),
  goal: ThemeGoalSchema.nullable(),
});
export type ThemeProgress = z.infer<typeof ThemeProgressSchema>;

/** A past theme the viewer took part in. It stays as a memory. */
export const ThemeMemorySchema = z.object({
  month: z.string(),
  nameHe: z.string(),
  nameEn: z.string(),
});
export type ThemeMemory = z.infer<typeof ThemeMemorySchema>;

// ─── The unit directory ("למי פונים?") ─────────────────────────────────────

export const UnitDirectoryEntrySchema = z.object({
  kind: UnitKindSchema,
  id: z.string(),
  nameHe: z.string(),
  nameEn: z.string(),
  aboutHe: z.string(),
  askAboutHe: z.array(z.string()),
  contactEmail: z.string().nullable(),
  contactPhone: z.string().nullable(),
});
export type UnitDirectoryEntry = z.infer<typeof UnitDirectoryEntrySchema>;

/** Someone who chose to say what they can help with. */
export const HelperSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  initials: z.string(),
  avatarUrl: z.string().nullable(),
  title: z.string().nullable(),
  unitName: z.string().nullable(),
  askMeAbout: z.array(z.string()),
});
export type Helper = z.infer<typeof HelperSchema>;

export const UnitDirectorySchema = z.object({
  units: z.array(UnitDirectoryEntrySchema),
  helpers: z.array(HelperSchema),
});
export type UnitDirectory = z.infer<typeof UnitDirectorySchema>;

export const ASK_ME_ABOUT_MAX = 5;
export const AskMeAboutSchema = z.object({
  topics: z
    .array(z.string().trim().min(2, "לפחות 2 תווים").max(30, "עד 30 תווים"))
    .max(ASK_ME_ABOUT_MAX, `עד ${ASK_ME_ABOUT_MAX} נושאים`),
});
export type AskMeAbout = z.infer<typeof AskMeAboutSchema>;

// ─── Console ───────────────────────────────────────────────────────────────

export const ThemeStatusSchema = z.enum(["DRAFT", "SCHEDULED"]);
export type ThemeStatus = z.infer<typeof ThemeStatusSchema>;

export const AdminThemeSpotlightSchema = z.object({
  id: z.string(),
  weekOf: z.string(),
  unit: UnitRefSchema.nullable(),
  noteHe: z.string().nullable(),
});
export type AdminThemeSpotlight = z.infer<typeof AdminThemeSpotlightSchema>;

export const AdminThemeSchema = z.object({
  id: z.string(),
  slug: z.string(),
  month: z.string(),
  startsAt: z.string(),
  endsAt: z.string(),
  status: ThemeStatusSchema,
  nameHe: z.string(),
  nameEn: z.string(),
  taglineHe: z.string(),
  taglineEn: z.string(),
  accent: ThemeAccentSchema,
  icon: ThemeIconSchema,
  tagSlug: z.string().nullable(),
  surfaces: z.array(ThemeSurfaceSchema),
  goalTarget: z.number().int().nullable(),
  goalRewardHe: z.string().nullable(),
  audience: AudienceSchema,
  spotlights: z.array(AdminThemeSpotlightSchema),
  /** True when it is scheduled and the window holds now. */
  isLive: z.boolean(),
  updatedAt: z.string(),
});
export type AdminTheme = z.infer<typeof AdminThemeSchema>;

export const AdminThemeListSchema = z.object({ items: z.array(AdminThemeSchema) });
export type AdminThemeList = z.infer<typeof AdminThemeListSchema>;

export const UpsertThemeSchema = z
  .object({
    slug: ThemeSlugSchema,
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "חודש בפורמט YYYY-MM"),
    /** ISO; default to the month's bounds in Jerusalem when omitted. */
    startsAt: z.string().datetime().nullable().optional(),
    endsAt: z.string().datetime().nullable().optional(),
    status: ThemeStatusSchema,
    nameHe: z.string().trim().min(2).max(40),
    nameEn: z.string().trim().min(2).max(40),
    taglineHe: z.string().trim().min(2).max(90),
    taglineEn: z.string().trim().min(2).max(90),
    accent: ThemeAccentSchema,
    icon: ThemeIconSchema,
    tagSlug: z.string().trim().max(40).nullable(),
    surfaces: z.array(ThemeSurfaceSchema),
    goalTarget: z.number().int().min(1).max(100_000).nullable(),
    goalRewardHe: z.string().trim().max(120).nullable(),
    audience: AudienceSchema,
  })
  .superRefine((value, ctx) => {
    if (value.startsAt && value.endsAt && value.startsAt >= value.endsAt) {
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: "הסיום חייב להיות אחרי ההתחלה" });
    }
  });
export type UpsertTheme = z.infer<typeof UpsertThemeSchema>;

export const UpsertSpotlightSchema = z
  .object({
    /** YYYY-MM-DD of the Sunday. */
    weekOf: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    unitKind: UnitKindSchema,
    unitId: z.string().min(1),
    noteHe: z.string().trim().max(200).nullable(),
  });
export type UpsertSpotlight = z.infer<typeof UpsertSpotlightSchema>;

/** One unit's directory card, as the console edits it. */
export const AdminUnitSchema = z.object({
  kind: UnitKindSchema,
  id: z.string(),
  nameHe: z.string(),
  nameEn: z.string(),
  aboutHe: z.string().nullable(),
  aboutEn: z.string().nullable(),
  askAboutHe: z.array(z.string()),
  contactEmail: z.string().nullable(),
  contactPhone: z.string().nullable(),
  members: z.number().int(),
});
export type AdminUnit = z.infer<typeof AdminUnitSchema>;

export const AdminUnitListSchema = z.object({
  items: z.array(AdminUnitSchema),
  /** Active employees with neither a department nor a district — the cross-unit rule ignores them. */
  unassigned: z.number().int(),
});
export type AdminUnitList = z.infer<typeof AdminUnitListSchema>;

export const UpdateUnitSchema = z.object({
  aboutHe: z.string().trim().max(240).nullable(),
  aboutEn: z.string().trim().max(240).nullable(),
  askAboutHe: z.array(z.string().trim().min(2).max(40)).max(8),
  contactEmail: z.string().trim().email("כתובת לא תקינה").max(120).nullable(),
  contactPhone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[0-9+\-\s()*]*$/, "מספר טלפון לא תקין")
    .nullable(),
});
export type UpdateUnit = z.infer<typeof UpdateUnitSchema>;

/** The theme block on the console's Analytics page. Aggregates only; never a list of units by performance. */
export const ThemeAnalyticsSchema = z.object({
  theme: z.object({ nameHe: z.string(), month: z.string() }).nullable(),
  crossUnitThanks: z.object({
    thisMonth: z.number().int(),
    previousMonth: z.number().int(),
    byWeek: z.array(z.object({ weekOf: z.string(), count: z.number().int() })),
  }),
  themeReads: z.number().int(),
  jointSessions: z.object({ registered: z.number().int(), attended: z.number().int() }),
  sectionViews: z.number().int(),
  directoryOpens: z.number().int(),
  /** How many distinct units took part. A count, not a list. */
  unitsTookPart: z.number().int(),
  goal: ThemeGoalSchema.nullable(),
});
export type ThemeAnalytics = z.infer<typeof ThemeAnalyticsSchema>;
