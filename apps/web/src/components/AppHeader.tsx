"use client";

import type { MonthlyTheme } from "@moch/contracts";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { Avatar } from "@moch/ui";
import { HeaderSkyline } from "@/components/CityBackdrop";
import { ThemeStrip } from "@/components/theme/ThemeStrip";

interface AppHeaderProps {
  name: string;
  initials: string;
  avatarUrl: string | null;
  /** The live monthly theme, when its surfaces include the header. */
  theme?: MonthlyTheme | null;
}

export function AppHeader({ name, initials, avatarUrl, theme = null }: AppHeaderProps) {
  const t = useTranslations();
  const locale = useLocale();

  return (
    <header className="sticky top-0 z-30 bg-gradient-to-b from-[var(--header-from)] to-[var(--header-to)] text-[var(--on-header)]">
      <div className="mx-auto flex h-12 max-w-5xl items-center gap-2.5 px-4 sm:px-6">
        {/* The Ministry's own mark, on its own white plate — a government emblem
            should never sit directly on a colored field. */}
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white p-1">
          <img src="/ministry-logo.svg" alt="" className="size-full object-contain" />
        </span>

        {/* The Ministry's name is never abbreviated. Theme, language and sign-out
            live on the profile page so this line always renders in full. */}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-tight">{t("app.name")}</p>
          <p className="truncate text-xs leading-tight opacity-80">{t("app.shortName")}</p>
        </div>

        <Link
          href="/profile"
          aria-label={t("nav.profile")}
          className="shrink-0 rounded-full transition-opacity hover:opacity-80"
        >
          <Avatar
            name={name}
            initials={initials}
            src={avatarUrl}
            size="sm"
            className="bg-[var(--header-chip)] text-[var(--on-header)]"
          />
        </Link>
      </div>
      {theme ? <ThemeStrip theme={theme} locale={locale} /> : null}
      <HeaderSkyline motif={theme !== null} />
    </header>
  );
}
