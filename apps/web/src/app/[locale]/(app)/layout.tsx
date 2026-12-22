import type { CurrentUser } from "@moch/contracts";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { CityBackdrop } from "@/components/CityBackdrop";
import { SideNav } from "@/components/SideNav";
import { TelemetryBeacon } from "@/components/TelemetryBeacon";
import { serverFetchOrLogin } from "@/lib/api";
import { getTheme, onSurface } from "@/lib/theme";

/**
 * Every screen here waits on the API, which can take up to a minute to wake
 * (see `fetchThroughWake`). Let the render wait that long instead of Vercel's
 * short default.
 */
export const maxDuration = 60;

export default async function AppLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("nav");
  const [user, theme] = await Promise.all([
    serverFetchOrLogin<CurrentUser>("/auth/me", locale),
    getTheme(),
  ]);

  // The monthly theme is a layer on the shell: the attributes switch on its
  // tokens (tokens.css, "Monthly theme layer"). With no theme they are absent
  // and the product is exactly its baseline.
  return (
    <div
      className="relative min-h-dvh lg:ps-56"
      data-month-theme={theme?.slug}
      data-theme-accent={theme?.accent}
    >
      <CityBackdrop />
      <SideNav />
      {/* The first thing a keyboard user hits. WCAG 2.4.1. */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:font-medium focus:text-brand focus:shadow-lg"
      >
        {t("skipToContent")}
      </a>

      <AppHeader
        name={user.fullName}
        initials={user.initials}
        avatarUrl={user.avatarUrl}
        theme={onSurface(theme, "header") ? theme : null}
      />

      <main id="main" className="relative z-10 mx-auto w-full max-w-5xl overflow-x-clip pb-28 lg:pb-10">
        {children}
      </main>

      <BottomNav />
      <TelemetryBeacon />
    </div>
  );
}
