import { setRequestLocale } from "next-intl/server";
import type { DashboardRange, ThemeAnalytics, WorldMetrics } from "@moch/contracts";
import { DashboardRangeSchema } from "@moch/contracts";
import { WorldMetricsView } from "@/components/world/WorldMetricsView";
import { ThemeAnalyticsCard } from "@/components/theme/ThemeAnalyticsCard";
import { serverFetch, serverFetchOrLogin } from "@/lib/api";

export default async function AnalyticsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);

  const range: DashboardRange = DashboardRangeSchema.catch("30d").parse(query.range);
  const [initial, theme] = await Promise.all([
    serverFetchOrLogin<WorldMetrics>(`/admin/world/metrics?range=${range}`, locale),
    // The theme block is extra: if it fails, the rest of the page still renders.
    serverFetch<ThemeAnalytics>("/admin/theme-analytics").catch(() => null),
  ]);

  return (
    <div className="space-y-8">
      <ThemeAnalyticsCard data={theme} />
      <WorldMetricsView initial={initial} initialRange={range} />
    </div>
  );
}
