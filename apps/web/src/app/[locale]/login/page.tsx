import type { PublicTheme } from "@moch/contracts";
import { after } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { API_URL } from "@/lib/api";
import { CityBackdrop } from "@/components/CityBackdrop";
import { LoginForm } from "./LoginForm";

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { locale } = await params;
  const { error } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("auth");
  const loginError = error === "credentials" || error === "unavailable" ? error : null;
  const tTheme = await getTranslations("theme");
  const theme = await publicTheme();

  // Render's free API sleeps when idle and needs ~20–60s to wake. Start waking it
  // the moment the login screen is served, so it is usually up before the person
  // (typing on a phone) presses the button. Failures are irrelevant here.
  after(() =>
    fetch(`${API_URL}/api/health`, { cache: "no-store", signal: AbortSignal.timeout(55_000) }).catch(
      () => undefined,
    ),
  );

  return (
    <div className="relative grid min-h-dvh place-items-center px-4 py-10">
      <CityBackdrop />
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <img src="/ministry-logo.svg" alt="" className="mb-4 size-20" />
          <h1 className="text-xl font-bold text-content">{t("loginTitle")}</h1>
          <p className="mt-1 text-sm text-content-muted">{t("loginSubtitle")}</p>
          {theme ? (
            <p className="mt-3 rounded-full bg-[var(--theme-accent-soft,var(--brand-blue-soft))] px-3 py-1 text-xs font-semibold text-brand">
              {tTheme("login", {
                name: locale === "en" ? theme.nameEn : theme.nameHe,
                tagline: locale === "en" ? theme.taglineEn : theme.taglineHe,
              })}
            </p>
          ) : null}
        </div>

        <LoginForm locale={locale} error={loginError} />
      </div>
    </div>
  );
}

/**
 * The login screen's one themed line. Best effort with a short timeout: a
 * sleeping API must never hold the login form back.
 */
async function publicTheme(): Promise<PublicTheme["theme"]> {
  try {
    const response = await fetch(`${API_URL}/api/theme/public`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) return null;
    return ((await response.json()) as PublicTheme).theme;
  } catch {
    return null;
  }
}
