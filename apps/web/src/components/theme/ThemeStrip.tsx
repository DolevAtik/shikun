import type { MonthlyTheme } from "@moch/contracts";
import { Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { ICONS } from "@/components/icons";
import { Link } from "@/i18n/routing";
import { THEME_ANCHOR } from "@/lib/theme-shared";

/**
 * One quiet line under the header while a monthly theme is live: its icon, its
 * name, and — when there is room — its tagline. It leads to the theme's place
 * on Home. No badge, no count, no urgency.
 */
export function ThemeStrip({ theme, locale }: { theme: MonthlyTheme; locale: string }) {
  const t = useTranslations("theme");
  const Icon = ICONS[theme.icon] ?? Users;
  const name = locale === "he" ? theme.nameHe : theme.nameEn;
  const tagline = locale === "he" ? theme.taglineHe : theme.taglineEn;

  return (
    <div className="bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]">
      <Link
        href={`/#${THEME_ANCHOR}`}
        className="mx-auto flex h-8 max-w-5xl items-center gap-2 px-4 text-xs font-medium hover:underline focus-visible:outline-none focus-visible:shadow-focus sm:px-6"
      >
        <Icon aria-hidden="true" className="size-3.5 shrink-0" />
        <span className="shrink-0">{t("strip", { name })}</span>
        <span aria-hidden="true" className="hidden opacity-60 sm:inline">
          ·
        </span>
        <span className="hidden truncate font-normal sm:inline">{tagline}</span>
      </Link>
    </div>
  );
}
