"use client";

import { ASK_ME_ABOUT_MAX, type AskMeAbout } from "@moch/contracts";
import { Button, Card, Chip } from "@moch/ui";
import { CheckCircle2, Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";
import { clientFetch } from "@/lib/client-api";

/**
 * "אפשר לפנות אליי בנושא…" — opt-in. Nothing is filled in for anyone; a person
 * appears in the unit directory only with topics they wrote themselves, and
 * removing the last one takes them out of it.
 */
export function AskMeAboutEditor() {
  const t = useTranslations("theme.askMe");
  const inputId = useId();
  const hintId = useId();
  const [topics, setTopics] = useState<string[] | null>(null);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<"saved" | "error" | null>(null);

  useEffect(() => {
    clientFetch<AskMeAbout>("/theme/ask-me-about")
      .then((result) => setTopics(result.topics))
      .catch(() => setTopics([]));
  }, []);

  const save = async (next: string[]) => {
    setPending(true);
    setStatus(null);
    try {
      const result = await clientFetch<AskMeAbout>("/theme/ask-me-about", {
        method: "PUT",
        body: JSON.stringify({ topics: next }),
      });
      setTopics(result.topics);
      setStatus("saved");
    } catch {
      setStatus("error");
    } finally {
      setPending(false);
    }
  };

  const add = () => {
    const topic = draft.trim();
    if (!topics || topic.length < 2 || topic.length > 30 || topics.includes(topic) || topics.length >= ASK_ME_ABOUT_MAX) return;
    setDraft("");
    void save([...topics, topic]);
  };

  if (topics === null) return null;
  const full = topics.length >= ASK_ME_ABOUT_MAX;

  return (
    <section>
      <Card className="p-4">
        <h2 className="text-base font-semibold text-content">{t("title")}</h2>
        <p id={hintId} className="mt-1 text-sm text-content-muted">
          {t("hint")}
        </p>

        {topics.length ? (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {topics.map((topic) => (
              <li key={topic}>
                <Chip className="gap-1 bg-brand-soft text-brand">
                  {topic}
                  <button
                    type="button"
                    disabled={pending}
                    aria-label={t("remove", { topic })}
                    onClick={() => void save(topics.filter((item) => item !== topic))}
                    className="-me-1 grid size-6 place-items-center rounded-full hover:bg-surface focus-visible:outline-none focus-visible:shadow-focus"
                  >
                    <X aria-hidden="true" className="size-3.5" />
                  </button>
                </Chip>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-content-muted">{t("empty")}</p>
        )}

        {full ? null : (
          <form
            className="mt-3 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              add();
            }}
          >
            <label htmlFor={inputId} className="sr-only">
              {t("label")}
            </label>
            <input
              id={inputId}
              aria-describedby={hintId}
              value={draft}
              maxLength={30}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={t("placeholder")}
              className="h-11 min-w-0 flex-1 rounded-md border border-line-strong bg-surface px-3 text-base text-content placeholder:text-content-muted focus-visible:outline-none focus-visible:shadow-focus"
            />
            <Button type="submit" variant="secondary" disabled={pending || draft.trim().length < 2}>
              <Plus aria-hidden="true" className="size-4" />
              {t("add")}
            </Button>
          </form>
        )}

        <div role="status" aria-live="polite">
          {status === "saved" ? (
            <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-success">
              <CheckCircle2 aria-hidden="true" className="size-4" />
              {t("saved")}
            </p>
          ) : status === "error" ? (
            <p className="mt-2 text-sm font-semibold text-danger">{t("error")}</p>
          ) : null}
        </div>
      </Card>
    </section>
  );
}
