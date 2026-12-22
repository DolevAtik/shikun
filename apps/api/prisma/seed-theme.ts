/**
 * Adds this month's theme ("יחד בונים") to a database that already has data —
 * production included. Unlike seed.ts it never resets anything: it only adds
 * rows and fills empty fields, and it does nothing if the month already has a
 * theme. Run with the session-pooler string in both variables:
 *
 *   DATABASE_URL=<session> DIRECT_URL=<session> pnpm --filter @moch/api db:seed:theme
 */
import { PrismaClient } from "@prisma/client";
import { jerusalemMonth, seedCollaborationTheme } from "./theme-seed";

const prisma = new PrismaClient();

/** The three recognitions the original seed made without a giver: who said them. */
const GIVERLESS: Record<string, number> = {
  "העבירה סדנה על תכנון סטטוטורי לכל רכזי התכנון במחוזות": 15,
  "חיבר בין מחוז דרום למטה בפרויקט נווה מדבר": 23,
  "יזם את אוטומציית דוחות הפיקוח שחסכה כ-30 שעות עבודה בחודש": 31,
};

async function main() {
  const month = jerusalemMonth(new Date());
  const existing = await prisma.monthlyTheme.findUnique({ where: { month } });
  if (existing) {
    console.log(`A theme already exists for ${month} ("${existing.nameHe}", ${existing.status}). Nothing changed.`);
    return;
  }

  const [users, districts, departments, channels] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.district.findMany(),
    prisma.department.findMany(),
    prisma.channel.findMany({ select: { id: true, slug: true } }),
  ]);
  console.log(`Found ${users.length} users, ${departments.length} departments, ${districts.length} districts.`);

  // The Home section itself comes from migration 20261222120000_monthly_theme_home_section.
  await seedCollaborationTheme(prisma, { users, districts, departments, channels });
  console.log(`Created the theme for ${month}: unit cards, helpers, stories, joint sessions, thanks and spotlights.`);

  // Every thanks on the wall has someone who said it.
  for (const [reason, index] of Object.entries(GIVERLESS)) {
    const row = await prisma.recognition.findFirst({ where: { reason, giverId: null } });
    const giver = users[index % users.length];
    if (!row || !giver || giver.id === row.recipientId) continue;
    const recipient = users.find((u) => u.id === row.recipientId);
    const crossUnit =
      !!recipient &&
      (giver.departmentId !== recipient.departmentId ||
        giver.districtId !== recipient.districtId ||
        giver.organizationId !== recipient.organizationId);
    await prisma.recognition.update({ where: { id: row.id }, data: { giverId: giver.id, crossUnit } });
    console.log(`Gave a giver to: ${reason}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
