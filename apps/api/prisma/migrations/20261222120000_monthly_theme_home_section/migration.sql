-- Home shows the monthly theme only if its layout has a MONTHLY_THEME section, and the
-- console can reorder sections but not add one. Databases seeded before the theme engine
-- have none, so add it once, right after the greeting. Idempotent: does nothing when the
-- section already exists. The section renders nothing while no theme is live.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "HomeSectionConfig" WHERE "type" = 'MONTHLY_THEME') THEN
    UPDATE "HomeSectionConfig" SET "order" = "order" + 1 WHERE "order" >= 1;
    INSERT INTO "HomeSectionConfig" ("id", "type", "order", "isEnabled")
    VALUES ('home_monthly_theme', 'MONTHLY_THEME', 1, true);
  END IF;
END $$;
