"use client";

import type { EmployeeProgress } from "@moch/contracts";
import { Button } from "@moch/ui";
import { HeartHandshake } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { GiveRecognitionSheet } from "@/components/my-world/GiveRecognitionSheet";
import { clientFetch } from "@/lib/client-api";

/**
 * Under a story that more than one unit worked on: thank the people who did
 * it. The picker starts from the partner units. Still a thank-you — no XP, the
 * same weekly limits.
 */
export function ThankTeam({ unitIds, themeLive }: { unitIds: string[]; themeLive: boolean }) {
  const t = useTranslations("theme");
  const tWorld = useTranslations("myWorld");
  const [giving, setGiving] = useState<EmployeeProgress["giving"] | null>(null);
  const [opening, setOpening] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const open = async () => {
    setOpening(true);
    try {
      const progress = await clientFetch<EmployeeProgress>("/me/progress");
      setGiving(progress.giving);
    } finally {
      setOpening(false);
    }
  };

  return (
    <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <HeartHandshake aria-hidden="true" className="size-5 shrink-0 text-brand" />
        <p className="min-w-0 flex-1 text-sm text-content">{t("feed.thankTeamHint")}</p>
        <Button type="button" variant="secondary" onClick={() => void open()} isLoading={opening}>
          {t("feed.thankTeam")}
        </Button>
      </div>
      {sentTo ? (
        <p role="status" className="mt-3 rounded-lg bg-success-soft px-3 py-2 text-sm text-success">
          {tWorld("give.sent", { name: sentTo })}
        </p>
      ) : null}
      {giving ? (
        <GiveRecognitionSheet
          open
          giving={giving}
          unitIds={unitIds}
          themeLive={themeLive}
          onClose={() => setGiving(null)}
          onGiven={(_progress, name) => {
            setGiving(null);
            setSentTo(name);
          }}
        />
      ) : null}
    </div>
  );
}
