-- Monthly theme engine and the first theme, collaboration between units.
-- Plan: docs/planning/monthly-theme-collaboration.md. Additive only.

ALTER TYPE "BadgeKey" ADD VALUE 'BRIDGE_BUILDER';
ALTER TYPE "HomeSectionType" ADD VALUE 'MONTHLY_THEME';

CREATE TYPE "ThemeStatus" AS ENUM ('DRAFT', 'SCHEDULED');

-- The unit directory.
ALTER TABLE "Department" ADD COLUMN "aboutHe" TEXT,
ADD COLUMN "aboutEn" TEXT,
ADD COLUMN "askAboutHe" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "contactEmail" TEXT,
ADD COLUMN "contactPhone" TEXT;

ALTER TABLE "District" ADD COLUMN "aboutHe" TEXT,
ADD COLUMN "aboutEn" TEXT,
ADD COLUMN "askAboutHe" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "contactEmail" TEXT,
ADD COLUMN "contactPhone" TEXT;

-- "Ask me about", opt-in.
ALTER TABLE "User" ADD COLUMN "askMeAbout" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Who worked on it (partners), as opposed to who sees it (audience).
ALTER TABLE "ContentItem" ADD COLUMN "partnerDepartmentIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "partnerDistrictIds" TEXT[] DEFAULT ARRAY[]::TEXT[];

ALTER TABLE "Project" ADD COLUMN "partnerDepartmentIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "partnerDistrictIds" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- A snapshot taken when the thanks is given.
ALTER TABLE "Recognition" ADD COLUMN "crossUnit" BOOLEAN NOT NULL DEFAULT false;

-- Backfill from today's units. Approximate for old rows: someone who moved
-- since is compared by where they are now. Same rule as cross-unit.ts —
-- a person with no unit at all never counts.
UPDATE "Recognition" r
SET "crossUnit" = true
FROM "User" g, "User" t
WHERE r."giverId" = g."id"
  AND r."recipientId" = t."id"
  AND (g."departmentId" IS NOT NULL OR g."districtId" IS NOT NULL OR g."organizationId" IS NOT NULL)
  AND (t."departmentId" IS NOT NULL OR t."districtId" IS NOT NULL OR t."organizationId" IS NOT NULL)
  AND (
    g."departmentId" IS DISTINCT FROM t."departmentId"
    OR g."districtId" IS DISTINCT FROM t."districtId"
    OR g."organizationId" IS DISTINCT FROM t."organizationId"
  );

CREATE TABLE "MonthlyTheme" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "status" "ThemeStatus" NOT NULL DEFAULT 'DRAFT',
    "nameHe" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "taglineHe" TEXT NOT NULL,
    "taglineEn" TEXT NOT NULL,
    "accent" TEXT NOT NULL DEFAULT 'brand',
    "icon" TEXT NOT NULL DEFAULT 'users',
    "tagSlug" TEXT,
    "surfaces" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "goalTarget" INTEGER,
    "goalRewardHe" TEXT,
    "audDepartmentIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "audDistrictIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "audOrganizationIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "audRoles" "Role"[] DEFAULT ARRAY[]::"Role"[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyTheme_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MonthlyTheme_month_key" ON "MonthlyTheme"("month");
CREATE INDEX "MonthlyTheme_status_startsAt_endsAt_idx" ON "MonthlyTheme"("status", "startsAt", "endsAt");

CREATE TABLE "MonthlyThemeSpotlight" (
    "id" TEXT NOT NULL,
    "themeId" TEXT NOT NULL,
    "weekOf" TIMESTAMP(3) NOT NULL,
    "departmentId" TEXT,
    "districtId" TEXT,
    "noteHe" TEXT,
    "storyContentId" TEXT,

    CONSTRAINT "MonthlyThemeSpotlight_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MonthlyThemeSpotlight_themeId_weekOf_key" ON "MonthlyThemeSpotlight"("themeId", "weekOf");

ALTER TABLE "MonthlyThemeSpotlight" ADD CONSTRAINT "MonthlyThemeSpotlight_themeId_fkey" FOREIGN KEY ("themeId") REFERENCES "MonthlyTheme"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MonthlyThemeSpotlight" ADD CONSTRAINT "MonthlyThemeSpotlight_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MonthlyThemeSpotlight" ADD CONSTRAINT "MonthlyThemeSpotlight_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE CASCADE ON UPDATE CASCADE;
