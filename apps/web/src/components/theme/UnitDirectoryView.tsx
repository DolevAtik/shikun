"use client";

import type { UnitDirectory } from "@moch/contracts";
import { Avatar, Card, Chip, EmptyState } from "@moch/ui";
import { Mail, Phone, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { clientFetch } from "@/lib/client-api";
import { track } from "@/lib/telemetry";

/**
 * "למי פונים?" — what each unit does and what to ask it, and, once there is a
 * query, the people who chose to share a topic. Units that have not written
 * their card yet are not listed; nobody scrolls past empty boxes.
 */
export function UnitDirectoryView({ initial }: { initial: UnitDirectory }) {
  const t = useTranslations("theme.directory");
  const locale = useLocale();
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    track("theme.directory");
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    let live = true;
    setLoading(true);
    const timer = window.setTimeout(() => {
      clientFetch<UnitDirectory>(`/theme/directory?q=${encodeURIComponent(query.trim())}`)
        .then((next) => live && setData(next))
        .catch(() => undefined)
        .finally(() => live && setLoading(false));
    }, 250);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  const searching = query.trim().length >= 2;

  return (
    <div className="flex flex-col gap-4 px-4">
      <div className="relative">
        <label htmlFor={searchId} className="sr-only">
          {t("search")}
        </label>
        <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-content-muted" />
        <input
          id={searchId}
          type="search"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("search")}
          className="h-11 w-full rounded-md border border-line-strong bg-surface ps-9 pe-3 text-base text-content placeholder:text-content-muted focus-visible:outline-none focus-visible:shadow-focus"
        />
      </div>

      <div aria-live="polite" aria-busy={loading} className="flex flex-col gap-4">
        {searching ? (
          <section>
            <h2 className="text-sm font-semibold text-content">{t("people")}</h2>
            <p className="text-xs text-content-muted">{t("peopleHint")}</p>
            {data.helpers.length ? (
              <ul className="mt-2 flex flex-col divide-y divide-line rounded-lg border border-line bg-surface">
                {data.helpers.map((person) => (
                  <li key={person.id} className="flex items-start gap-3 p-3">
                    <Avatar name={person.fullName} initials={person.initials} src={person.avatarUrl} size="sm" />
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="font-medium text-content">{person.fullName}</p>
                      <p className="text-content-muted">{[person.title, person.unitName].filter(Boolean).join(" · ")}</p>
                      <ul className="mt-1.5 flex flex-wrap gap-1.5">
                        {person.askMeAbout.map((topic) => (
                          <li key={topic}>
                            <Chip>{topic}</Chip>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-content-muted">{t("noPeople")}</p>
            )}
          </section>
        ) : null}

        {data.units.length === 0 ? (
          <EmptyState title={t("empty")} />
        ) : (
          <ul className="flex flex-col gap-3">
            {data.units.map((unit) => (
              <li key={`${unit.kind}:${unit.id}`}>
                <Card className="p-4">
                  <h2 className="font-semibold text-content">{locale === "he" ? unit.nameHe : unit.nameEn}</h2>
                  <p className="mt-1 text-sm text-content-muted">{unit.aboutHe}</p>
                  {unit.askAboutHe.length ? (
                    <div className="mt-2">
                      <p className="text-xs text-content-muted">{t("askAbout")}</p>
                      <ul className="mt-1 flex flex-wrap gap-1.5">
                        {unit.askAboutHe.map((topic) => (
                          <li key={topic}>
                            <button type="button" onClick={() => setQuery(topic)} className="rounded-full focus-visible:outline-none focus-visible:shadow-focus">
                              <Chip>{topic}</Chip>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {unit.contactEmail || unit.contactPhone ? (
                    <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      {unit.contactEmail ? (
                        <a href={`mailto:${unit.contactEmail}`} className="inline-flex items-center gap-1.5 font-medium text-brand hover:underline">
                          <Mail aria-hidden="true" className="size-4" />
                          <span dir="ltr">{unit.contactEmail}</span>
                        </a>
                      ) : null}
                      {unit.contactPhone ? (
                        <a href={`tel:${unit.contactPhone}`} className="inline-flex items-center gap-1.5 font-medium text-brand hover:underline">
                          <Phone aria-hidden="true" className="size-4" />
                          <span dir="ltr">{unit.contactPhone}</span>
                        </a>
                      ) : null}
                    </p>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
