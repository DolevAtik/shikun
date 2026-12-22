import type { MonthlyThemeSectionData } from "@moch/contracts";
import { Card, Chip, SectionHeader } from "@moch/ui";
import { ChevronLeft, ChevronRight, Users } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ICONS } from "@/components/icons";
import { Link } from "@/i18n/routing";
import { THEME_ANCHOR } from "@/lib/theme-shared";
import { ThemeMosaic } from "./ThemeMosaic";
import { ThemeViewBeacon } from "./ThemeViewBeacon";

/**
 * Home's MONTHLY_THEME section. Each part is optional and drawn only when the
 * server sent it: this week's unit, one story, and the shared goal. Every part
 * leads somewhere real — the directory, the story, the act that moves the mosaic.
 */
export async function ThemeSection({
  data,
  title,
  locale,
}: {
  data: MonthlyThemeSectionData;
  title: string | null;
  locale: string;
}) {
  const t = await getTranslations("theme");
  const { theme, spotlight, story, goal } = data;
  const Icon = ICONS[theme.icon] ?? Users;
  const he = locale === "he";
  const Arrow = he ? ChevronLeft : ChevronRight;

  return (
    <section id={THEME_ANCHOR} className="scroll-mt-28 px-4 py-3">
      <ThemeViewBeacon slug={theme.slug} />
      <SectionHeader title={title ?? t("section.title")} />
      <Card className="overflow-hidden">
        <div className="flex items-start gap-3 border-b border-border bg-[var(--theme-accent-soft)] p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-[var(--theme-accent)]">
            <Icon aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-lg font-bold leading-tight text-[var(--theme-accent)]">{he ? theme.nameHe : theme.nameEn}</p>
            <p className="mt-0.5 text-sm text-[var(--theme-accent)]">{he ? theme.taglineHe : theme.taglineEn}</p>
          </div>
        </div>

        <div className="flex flex-col divide-y divide-border">
          {spotlight ? (
            <div className="p-4">
              <p className="text-xs font-medium text-content-muted">{t("section.spotlightKicker")}</p>
              <h3 className="mt-0.5 font-semibold text-content">
                {t("section.spotlight", { unit: he ? spotlight.unit.nameHe : spotlight.unit.nameEn })}
              </h3>
              {spotlight.aboutHe ? <p className="mt-1 text-sm text-content-muted">{spotlight.aboutHe}</p> : null}
              {spotlight.noteHe ? <p className="mt-2 text-sm text-content">{spotlight.noteHe}</p> : null}
              {spotlight.askAboutHe.length ? (
                <div className="mt-2">
                  <p className="text-xs text-content-muted">{t("section.askAbout")}</p>
                  <ul className="mt-1 flex flex-wrap gap-1.5">
                    {spotlight.askAboutHe.map((topic) => (
                      <li key={topic}>
                        <Chip>{topic}</Chip>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <Link
                href="/services/units"
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline"
              >
                {t("section.directory")}
                <Arrow aria-hidden="true" className="size-4" />
              </Link>
            </div>
          ) : null}

          {story ? (
            <Link
              href={`/feed/${story.id}`}
              className="block p-4 hover:bg-surface-tint focus-visible:outline-none focus-visible:shadow-focus"
            >
              <p className="text-xs font-medium text-content-muted">{t("section.storyKicker")}</p>
              <h3 className="mt-0.5 font-semibold leading-snug text-content">{story.title}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-content-muted">{story.excerpt}</p>
              {story.partners.length ? (
                <p className="mt-2 text-xs text-content-muted">
                  {t("partners", { names: story.partners.join(" · ") })}
                </p>
              ) : null}
            </Link>
          ) : null}

          {goal ? (
            <div className="p-4">
              <p className="mb-2 text-xs font-medium text-content-muted">{t("section.goalKicker")}</p>
              <ThemeMosaic goal={goal} locale={locale} />
            </div>
          ) : null}
        </div>
      </Card>
    </section>
  );
}
