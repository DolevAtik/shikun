import type { UnitDirectory } from "@moch/contracts";
import { ArrowRight } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { UnitDirectoryView } from "@/components/theme/UnitDirectoryView";
import { Link } from "@/i18n/routing";
import { serverFetchOrLogin } from "@/lib/api";

/** "למי פונים?" — the unit directory. Permanent: useful in any month, not only a themed one. */
export default async function UnitsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("theme.directory");
  const directory = await serverFetchOrLogin<UnitDirectory>("/theme/directory", locale);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 pb-8">
      <div className="px-4 pt-4">
        <Link
          href="/services"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand focus-visible:outline-none focus-visible:shadow-focus"
        >
          <ArrowRight aria-hidden="true" className="size-4 ltr:rotate-180" />
          {t("back")}
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-content">{t("title")}</h1>
        <p className="mt-1 text-content-muted">{t("intro")}</p>
      </div>
      <UnitDirectoryView initial={directory} />
    </div>
  );
}
