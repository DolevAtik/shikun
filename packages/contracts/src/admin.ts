import { z } from "zod";
import { AudienceSchema } from "./audience";
import { ChannelSlugSchema, ContentKindSchema, ContentStatusSchema } from "./feed";
import { AlertSeveritySchema, HomeSectionTypeSchema } from "./home";
import { arrayParam, ListQuerySchema, pageOf } from "./list";
import { DistrictCodeSchema } from "./org";
import { RoleSchema } from "./roles";

/**
 * A single number on the Dashboard.
 *
 * `value` is nullable, and that nullability is the point. Nothing in this
 * platform has ever logged a page view, so on the day the console ships there is
 * no honest answer to "daily active users" — there is only "we started counting
 * on Monday". A tile whose value is null carries `collectingSince` instead, and
 * the UI says so.
 *
 * The alternative — seeding a plausible-looking DAU curve — is the kind of thing
 * that ends a government project.
 */
export const StatSchema = z.object({
  key: z.string(),
  value: z.number().nullable(),
  /** Percentage change against the previous window of the same length. */
  changePct: z.number().nullable(),
  /** Set only when `value` is null because telemetry has not accumulated yet. */
  collectingSince: z.string().nullable(),
});
export type Stat = z.infer<typeof StatSchema>;

export const TimeSeriesPointSchema = z.object({
  date: z.string(),
  value: z.number(),
});
export type TimeSeriesPoint = z.infer<typeof TimeSeriesPointSchema>;

export const DashboardRangeSchema = z.enum(["7d", "30d", "90d"]);
export type DashboardRange = z.infer<typeof DashboardRangeSchema>;

export const TopContentSchema = z.object({
  id: z.string(),
  title: z.string(),
  kind: ContentKindSchema,
  comments: z.number(),
  likes: z.number(),
});

export const TopGroupSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** A CSS custom property name, never a hex — see tokens.css. */
  color: z.string().nullable(),
  score: z.number(),
});

export const UpcomingEventSchema = z.object({
  id: z.string(),
  title: z.string(),
  startsAt: z.string(),
  location: z.string().nullable(),
  registrations: z.number(),
  capacity: z.number().nullable(),
});

export const RecentActivitySchema = z.object({
  id: z.string(),
  action: z.string(),
  actor: z.string(),
  summary: z.string(),
  at: z.string(),
});

export const AdminDashboardSchema = z.object({
  range: DashboardRangeSchema,
  stats: z.array(StatSchema),
  communityActivity: z.array(TimeSeriesPointSchema),
  contentByStatus: z.array(z.object({ status: ContentStatusSchema, count: z.number() })),
  topContent: z.array(TopContentSchema),
  topDistricts: z.array(TopGroupSchema),
  topDepartments: z.array(TopGroupSchema),
  upcomingEvents: z.array(UpcomingEventSchema),
  recentActivity: z.array(RecentActivitySchema),
});
export type AdminDashboard = z.infer<typeof AdminDashboardSchema>;

/** Global search — one endpoint, results grouped by the thing they are. */
export const SearchHitSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string().nullable(),
  href: z.string(),
});

export const SearchGroupSchema = z.object({
  group: z.enum(["content", "employees", "districts", "departments", "media"]),
  items: z.array(SearchHitSchema),
});

export const SearchResponseSchema = z.object({
  groups: z.array(SearchGroupSchema),
});
export type SearchResponse = z.infer<typeof SearchResponseSchema>;

/** One beacon event from the employee app. Cap the batch so a stuck tab cannot flood the API. */
export const AnalyticsEventInputSchema = z.object({
  type: z.string().min(1).max(64),
  sessionId: z.string().min(1).max(64),
  entityType: z.string().max(64).optional(),
  entityId: z.string().max(64).optional(),
  props: z.record(z.unknown()).optional(),
  ts: z.string().datetime().optional(),
});

