"use client";

import { useLocale, useTranslations } from "next-intl";
import type { ThemeAnalytics } from "@moch/contracts";
import { Card } from "@/components/ui/card";

/**
 * The theme on the Analytics page: Ministry-wide totals only. No list of
 * units by performance and no per-person numbers — the same promise the
 * employee app makes.
 */
export function ThemeAnalyticsCard({ data }: { data: ThemeAnalytics | null }) {
  const t = useTranslations("monthTheme.analytics");
  const locale = useLocale();
  if (!data) return null;
  const number = (value: number) => new Intl.NumberFormat(locale === "en" ? "en-US" : "he-IL").format(value);

  if (!data.theme) {
    return (
      <Card className="mx-auto max-w-6xl p-5">
        <p className="text-sm text-content-muted">{t("none")}</p>
      </Card>
    );
  }

  const stats: { label: string; value: string; sub?: string }[] = [
    { label: t("thanks"), value: number(data.crossUnitThanks.thisMonth), sub: t("thanksPrev", { count: number(data.crossUnitThanks.previousMonth) }) },
    { label: t("reads"), value: number(data.themeReads) },
    {
      label: t("joint"),
      value: number(data.jointSessions.registered + data.jointSessions.attended),
      sub: t("jointValue", { registered: number(data.jointSessions.registered), attended: number(data.jointSessions.attended) }),
    },
    { label: t("units"), value: number(data.unitsTookPart) },
    { label: t("views"), value: number(data.sectionViews) },
    { label: t("directory"), value: number(data.directoryOpens) },
  ];
  if (data.goal) stats.push({ label: t("goal"), value: t("goalValue", { done: number(data.goal.done), target: number(data.goal.target) }) });

  return (
    <section className="mx-auto max-w-6xl space-y-3">
      <h2 className="text-lg font-semibold text-content">{t("title", { name: data.theme.nameHe })}</h2>
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="p-4">
            <dt className="text-sm text-content-muted">{stat.label}</dt>
            <dd className="mt-1 text-2xl font-semibold text-content">{stat.value}</dd>
            {stat.sub ? <dd className="mt-0.5 text-xs text-content-muted">{stat.sub}</dd> : null}
          </Card>
        ))}
      </dl>
    </section>
  );
}
