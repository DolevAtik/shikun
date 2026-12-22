"use client";

import type { ThemeProgress } from "@moch/contracts";
import { Card, SectionHeader } from "@moch/ui";
import { CheckCircle2, ChevronLeft, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { ThemeMosaic } from "@/components/theme/ThemeMosaic";
import { Link } from "@/i18n/routing";

/**
 * The monthly theme as it touches me: whether I took part (one real act —
 * never a count, never compared), and the Ministry's shared mosaic. Sits next
 * to the department quest; gone the day the theme ends.
 */
export function ThemeQuest({ theme }: { theme: ThemeProgress | null }) {
  const t = useTranslations("theme");
  const locale = useLocale();
  if (!theme) return null;
  const name = locale === "en" ? theme.nameEn : theme.nameHe;

  return (
    <section id="month-theme-world" className="scroll-mt-20">
      <SectionHeader title={t("section.title")} titleClassName="text-lg" />
      <Card className="flex flex-col gap-4 p-5 shadow-md sm:p-6">
        <p className={theme.participated ? "flex items-start gap-2 font-semibold text-success" : "flex items-start gap-2 text-content"}>
          {theme.participated ? (
            <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          ) : (
            <Users aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand" />
          )}
          {theme.participated ? t("myWorld.participated", { name }) : t("myWorld.notYet", { name })}
        </p>
        {theme.goal ? (
          <div>
            <p className="mb-2 text-sm font-semibold text-content">{t("myWorld.mosaicTitle")}</p>
            <ThemeMosaic goal={theme.goal} locale={locale} />
          </div>
        ) : null}
        {theme.tagSlug ? (
          <Link
            href={{ pathname: "/feed", query: { tag: theme.tagSlug } }}
            className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-semibold text-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
          >
            {t("myWorld.read")}
            <ChevronLeft aria-hidden="true" className="size-4 ltr:rotate-180" />
          </Link>
        ) : null}
      </Card>
    </section>
  );
}