export const IngestEventsSchema = z.object({
  events: z.array(AnalyticsEventInputSchema).min(1).max(50),
});
export type IngestEventsRequest = z.infer<typeof IngestEventsSchema>;

// ─── Content CMS ─────────────────────────────────────────────────────────────

export const AdminContentSortSchema = z.enum([
  "updatedAt",
  "publishedAt",
  "title",
  "createdAt",
]);
export type AdminContentSort = z.infer<typeof AdminContentSortSchema>;

export const AdminContentListQuerySchema = ListQuerySchema.extend({
  sort: AdminContentSortSchema.default("updatedAt"),
  kind: arrayParam(ContentKindSchema),
  status: arrayParam(ContentStatusSchema),
  districtId: z.string().optional(),
});
export type AdminContentListQuery = z.infer<typeof AdminContentListQuerySchema>;

export const AdminContentListItemSchema = z.object({
  id: z.string(),
  kind: ContentKindSchema,
  status: ContentStatusSchema,
  title: z.string().nullable(),
  isPinned: z.boolean(),
  publishedAt: z.string().nullable(),
  updatedAt: z.string(),
  authorName: z.string().nullable(),
  districtName: z.string().nullable(),
  districtColor: z.string().nullable(),
});
export type AdminContentListItem = z.infer<typeof AdminContentListItemSchema>;

export const AdminContentPageSchema = pageOf(AdminContentListItemSchema);
export type AdminContentPage = z.infer<typeof AdminContentPageSchema>;

export const TrainingFormatSchema = z.enum(["ONLINE", "IN_PERSON", "HYBRID"]);
export type TrainingFormat = z.infer<typeof TrainingFormatSchema>;

export const AdminContentDetailSchema = z.object({
  id: z.string(),
  kind: ContentKindSchema,
  status: ContentStatusSchema,
  title: z.string().nullable(),
  body: z.string().nullable(),
  isPinned: z.boolean(),
  publishedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  authorId: z.string().nullable(),
  authorName: z.string().nullable(),
  districtId: z.string().nullable(),
  districtName: z.string().nullable(),
  audience: AudienceSchema,
  /** Who worked on it. Two or more make it a collaboration. */
  partnerDepartmentIds: z.array(z.string()).default([]),
  partnerDistrictIds: z.array(z.string()).default([]),
  /** Tag slugs. The monthly theme marks its content with one. */
  tags: z.array(z.string()).default([]),
  summary: z.string().nullable(),
  /** The card image of an announcement, event, or CEO message. */
  imageUrl: z.string().nullable(),
  channelSlug: z.string().nullable(),
  // Kind-specific fields. Null when the kind does not have them.
  severity: AlertSeveritySchema.nullable(),
  href: z.string().nullable(),
  expiresAt: z.string().nullable(),
  startsAt: z.string().nullable(),
  endsAt: z.string().nullable(),
  location: z.string().nullable(),
  isOnline: z.boolean().nullable(),
  capacity: z.number().nullable(),
  format: TrainingFormatSchema.nullable(),
  departmentId: z.string().nullable(),
  closesAt: z.string().nullable(),
  isInternal: z.boolean().nullable(),
  videoUrl: z.string().nullable(),
  thumbnailUrl: z.string().nullable(),
  durationSeconds: z.number().nullable(),
  isVideoOfWeek: z.boolean().nullable(),
  registrationCount: z.number(),
});
export type AdminContentDetail = z.infer<typeof AdminContentDetailSchema>;

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();
const optionalDate = z.string().datetime().nullable().optional();

/**
 * The fields a kind's detail table carries, flat, so one form and one PATCH
 * cover every kind. The repository writes only the ones the item's kind has.
 */
