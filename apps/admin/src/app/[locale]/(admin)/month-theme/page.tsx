import { setRequestLocale } from "next-intl/server";
import type { AdminThemeList, AdminUnitList } from "@moch/contracts";
import { ThemeConsole } from "@/components/theme/ThemeConsole";
import { serverFetchOrLogin } from "@/lib/api";

export default async function MonthThemePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [themes, units] = await Promise.all([
    serverFetchOrLogin<AdminThemeList>("/admin/themes", locale),
    serverFetchOrLogin<AdminUnitList>("/admin/units", locale),
  ]);

  return <ThemeConsole initial={themes} units={units} />;
}
