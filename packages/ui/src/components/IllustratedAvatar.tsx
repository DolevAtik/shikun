import { useId } from "react";
import { cn } from "../cn";

export type AvatarBackdropId = "sand" | "sky" | "olive" | "dusk" | "mosaic";
export type AvatarOutfitId = "terracotta" | "navy" | "olive" | "plum";

/** Background, sun and hill per backdrop. Fixed illustration colors, like the rest of the figure. */
const BACKDROPS: Record<AvatarBackdropId, { sky: string; sun: string; hill: string; city: string }> = {
  sand: { sky: "#f3dcc4", sun: "#f6c98a", hill: "#e7c8a4", city: "#d9b48e" },
  sky: { sky: "#d6e6f2", sun: "#f6e3a8", hill: "#bcd3e4", city: "#9fbad0" },
  olive: { sky: "#e1e6c9", sun: "#f2d38a", hill: "#c8d1a6", city: "#aab58a" },
  dusk: { sky: "#ead7e6", sun: "#f4b98a", hill: "#d6bdd4", city: "#b99cb8" },
  mosaic: { sky: "#e6edf5", sun: "#f6d58f", hill: "#cddbe9", city: "#a9bdd3" },
};

/** The logo's mosaic as soft tiles — the keepsake of a monthly theme taken part in. */
const MOSAIC_TILES: { x: number; y: number; fill: string }[] = [
  [8, 10, "#9fd1b8"], [34, 6, "#f6d58f"], [60, 14, "#a9c4ea"], [6, 40, "#f2b8a8"], [28, 34, "#c9b8e8"],
  [130, 66, "#9fd1b8"], [142, 40, "#a9c4ea"], [120, 92, "#f6d58f"], [140, 96, "#f2b8a8"], [10, 70, "#9fdbe0"],
  [30, 62, "#f6d58f"], [86, 6, "#9fdbe0"],
].map(([x, y, fill]) => ({ x: x as number, y: y as number, fill: fill as string }));

const OUTFITS: Record<AvatarOutfitId, string> = {
  terracotta: "#7a3412",
  navy: "#1f3a5f",
  olive: "#4f5d2f",
  plum: "#5b2a4e",
};

export const AVATAR_BACKDROP_SWATCH: Record<AvatarBackdropId, string> = {
  sand: BACKDROPS.sand.sky,
  sky: BACKDROPS.sky.sky,
  olive: BACKDROPS.olive.sky,
  dusk: BACKDROPS.dusk.sky,
  mosaic: "#a9c4ea",
};
export const AVATAR_OUTFIT_SWATCH: Record<AvatarOutfitId, string> = OUTFITS;

export interface IllustratedAvatarProps {
  /**
   * Cosmetic milestones, independent of the ring around the figure.
   * 5 adds a lapel pin, 10 a badge, 12 a skyline behind the figure, 15 a
   * frame. 3 and 7 open the backdrop and outfit choices below. Keep the cuts
   * in step with `RULES.unlocks` in the API.
   */
  level?: number;
  backdrop?: AvatarBackdropId;
  outfit?: AvatarOutfitId;
  className?: string;
}

/**
 * The personal figure. It is an illustration, not a photo and not a generic
 * person icon — photos stay on the feed and the profile.
 *
 * Fills are the Ministry palette as fixed illustration colors. They do not
 * follow the dark-mode text inversion, or the hair would turn pale.
 */
export function IllustratedAvatar({ level = 1, backdrop = "sand", outfit = "terracotta", className }: IllustratedAvatarProps) {
  const clipId = useId();
  const scene = BACKDROPS[backdrop] ?? BACKDROPS.sand;
  const coat = OUTFITS[outfit] ?? OUTFITS.terracotta;
  const pin = level >= 5 && level < 10;
  const badge = level >= 10;
  const skyline = level >= 12;
  const framed = level >= 15;

  return (
    <svg aria-hidden="true" viewBox="0 0 160 160" className={cn("size-full", className)}>
      <defs>
        <clipPath id={clipId}>
          <circle cx="80" cy="80" r="80" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="160" height="160" fill={scene.sky} />
        <circle cx="118" cy="28" r="36" fill={scene.sun} opacity="0.85" />
        {backdrop === "mosaic" ? (
          <g opacity="0.9">
            {MOSAIC_TILES.map((tile, index) => (
              <rect key={index} x={tile.x} y={tile.y} width="18" height="18" rx="3" fill={tile.fill} transform={`rotate(${(index % 3) * 8 - 8} ${tile.x + 9} ${tile.y + 9})`} />
            ))}
          </g>
        ) : null}
        {skyline ? (
          <g fill={scene.city} opacity="0.9">
            <rect x="4" y="92" width="16" height="60" />
            <rect x="22" y="78" width="14" height="74" />
            <path d="M38 96h14v56H38z M38 96l7-8 7 8z" />
            <rect x="112" y="86" width="14" height="66" />
            <path d="M128 98h12v54h-12z M128 98l6-7 6 7z" />
            <rect x="142" y="80" width="16" height="72" />
          </g>
        ) : null}
        <ellipse cx="46" cy="128" rx="28" ry="18" fill={scene.hill} opacity="0.7" />
        <path d="M18 168c8-50 28-68 62-68s54 18 62 68" fill={coat} />
        <path d="M62 108c6 16 10 26 18 34 8-8 12-18 18-34-4 6-12 10-18 10s-14-4-18-10z" fill="#fff8f0" />
        <path d="M68 102h24l-5 12H73z" fill="#e8c4a4" />
        <rect x="72" y="92" width="16" height="16" rx="4" fill="#e4c0a4" />
        <circle cx="80" cy="70" r="28" fill="#efd0b4" />
        <path
          d="M52 68c2-30 16-44 28-44 18 0 30 14 32 38-8-16-18-24-32-24-14 0-24 8-28 30z"
          fill="#3d2918"
        />
        <path d="M64 42c6-4 14-5 20-2" fill="none" stroke="#5c4030" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
        <path d="M63 62c4-3 9-3 13 0" fill="none" stroke="#3d2918" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M84 62c4-3 9-3 13 0" fill="none" stroke="#3d2918" strokeWidth="1.6" strokeLinecap="round" />
        <ellipse cx="70" cy="72" rx="2.3" ry="2.7" fill="#3d2918" />
        <ellipse cx="91" cy="72" rx="2.3" ry="2.7" fill="#3d2918" />
        <path d="M72 84c3.2 4.2 12.4 4.2 16 0" fill="none" stroke="#a45a48" strokeWidth="1.7" strokeLinecap="round" />
        {pin ? (
          <g>
            <circle cx="108" cy="122" r="7" fill="#8a5d0c" />
            <circle cx="108" cy="122" r="3" fill="#f6c98a" />
          </g>
        ) : null}
        {badge ? (
          <g>
            <path d="M100 128l5 16 5-16" fill="#58419c" />
            <path d="M112 128l5 16 5-16" fill="#7a3412" />
            <circle cx="111" cy="124" r="8" fill="#f6c98a" />
            <circle cx="111" cy="124" r="4" fill="#8a5d0c" />
          </g>
        ) : null}
      </g>
      {framed ? (
        <g fill="none">
          <circle cx="80" cy="80" r="74" stroke="#58419c" strokeWidth="3" />
          <circle cx="80" cy="80" r="78" stroke="#c9a15b" strokeWidth="1.5" />
        </g>
      ) : null}
    </svg>
  );
}