const ContentDetailFields = {
  summary: optionalText(500),
  imageUrl: optionalText(2_000),
  severity: AlertSeveritySchema.optional(),
  href: optionalText(2_000),
  expiresAt: optionalDate,
  startsAt: z.string().datetime().optional(),
  endsAt: optionalDate,
  location: optionalText(200),
  isOnline: z.boolean().optional(),
  capacity: z.number().int().min(1).max(100_000).nullable().optional(),
  format: TrainingFormatSchema.optional(),
  departmentId: z.string().nullable().optional(),
  closesAt: optionalDate,
  isInternal: z.boolean().optional(),
  videoUrl: optionalText(2_000),
  thumbnailUrl: optionalText(2_000),
  durationSeconds: z.number().int().min(0).max(86_400).nullable().optional(),
  isVideoOfWeek: z.boolean().optional(),
  partnerDepartmentIds: z.array(z.string()).max(20).optional(),
  partnerDistrictIds: z.array(z.string()).max(5).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
};

export const CreateAdminContentSchema = z
  .object({
    kind: ContentKindSchema,
    title: z.string().trim().min(1).max(200),
    body: z.string().trim().max(20_000).optional(),
    districtId: z.string().nullable().optional(),
    audience: AudienceSchema.optional(),
    channelSlug: ChannelSlugSchema.optional(),
    isPinned: z.boolean().optional(),
    /**
     * With `publish`, a future date schedules the item: it is PUBLISHED but
     * invisible until then, because employee queries filter publishedAt <= now.
     */
    publishedAt: z.string().datetime().nullable().optional(),
    /** Publish on save. Without it the item is saved as a draft. */
    publish: z.boolean().optional(),
    ...ContentDetailFields,
  })
  .superRefine((input, ctx) => {
    const require = (field: keyof typeof input, message: string) => {
      const value = input[field];
      if (value === undefined || value === null || value === "") {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: [field], message });
      }
    };
    if (input.kind === "EVENT" || input.kind === "TRAINING") require("startsAt", "נדרש מועד התחלה");
    if (input.kind === "TRAINING") require("format", "נדרש אופן ההדרכה");
    if (input.kind === "VIDEO") require("videoUrl", "נדרש קישור לסרטון");
  });
export type CreateAdminContent = z.infer<typeof CreateAdminContentSchema>;

export const UpdateAdminContentSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  body: z.string().trim().max(20_000).nullable().optional(),
  districtId: z.string().nullable().optional(),
  audience: AudienceSchema.optional(),
  isPinned: z.boolean().optional(),
  publishedAt: z.string().datetime().nullable().optional(),
  channelSlug: ChannelSlugSchema.optional(),
  ...ContentDetailFields,
});
export type UpdateAdminContent = z.infer<typeof UpdateAdminContentSchema>;

export const BulkContentActionSchema = z.object({
  ids: z.array(z.string()).min(1).max(100),
  action: z.enum(["archive", "publish", "unpublish", "pin", "unpin"]),
});
export type BulkContentAction = z.infer<typeof BulkContentActionSchema>;

// ─── Home layout ─────────────────────────────────────────────────────────────

export const AdminHomeSectionSchema = z.object({
  id: z.string(),
  type: HomeSectionTypeSchema,
  order: z.number(),
  title: z.string().nullable(),
  isEnabled: z.boolean(),
  maxItems: z.number().nullable(),
  audience: AudienceSchema,
});
export type AdminHomeSection = z.infer<typeof AdminHomeSectionSchema>;

export const AdminHomeSectionsSchema = z.object({
  sections: z.array(AdminHomeSectionSchema),
});
export type AdminHomeSections = z.infer<typeof AdminHomeSectionsSchema>;

export const UpdateHomeSectionsSchema = z.object({
  sections: z
    .array(
      z.object({
        id: z.string(),
        order: z.number().int().min(0),
        isEnabled: z.boolean(),
        title: z.string().trim().max(100).nullable().optional(),
        maxItems: z.number().int().min(1).max(20).nullable().optional(),
        /** Who sees the section at all. Omitted leaves it as it is. */
        audience: AudienceSchema.optional(),
      }),
    )
    .min(1),
});
export type UpdateHomeSections = z.infer<typeof UpdateHomeSectionsSchema>;

// ─── Employees ───────────────────────────────────────────────────────────────

