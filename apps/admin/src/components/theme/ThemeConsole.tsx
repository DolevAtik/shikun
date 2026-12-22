"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import {
  THEME_ACCENTS,
  THEME_ICONS,
  THEME_SURFACES,
  type AdminTheme,
  type AdminThemeList,
  type AdminUnit,
  type AdminUnitList,
  type UpsertTheme,
} from "@moch/contracts";
import { api, ApiError } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/form/Field";
import { AudiencePicker } from "@/components/form/AudiencePicker";

const THEMES_KEY = ["month-theme", "list"] as const;
const UNITS_KEY = ["month-theme", "units"] as const;

function jerusalemMonth(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit" }).formatToParts(date);
  return `${parts.find((p) => p.type === "year")!.value}-${parts.find((p) => p.type === "month")!.value}`;
}

function blankTheme(): UpsertTheme {
  return {
    slug: "",
    month: jerusalemMonth(),
    status: "DRAFT",
    nameHe: "",
    nameEn: "",
    taglineHe: "",
    taglineEn: "",
    accent: "brand",
    icon: "users",
    tagSlug: null,
    surfaces: [...THEME_SURFACES],
    goalTarget: null,
    goalRewardHe: null,
    audience: { districtIds: [], departmentIds: [], organizationIds: [], roles: [] },
  };
}

function toDraft(theme: AdminTheme): UpsertTheme {
  return {
    slug: theme.slug,
    month: theme.month,
    status: theme.status,
    nameHe: theme.nameHe,
    nameEn: theme.nameEn,
    taglineHe: theme.taglineHe,
    taglineEn: theme.taglineEn,
    accent: theme.accent,
    icon: theme.icon,
    tagSlug: theme.tagSlug,
    surfaces: theme.surfaces,
    goalTarget: theme.goalTarget,
    goalRewardHe: theme.goalRewardHe,
    audience: theme.audience,
  };
}

/**
 * The monthly theme console: the theme itself, the unit of each week, and the
 * units' directory cards. One theme per month; the engine does the rest.
 */
export function ThemeConsole({ initial, units }: { initial: AdminThemeList; units: AdminUnitList }) {
  const t = useTranslations("monthTheme");
  const themes = useQuery({ queryKey: THEMES_KEY, queryFn: () => api.get<AdminThemeList>("/admin/themes"), initialData: initial });
  const unitList = useQuery({ queryKey: UNITS_KEY, queryFn: () => api.get<AdminUnitList>("/admin/units"), initialData: units });
  const items = themes.data?.items ?? initial.items;
  const [selected, setSelected] = React.useState<string | "new">(items[0]?.id ?? "new");
  const current = items.find((item) => item.id === selected) ?? null;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-content">{t("title")}</h1>
        <p className="mt-1 text-sm text-content-muted">{t("subtitle")}</p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("themes")}>
        {items.map((item) => (
          <Button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected === item.id}
            variant={selected === item.id ? "default" : "outline"}
            onClick={() => setSelected(item.id)}
          >
            {item.isLive ? <Sparkles aria-hidden="true" className="size-4" /> : null}
            {item.month} · {item.nameHe}
          </Button>
        ))}
        <Button type="button" role="tab" aria-selected={selected === "new"} variant={selected === "new" ? "default" : "outline"} onClick={() => setSelected("new")}>
          <Plus aria-hidden="true" className="size-4" />
          {t("new")}
        </Button>
      </div>

      <ThemeForm key={current?.id ?? "new"} theme={current} onSaved={(id) => setSelected(id)} onRemoved={() => setSelected("new")} />
      {current ? <Spotlights theme={current} units={unitList.data?.items ?? units.items} /> : null}
      <UnitCards list={unitList.data ?? units} />
    </div>
  );
}

