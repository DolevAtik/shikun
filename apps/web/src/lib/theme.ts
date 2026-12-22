import type { CurrentTheme, MonthlyTheme, ThemeSurface } from "@moch/contracts";
import { serverFetch } from "@/lib/api";

/**
 * The live monthly theme for the viewer, or null. A theme is a layer on top of
 * the product: if it cannot be read, the page renders exactly as it would with
 * no theme — it never takes a screen down with it.
 *
 * `serverFetch` is cached per request, so the shell and a page asking for it
 * in the same render cost one call.
 */
export async function getTheme(): Promise<MonthlyTheme | null> {
  try {
    const { theme } = await serverFetch<CurrentTheme>("/theme/current");
    return theme;
  } catch {
    return null;
  }
}

export function onSurface(theme: MonthlyTheme | null, surface: ThemeSurface): theme is MonthlyTheme {
  return theme !== null && theme.surfaces.includes(surface);
}

export { THEME_ANCHOR } from "@/lib/theme-shared";