// No "last login" sort: the User model does not record one, and inventing a
// column to fill a UI affordance is the same dishonesty the Dashboard avoids.
export const AdminEmployeeSortSchema = z.enum(["name", "startedAt"]);
export type AdminEmployeeSort = z.infer<typeof AdminEmployeeSortSchema>;

export const AdminEmployeeListQuerySchema = ListQuerySchema.extend({
  sort: AdminEmployeeSortSchema.default("name"),
  role: arrayParam(RoleSchema),
  districtId: z.string().optional(),
  departmentId: z.string().optional(),
  /** "true" shows only deactivated accounts; omitted shows active ones. */
  inactive: z
    .union([z.boolean(), z.enum(["true", "false"])])
    .optional()
    .transform((v) => v === true || v === "true"),
});
export type AdminEmployeeListQuery = z.infer<typeof AdminEmployeeListQuerySchema>;

export const AdminEmployeeListItemSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  initials: z.string(),
  email: z.string(),
  avatarUrl: z.string().nullable(),
  title: z.string().nullable(),
  roles: z.array(RoleSchema),
  districtName: z.string().nullable(),
  districtColor: z.string().nullable(),
  departmentName: z.string().nullable(),
  isActive: z.boolean(),
  startedAt: z.string().nullable(),
});
export type AdminEmployeeListItem = z.infer<typeof AdminEmployeeListItemSchema>;

export const AdminEmployeePageSchema = pageOf(AdminEmployeeListItemSchema);
export type AdminEmployeePage = z.infer<typeof AdminEmployeePageSchema>;

export const AdminEmployeeDetailSchema = AdminEmployeeListItemSchema.extend({
  departmentId: z.string().nullable(),
  districtId: z.string().nullable(),
  phone: z.string().nullable(),
  bio: z.string().nullable(),
  organizationName: z.string().nullable(),
  /** Counts that make the profile useful without a second request. */
  authoredCount: z.number(),
  commentCount: z.number(),
});
export type AdminEmployeeDetail = z.infer<typeof AdminEmployeeDetailSchema>;

// ─── Districts ───────────────────────────────────────────────────────────────

export const AdminDistrictSchema = z.object({
  id: z.string(),
  code: DistrictCodeSchema,
  nameHe: z.string(),
  nameEn: z.string(),
  /** A CSS custom property name, never a hex. */
  color: z.string(),
  employeeCount: z.number(),
  contentCount: z.number(),
  projectCount: z.number(),
  managerName: z.string().nullable(),
});
export type AdminDistrict = z.infer<typeof AdminDistrictSchema>;

export const AdminDistrictsSchema = z.object({
  districts: z.array(AdminDistrictSchema),
});
export type AdminDistricts = z.infer<typeof AdminDistrictsSchema>;

// ─── Audit log ───────────────────────────────────────────────────────────────

export const AuditListQuerySchema = ListQuerySchema.extend({
  action: z.string().max(64).optional(),
  entityType: z.string().max(64).optional(),
  actorId: z.string().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});
export type AuditListQuery = z.infer<typeof AuditListQuerySchema>;

export const AuditLogItemSchema = z.object({
  id: z.string(),
  action: z.string(),
  actorEmail: z.string(),
  entityType: z.string(),
  entityId: z.string(),
  summary: z.string(),
  before: z.unknown().nullable(),
  after: z.unknown().nullable(),
  ip: z.string().nullable(),
  createdAt: z.string(),
});
export type AuditLogItem = z.infer<typeof AuditLogItemSchema>;

export const AuditLogPageSchema = pageOf(AuditLogItemSchema);
export type AuditLogPage = z.infer<typeof AuditLogPageSchema>;

/** The distinct action verbs present in the log, for the filter dropdown. */
export const AuditFacetsSchema = z.object({
  actions: z.array(z.string()),
  entityTypes: z.array(z.string()),
});
export type AuditFacets = z.infer<typeof AuditFacetsSchema>;