function ThemeForm({ theme, onSaved, onRemoved }: { theme: AdminTheme | null; onSaved: (id: string) => void; onRemoved: () => void }) {
  const t = useTranslations("monthTheme");
  const client = useQueryClient();
  const [draft, setDraft] = React.useState<UpsertTheme>(theme ? toDraft(theme) : blankTheme());
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const set = <K extends keyof UpsertTheme>(key: K, value: UpsertTheme[K]) => setDraft((prev) => ({ ...prev, [key]: value }));
  const id = React.useId();

  const save = useMutation({
    mutationFn: (body: UpsertTheme) =>
      theme ? api.put<AdminTheme>(`/admin/themes/${theme.id}`, body) : api.post<AdminTheme>("/admin/themes", body),
    onSuccess: async (saved) => {
      setErrors({});
      await client.invalidateQueries({ queryKey: THEMES_KEY });
      toast.success(t("saved"));
      onSaved(saved.id);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.issues.length) {
        setErrors(Object.fromEntries(error.issues.map((issue) => [issue.path, issue.message])));
      }
      toast.error(error instanceof ApiError ? error.message : t("saveError"));
    },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/admin/themes/${theme!.id}`),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: THEMES_KEY });
      toast.success(t("removed"));
      onRemoved();
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : t("saveError")),
  });

  const text = (key: "slug" | "nameHe" | "nameEn" | "taglineHe" | "taglineEn", max: number, dir?: "ltr") => (
    <Field id={`${id}-${key}`} label={t(`fields.${key}`)} error={errors[key]} required>
      <Input id={`${id}-${key}`} dir={dir} value={draft[key]} maxLength={max} onChange={(event) => set(key, event.target.value)} />
    </Field>
  );

  return (
    <Card className="space-y-5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-content">{theme ? t("edit") : t("create")}</h2>
        {theme?.isLive ? <span className="rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-success">{t("live")}</span> : null}
      </div>
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate(draft);
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {text("nameHe", 40)}
          {text("nameEn", 40, "ltr")}
          {text("taglineHe", 90)}
          {text("taglineEn", 90, "ltr")}
          {text("slug", 31, "ltr")}
          <Field id={`${id}-month`} label={t("fields.month")} error={errors.month} required>
            <Input id={`${id}-month`} type="month" dir="ltr" value={draft.month} onChange={(event) => set("month", event.target.value)} />
          </Field>
          <Field id={`${id}-status`} label={t("fields.status")}>
            <Select value={draft.status} onValueChange={(value) => set("status", value as UpsertTheme["status"])}>
              <SelectTrigger id={`${id}-status`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DRAFT">{t("status.DRAFT")}</SelectItem>
                <SelectItem value="SCHEDULED">{t("status.SCHEDULED")}</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field id={`${id}-tag`} label={t("fields.tagSlug")} hint={t("hints.tagSlug")} error={errors.tagSlug}>
            <Input id={`${id}-tag`} value={draft.tagSlug ?? ""} maxLength={40} onChange={(event) => set("tagSlug", event.target.value.trim() || null)} />
          </Field>
          <Field id={`${id}-accent`} label={t("fields.accent")} hint={t("hints.accent")}>
            <Select value={draft.accent} onValueChange={(value) => set("accent", value as UpsertTheme["accent"])}>
              <SelectTrigger id={`${id}-accent`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {THEME_ACCENTS.map((accent) => (
                  <SelectItem key={accent} value={accent}>
                    {t(`accents.${accent}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id={`${id}-icon`} label={t("fields.icon")}>
            <Select value={draft.icon} onValueChange={(value) => set("icon", value as UpsertTheme["icon"])}>
              <SelectTrigger id={`${id}-icon`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {THEME_ICONS.map((icon) => (
                  <SelectItem key={icon} value={icon}>
                    {t(`icons.${icon}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id={`${id}-goal`} label={t("fields.goalTarget")} hint={t("hints.goalTarget")} error={errors.goalTarget}>
            <Input
              id={`${id}-goal`}
              type="number"
              min={1}
              dir="ltr"
              value={draft.goalTarget ?? ""}
              onChange={(event) => set("goalTarget", event.target.value ? Number(event.target.value) : null)}
            />
          </Field>
          <Field id={`${id}-reward`} label={t("fields.goalRewardHe")} error={errors.goalRewardHe}>
            <Input id={`${id}-reward`} value={draft.goalRewardHe ?? ""} maxLength={120} onChange={(event) => set("goalRewardHe", event.target.value || null)} />
          </Field>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-content">{t("fields.surfaces")}</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {THEME_SURFACES.map((surface) => (
              <label key={surface} className="flex items-center gap-2 text-sm text-content">
                <Checkbox
                  checked={draft.surfaces.includes(surface)}
                  onCheckedChange={(checked) =>
                    set("surfaces", checked ? [...draft.surfaces, surface] : draft.surfaces.filter((item) => item !== surface))
                  }
                />
                {t(`surfaces.${surface}`)}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <p className="mb-2 text-sm font-medium text-content">{t("fields.audience")}</p>
          <AudiencePicker value={draft.audience} onChange={(audience) => set("audience", audience)} />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? t("saving") : t("save")}
          </Button>
          {theme ? (
            <Button
              type="button"
              variant="ghost"
              disabled={remove.isPending}
              onClick={() => {
                if (window.confirm(t("confirmRemove"))) remove.mutate();
              }}
            >
              <Trash2 aria-hidden="true" className="size-4" />
              {t("remove")}
            </Button>
          ) : null}
        </div>
      </form>
    </Card>
  );
}

/** Sundays inside the theme's month, as YYYY-MM-DD (the Sunday may fall just before the 1st). */
function sundays(month: string): string[] {
  const [year, index] = month.split("-").map(Number) as [number, number];
  const first = new Date(Date.UTC(year, index - 1, 1));
  const next = new Date(Date.UTC(year, index, 1));
  const out: string[] = [];
  for (let day = new Date(Date.UTC(year, index - 1, 1 - first.getUTCDay())); day < next; day.setUTCDate(day.getUTCDate() + 7)) {
    out.push(day.toISOString().slice(0, 10));
  }
  return out;
}

function Spotlights({ theme, units }: { theme: AdminTheme; units: AdminUnit[] }) {
  const t = useTranslations("monthTheme");
  const locale = useLocale();
  const client = useQueryClient();
  const id = React.useId();
  const weeks = sundays(theme.month);
  const [weekOf, setWeekOf] = React.useState(weeks[0] ?? "");
  const [unit, setUnit] = React.useState("");
  const [note, setNote] = React.useState("");
  const unitName = (item: { nameHe: string; nameEn: string }) => (locale === "en" ? item.nameEn : item.nameHe);

  const add = useMutation({
    mutationFn: () => {
      const [unitKind, unitId] = unit.split(":");
      return api.put<AdminTheme>(`/admin/themes/${theme.id}/spotlights`, { weekOf, unitKind, unitId, noteHe: note.trim() || null });
    },
    onSuccess: async () => {
      setNote("");
      await client.invalidateQueries({ queryKey: THEMES_KEY });
      toast.success(t("saved"));
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : t("saveError")),
  });
  const remove = useMutation({
    mutationFn: (spotlightId: string) => api.del(`/admin/themes/${theme.id}/spotlights/${spotlightId}`),
    onSuccess: () => client.invalidateQueries({ queryKey: THEMES_KEY }),
    onError: (error) => toast.error(error instanceof ApiError ? error.message : t("saveError")),
  });

  return (
    <Card className="space-y-4 p-5">
      <div>
        <h2 className="text-lg font-semibold text-content">{t("spotlights.title")}</h2>
        <p className="text-sm text-content-muted">{t("spotlights.subtitle")}</p>
      </div>
      {theme.spotlights.length ? (
        <ul className="divide-y divide-line rounded-md border border-line">
          {theme.spotlights.map((spotlight) => (
            <li key={spotlight.id} className="flex items-start justify-between gap-3 p-3 text-sm">
              <div>
                <p className="font-medium text-content">
                  <span dir="ltr">{spotlight.weekOf}</span> · {spotlight.unit ? unitName(spotlight.unit) : t("spotlights.missing")}
                </p>
                {spotlight.noteHe ? <p className="text-content-muted">{spotlight.noteHe}</p> : null}
              </div>
              <Button type="button" variant="ghost" size="sm" aria-label={t("spotlights.remove")} onClick={() => remove.mutate(spotlight.id)}>
                <Trash2 aria-hidden="true" className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-content-muted">{t("spotlights.empty")}</p>
      )}
      <form
        className="grid gap-3 sm:grid-cols-[10rem_1fr]"
        onSubmit={(event) => {
          event.preventDefault();
          if (unit && weekOf) add.mutate();
        }}
      >
        <Field id={`${id}-week`} label={t("spotlights.week")}>
          <Select value={weekOf} onValueChange={setWeekOf}>
            <SelectTrigger id={`${id}-week`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {weeks.map((week) => (
                <SelectItem key={week} value={week}>
                  {week}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field id={`${id}-unit`} label={t("spotlights.unit")}>
          <Select value={unit} onValueChange={setUnit}>
            <SelectTrigger id={`${id}-unit`}>
              <SelectValue placeholder={t("spotlights.pickUnit")} />
            </SelectTrigger>
            <SelectContent>
              {units.map((item) => (
                <SelectItem key={`${item.kind}:${item.id}`} value={`${item.kind}:${item.id}`}>
                  {unitName(item)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field id={`${id}-note`} label={t("spotlights.note")} className="sm:col-span-2">
          <Input id={`${id}-note`} value={note} maxLength={200} onChange={(event) => setNote(event.target.value)} />
        </Field>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={!unit || add.isPending}>
            {t("spotlights.add")}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function UnitCards({ list }: { list: AdminUnitList }) {
  const t = useTranslations("monthTheme");
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold text-content">{t("units.title")}</h2>
        <p className="text-sm text-content-muted">{t("units.subtitle")}</p>
        {list.unassigned > 0 ? <p className="mt-1 text-sm text-warning">{t("units.unassigned", { count: list.unassigned })}</p> : null}
      </div>
      <ul className="space-y-3">
        {list.items.map((unit) => (
          <li key={`${unit.kind}:${unit.id}`}>
            <UnitCard unit={unit} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function UnitCard({ unit }: { unit: AdminUnit }) {
  const t = useTranslations("monthTheme");
  const locale = useLocale();
  const client = useQueryClient();
  const id = React.useId();
  const [about, setAbout] = React.useState(unit.aboutHe ?? "");
  const [aboutEn, setAboutEn] = React.useState(unit.aboutEn ?? "");
  const [askAbout, setAskAbout] = React.useState(unit.askAboutHe.join(", "));
  const [email, setEmail] = React.useState(unit.contactEmail ?? "");
  const [phone, setPhone] = React.useState(unit.contactPhone ?? "");
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const save = useMutation({
    mutationFn: () =>
      api.put<AdminUnit>(`/admin/units/${unit.kind}/${unit.id}`, {
        aboutHe: about.trim() || null,
        aboutEn: aboutEn.trim() || null,
        askAboutHe: askAbout
          .split(/[,،\n]/)
          .map((topic) => topic.trim())
          .filter(Boolean),
        contactEmail: email.trim() || null,
        contactPhone: phone.trim() || null,
      }),
    onSuccess: async () => {
      setErrors({});
      await client.invalidateQueries({ queryKey: UNITS_KEY });
      toast.success(t("saved"));
    },
    onError: (error) => {
      if (error instanceof ApiError && error.issues.length) {
        setErrors(Object.fromEntries(error.issues.map((issue) => [issue.path, issue.message])));
      }
      toast.error(error instanceof ApiError ? error.message : t("saveError"));
    },
  });

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold text-content">{locale === "en" ? unit.nameEn : unit.nameHe}</h3>
        <p className="text-sm text-content-muted">
          {t(`units.kind.${unit.kind}`)} · {t("units.members", { count: unit.members })}
        </p>
      </div>
      <form
        className="mt-3 grid gap-3 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <Field id={`${id}-about`} label={t("units.about")} hint={t("units.aboutHint")} error={errors.aboutHe} className="sm:col-span-2">
          <Textarea id={`${id}-about`} rows={2} maxLength={240} value={about} onChange={(event) => setAbout(event.target.value)} />
        </Field>
        <Field id={`${id}-aboutEn`} label={t("units.aboutEn")} error={errors.aboutEn} className="sm:col-span-2">
          <Textarea id={`${id}-aboutEn`} dir="ltr" rows={2} maxLength={240} value={aboutEn} onChange={(event) => setAboutEn(event.target.value)} />
        </Field>
        <Field id={`${id}-ask`} label={t("units.askAbout")} hint={t("units.askAboutHint")} error={errors.askAboutHe} className="sm:col-span-2">
          <Input id={`${id}-ask`} value={askAbout} onChange={(event) => setAskAbout(event.target.value)} />
        </Field>
        <Field id={`${id}-email`} label={t("units.email")} error={errors.contactEmail}>
          <Input id={`${id}-email`} type="email" dir="ltr" value={email} onChange={(event) => setEmail(event.target.value)} />
        </Field>
        <Field id={`${id}-phone`} label={t("units.phone")} error={errors.contactPhone}>
          <Input id={`${id}-phone`} type="tel" dir="ltr" value={phone} onChange={(event) => setPhone(event.target.value)} />
        </Field>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? t("saving") : t("save")}
          </Button>
        </div>
      </form>
    </Card>
  );
}
