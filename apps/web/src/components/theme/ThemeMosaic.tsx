import type { ThemeGoal } from "@moch/contracts";
import { useTranslations } from "next-intl";
import { formatNumber } from "@/lib/format";

/** The logo's colors, as tokens. Decorative fills only — never text. */
const TILE_COLORS = [
  "var(--accent-green)",
  "var(--accent-amber)",
  "var(--brand-blue)",
  "var(--accent-teal)",
  "var(--accent-red)",
  "var(--accent-violet)",
  "var(--accent-blue)",
];
const TILES = 40;

/**
 * The shared Ministry goal as the logo's mosaic, filling piece by piece. A
 * total for the whole Ministry and its target — never a per-unit or per-person
 * share, never a ranking. The tiles are decorative; the sentence and the
 * progressbar carry the number.
 */
export function ThemeMosaic({ goal, locale }: { goal: ThemeGoal; locale: string }) {
  const t = useTranslations("theme");
  const filled = goal.target > 0 ? Math.min(TILES, Math.floor((goal.done / goal.target) * TILES)) : 0;
  const reached = goal.done >= goal.target;

  return (
    <div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={goal.target}
        aria-valuenow={goal.done}
        aria-label={t("goal.label")}
        className="grid grid-cols-10 gap-1"
      >
        {Array.from({ length: TILES }, (_, index) => {
          const on = index < filled;
          return (
            <span
              key={index}
              aria-hidden="true"
              className={on ? "aspect-square motion-safe:transition-colors motion-safe:duration-500" : "aspect-square bg-surface-sunken"}
              style={{
                backgroundColor: on ? TILE_COLORS[index % TILE_COLORS.length] : undefined,
                clipPath: TILE_SHAPES[index % TILE_SHAPES.length],
              }}
            />
          );
        })}
      </div>
      <p className="mt-2 text-sm text-content">
        {reached
          ? t("goal.reached")
          : t("goal.progress", { done: formatNumber(goal.done, locale), target: formatNumber(goal.target, locale) })}
      </p>
      <p className="mt-0.5 text-xs text-content-muted">{t("goal.how")}</p>
      {goal.rewardHe ? (
        <p className="mt-1 text-xs text-content-muted">{t("goal.reward", { reward: goal.rewardHe })}</p>
      ) : null}
    </div>
  );
}

/** The logo mosaic's pieces: square, triangle, half circle, diamond. */
const TILE_SHAPES = [
  "none",
  "polygon(0 100%, 50% 0, 100% 100%)",
  "ellipse(50% 100% at 50% 100%)",
  "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)",
  "none",
  "polygon(0 0, 100% 50%, 0 100%)",
];
