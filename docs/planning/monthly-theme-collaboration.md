# Monthly theme — first theme: "יחד בונים" (collaboration between units)

## Status: Planning

No code in this session. Brief: `docs/prompts/monthly-theme-collaboration.md`.
This plan sits on top of `gamified-employee-experience.md`, `my-world-return-loop.md` and
`my-world-production.md`. Their rules still hold: five tabs, no personal ranking, XP only for
a real act, recognition is never XP, no invented numbers.

## Problem

The client wants the app to turn around one theme each month. This month's theme is
collaboration between the Ministry's units: 11 senior divisions, 2 administrations, the legal
bureau, 5 districts, HQ, and the related bodies (רמ"י, עמידר, חלמיש and others).

What the product cannot do today:

- **There is no notion of a theme.** Anything themed would be hardcoded into components, and next month would be a rewrite.
- **The app cannot tell whether an act crossed a unit line.** A thank-you, a read, or a registration knows the person, but nothing compares units.
- **An employee cannot find another unit.** There is no page that says what the planning division does or whom to ask there. A `Department` row is a slug and a name.
- **Content cannot say who worked on it.** `ContentItem` has an *audience* (who sees it) but no *partners* (who made it). `Project` has only a district.
- **Recognition stays inside its unit visually.** The Home wall shows the recipient, a badge and a reason, but not that the thanks came from another unit. The colleague picker searches by name only.
- **The only shared goal is per department.** `DepartmentQuest` asks a department to fill its own bar. Nothing asks the whole Ministry to do something together.
- **The console cannot tag content.** `Tag` exists, and the feed already filters by `?tag=`, but `ContentEditor` has no tag field.

## Goal

For one month, an employee opening any screen can see that the Ministry is working on
collaboration. One small real act (read, register, attend, thank, find someone) moves something
shared. When the month ends, the product goes back to its baseline, and next month's theme is
set in the console without a release.

## Why

- **Trust and relationships come first.** A CDC study on silos in a federal public-health centre found relationship building and trust were the critical elements for collaboration across teams. Its sources were 19 key-informant discussions and the FEVS survey. A theme that only decorates screens builds neither. Every themed element in this plan either leads to a real act or shows a collaboration that already happened.
- **Internal competition hurts the units that lose.** Stanford GSB research on the knowing-doing gap found that the costs of internal contests fall on the losing units. It also found that a "loser" label drags their later performance down. A 2026 Stanford study (Chai and Halevy) found that competitive workplaces feel more constraining than cooperative ones, and advises keeping competition inside clear boundaries. A "which district helped most" board would teach the opposite of the theme. So: **no unit ranking, no per-unit share, one shared Ministry total.**
- **Thanks reveals the real network.** A study of 422,000 thank-you records in one company's appreciation system used network analysis to compare the thanks network with the org chart (arXiv 1605.08484). Thanks maps who actually works with whom. Marking a thank-you as cross-unit makes that map visible without turning it into a score.
- **Finding the right person is the everyday barrier.** Governments keep building expertise finders: the UK's science-and-engineering directory, Canada's GCdirectory, the MoJ People Finder, and DoD's Aristotle, which aimed to locate expertise across ~200,000 people. They exist because "whom do I ask in unit X" has no answer otherwise. A unit directory with "ask me about" topics is the most useful everyday tool this theme can leave behind.
- **Seasonal themes are a scheduled token layer, not a fork.** Practice on campaign theming has two parts. A theme is a semantic token layer that overrides core and brand values, so removing the layer reverts it. It is switched on by data with a start and an end date, not by a release.

## Approach

Two layers, kept apart on purpose.

**Layer A: a reusable monthly-theme engine.** It stays forever: model, API, token layer, the Home section type, and the console screen. It knows nothing about collaboration.

**Layer B: the collaboration theme.** It is mostly data: theme copy, weekly unit spotlights, tagged content, partner units, and a shared goal. It adds a small amount of permanent product: the cross-unit rule, the unit directory, partner units, and "ask me about". Those are useful in any month.

### A1. The model

`MonthlyTheme`, one row per theme:

| Field | Notes |
|---|---|
| `slug` | `collaboration`. Also the value of the page attribute. |
| `month` | `YYYY-MM`, Jerusalem calendar, like `DepartmentQuestReward.month`. Unique: one theme a month. |
| `startsAt`, `endsAt` | Default to the month's bounds. They allow a soft start on the 1st at 07:00. |
| `nameHe/En`, `taglineHe/En` | "יחד בונים" / "שיתוף פעולה בין היחידות של המשרד". |
| `accent` | A **closed list** that maps to color tokens that already exist (`brand`, `teal`, `violet`, `green`, `amber`, `blue`, `red`). It is never a hex. |
| `icon` | From the set the app already draws (`SERVICE_ICON_KEYS`). |
| `tagSlug` | The `Tag` that marks theme content. The feed already filters by tag. |
| `surfaces` | Which surfaces show it: `header`, `login`, `home`, `feed`, `services`, `myWorld`, `profile`. The console can switch one off without switching off the theme. |
| `goalTarget`, `goalRewardHe` | The shared Ministry goal (B5). Optional. |
| audience fields | The same embedded audience rule as content, resolved by `audience.ts`. Empty means the whole Ministry. |
| `status` | `DRAFT` / `SCHEDULED`. Only `SCHEDULED` inside its window is live. |

`MonthlyThemeSpotlight`: `themeId`, `weekOf` (Sunday, Jerusalem), and either `departmentId` or
`districtId`, plus an optional `storyContentId`. It answers "which unit is featured this week".

### A2. The API

- `GET /theme/current`: the live theme for the viewer, or `null`. Cached briefly with the existing `TtlCache`, the same way Home caches its section configs.
- `GET /theme/public`: name and tagline only, and only for a theme whose audience is the whole Ministry. The login screen uses it.
- `GET/POST/PATCH /admin/themes`, plus spotlights. Every write goes to the audit log.
- New permission `theme:manage` in `roles.ts`. Proposed holders: ADMIN, CONTENT_EDITOR and HR, with EXECUTIVE read-only (open question 3).

### A3. The token layer: on the shell, not on `<html>`

The brief suggested an attribute on `<html>`. That element is rendered by `[locale]/layout.tsx`, which does not know the user. The theme is audience-resolved, so it needs the viewer. Instead, the authenticated shell `(app)/layout.tsx` already fetches `/auth/me`. It will fetch `/theme/current` in parallel and put `data-month-theme="collaboration"` and `data-theme-accent="brand"` on its root `div`.

This choice has three benefits:

- CSS variables cascade, so everything inside the shell sees the theme.
- It is server-rendered, so there is no flash and no client script.
- It needs no change to `appearance.ts`. The theme sits *beside* the design and dark-mode choice and never replaces it.

The token layer stays small, because it points at accents that are already contrast-checked in all four blocks:

```css
[data-theme-accent="teal"] { --theme-accent: var(--accent-teal); }
```

Two more tokens are new: `--theme-accent-soft` (a tint behind a chip) and `--theme-motif` (decorative only). They are defined in **all four blocks** of `tokens.css`. Every new text/background pair goes into `scripts/check-contrast.mjs`.

With no theme, the attributes are absent and every `--theme-*` is unset. Components only use them inside theme UI that does not render without a theme, so the baseline is untouched. A test asserts this (Verification).

### A4. Home: one new section type

`HomeSectionType.MONTHLY_THEME`, built in `home.service.ts` like the others. It returns `null` when there is no live theme, and Home already drops null sections. An admin places it, hides it, and targets it from the existing `home-screen` page. The seed puts it second, after the greeting, disabled until a theme is scheduled.

What it shows:

- the theme name;
- this week's unit spotlight;
- one tagged story;
- the shared goal mosaic (B5).

Each element is optional, and the section drops an element that has no data.

### B1. One rule for "cross-unit"

`apps/api/src/theme/cross-unit.ts` is a pure function with unit tests. It is the only place that answers the question.

- **Two people:** they are from different units if `departmentId` differs, **or** `districtId` differs, **or** `organizationId` differs. Two people in the same department and the same district are the same unit.
- **A person with no unit at all:** never counts as cross-unit. Nothing is guessed.
- **Content:** a piece of content is a collaboration if it has at least two partner units (B3). It is never inferred from its audience, because a wide audience is not a collaboration.

`Recognition` gets `crossUnit Boolean @default(false)`, set when the thanks is created. It is a snapshot, so a later move between units does not rewrite history. The migration backfills existing rows from the current units, with a note that it is approximate.

### B2. The unit directory: "למי פונים?"

New fields on both `Department` and `District`:

- `aboutHe/En`: two lines on what the unit does;
- `askAboutHe[]`: topics people bring to this unit;
- `contactEmail` and `contactPhone`: optional, generic unit addresses, never a person's private details.

New page `/services/units`, a link from Services, so the nav stays at five tabs. It lists units with a search over name, about and topics. A unit with no `about` yet is **left out** of the employee list, so nobody sees a page of empty cards. The console shows how many units still lack one.

"Ask me about" on the profile: `User.askMeAbout String[]`, at most 5 short topics, empty by default, and written only by the employee. It is shown to signed-in employees only. The directory search and the colleague picker search it too. Opt-in is the point (open question 5).

### B3. Partner units on content and projects

`ContentItem.partnerDepartmentIds String[]` and `partnerDistrictIds String[]` follow the pattern of the existing `audDepartmentIds`. `Project` gets the same two arrays.

The console content editor gets a "יחידות שותפות" picker and a **tags field**, which it lacks today. Partner units and the theme tag are independent: a post can be a collaboration story in any month.

### B4. Recognition, made visible across units

- **Colleague picker** (`recognition.service.ts → colleagues`): it also matches `askMeAbout`, takes an optional unit filter, and returns the district beside the department. The picker shows the unit on each row.
- **New badge** `BRIDGE_BUILDER` / "בונה גשרים" in `BadgeKey` and `BADGE_META`. It is open to any thank-you, not only cross-unit ones.
- **Reason prompt**, while the theme is live: "במה עזרו לך?". The limits do not change: 3 a week, one per colleague a week.
- **Home wall** (`RECOGNITION`): a cross-unit thank-you gets one quiet line, "מאגף התכנון למחוז חיפה". It shows **units, not the giver's name**. The wall does not show givers today, and the theme should not change that silently.
- **העולם שלי:** the existing "new thank-you since your last visit" line names the unit when it came from another one.
- **Recognition is still never XP.** It does not count toward any personal achievement either (B6). It *does* count toward the shared mosaic, which belongs to no one.

### B5. The shared Ministry goal: a mosaic

The logo's mosaic is already the product's motif. While a theme with `goalTarget` is live, a mosaic of N tiles fills as the whole Ministry acts. It appears in the Home theme section and in העולם שלי beside `DepartmentQuest`, without replacing it.

These count, one tile-unit each:

- a first full read of theme-tagged content;
- a registration for, or confirmed attendance at, a session with ≥ 2 partner units;
- a cross-unit thank-you.

What it shows: the total and the target, "המשרד מילא X מתוך Y", and the reward if one is set. It never shows a per-unit breakdown, a per-person share, or a ranking.

It is computed with aggregate `COUNT`s over `ContentRead`, `Registration` and `Recognition` in the theme window, cached for a minute. The Ministry is a few thousand people, so this is a cheap read.

### B6. העולם שלי and profile

- **Missions:** while a theme is live, mission selection prefers theme-tagged content and collaboration sessions. The XP stays what the act already earns. There are no new XP rules and no curve change.
- **Achievement "השתתפתי ב'יחד בונים'":** earned by one qualifying act inside the window (a read of tagged content, or a registration or attendance at a collaboration session). It is **computed from timestamped acts and stored windows**, so no new table is needed, and it stays on the profile after the month as a memory. A thank-you is deliberately excluded: if thanking earned a badge, people would thank to earn it.
- **Avatar backdrop "פסיפס":** opened by that achievement and kept forever. It is not a "pick it this month or lose it" offer, which would be manufactured urgency.
- **Recap:** "עבדת החודש עם X יחידות" counts the distinct units among partner units of content read or attended, and among the counterparts of cross-unit thanks. It shows only when X > 0.
- **Profile:** the "ask me about" editor (B2); thanks received, with the giving unit; the theme achievement.

### Screen-by-screen decisions

**Employee app (`apps/web`)**

| Screen / file | Decision |
|---|---|
| Shell: `AppHeader`, `HeaderSkyline`, `(app)/layout` | A theme strip under the header: icon, "החודש: יחד בונים", link to the Home theme section. The skyline gets mosaic tiles in `--theme-motif` between buildings, `aria-hidden`, still `rtl:-scale-x-100`. This builds on the uncommitted `--header-skyline` work, which is kept. |
| `SideNav`, `BottomNav` | No change. Five tabs, no badge. |
| `login` | One line from `/theme/public`. Nothing else. |
| `loading.tsx`, `PageSkeleton` | Reserve the strip's height when a theme is live, so the layout does not jump. Theme state is read from a cookie set by the shell. |
| `error.tsx`, `not-found.tsx`, `my-world/error.tsx` | No theme. Error screens must be plain and clear. |
| Home `GREETING` | Under the greeting, a one-line tagline. |
| Home `MONTHLY_THEME` (new) | A4 + B5. |
| Home `RECOGNITION` | Cross-unit line (B4). |
| Home `PROJECTS` | Partner unit chips when set (B3). |
| Home `EVENTS`, `TRAININGS` | A "מפגש משותף" chip on sessions with ≥ 2 partner units. |
| Home `KEY_NUMBERS` | **No change.** These are admin-entered `KeyMetric` rows, not computed. Computed theme numbers live in the theme section, so "real numbers only" holds. |
| Home `CEO_MESSAGE`, `WEEKLY_SUMMARY` | No code. A content task for the Ministry: an opening message and a weekly collaboration line. |
| Home `CAREERS` | No code. Mobility between units is content. |
| Home `EMERGENCY` | **Never themed.** |
| Home `ANNOUNCEMENTS`, `BIRTHDAYS`, `VIDEO_OF_WEEK` | No change. |
| Feed (`FeedClient`) | A "שיתופי פעולה" filter chip that uses the existing `?tag=` filter. |
| `PostCard` | A small theme mark on tagged posts, and partner unit chips. |
| `feed/[id]` | Partner unit chips. "תודה לצוות" opens `GiveRecognitionSheet`, prefilled with the author when the author is from another unit, otherwise with the picker filtered to partner units. |
| Services | A "למי פונים?" entry → `/services/units` (B2). |
| `jobs`, `services/jobs`, `JobFilters`, `JobCard` | A unit filter (missing today). It is useful in any month, so it is not themed. |
| `my-world` (hero, missions, quest, recognition, achievements, unlocks, recap) | B4, B5, B6. |
| `WeeklyCard`, `WeeklyFocus` | No change. The weekly loop stays personal. |
| `LevelUpDialog` | No change. |
| `my-world/[world]` | No change. Theme acts already land in their world. |
| `profile` | B6. Appearance settings unchanged. |

**Console (`apps/admin`)**

| Screen | Decision |
|---|---|
| New `/month-theme` | Create and schedule a theme. Name, tagline, accent and icon are picked from closed lists. Surfaces, goal, audience, and the weekly spotlights calendar. A preview renders the strip and the theme section with real data. |
| `content`, `content/new`, `content/[id]` | Tags field, partner units picker, and a list filter for "theme" and "has partners". |
| `home-screen` | `MONTHLY_THEME` appears as a placeable section. The Projects tab gains partner units. |
| `events`, `learning` | They show the partner units of each session, which the content editor sets. No separate form. |
| `quests` | Unchanged. The Ministry goal lives on the theme, because it is not a department's goal. |
| `districts`, `employees` | `districts` edits district about, topics and contact. A "units" view edits departments the same way. `employees` shows a count of people without a department or district, because the cross-unit rule ignores them. |
| `community` | Unchanged policy. Cross-unit thanks show the units. |
| `analytics` | A theme block, aggregates only: cross-unit thanks per week compared with the previous month; theme content reads; collaboration session sign-ups → attendance; theme missions opened → done; theme section seen (telemetry `theme.view`); directory searches (`theme.directory`); number of distinct units that took part. **No list of units by performance.** |
| Dashboard, `services`, `media`, `careers`, `permissions`, `audit`, `notifications`, `settings`, `login`, `no-access` | No change, except: `permissions` shows `theme:manage` automatically (it reads the matrix), and `audit` shows the new entries automatically. |

### Copy and tone

Hebrew first, short, calm. No exclamation marks, no slogans. Working copy, final wording to the Ministry:

| Key | Text |
|---|---|
| strip | החודש: יחד בונים |
| tagline | שיתוף פעולה בין היחידות של המשרד |
| spotlight title | הכירו את {unit} |
| directory title | למי פונים? |
| mosaic | המשרד מילא {done} מתוך {target} |
| recognition reason | במה עזרו לך? |
| recap | עבדת החודש עם {count} יחידות |

## Implementation

Each phase ends green on `pnpm typecheck`, `pnpm lint` (contrast, logical properties, admin
scope), `pnpm test`, and `pnpm --filter @moch/web test:e2e`. It is checked locally on
`pnpm dev` against fresh source.

### Phase 1: Theme engine (Layer A)
1. Prisma: `MonthlyTheme`, `MonthlyThemeSpotlight`, `HomeSectionType.MONTHLY_THEME`. Additive migration.
2. Contracts: theme schemas, the accent list, `theme:manage`.
3. API: `/theme/current`, `/theme/public`, admin CRUD with audit, and the `MONTHLY_THEME` section builder (name only at this stage).
4. Tokens: `--theme-accent`, `--theme-accent-soft`, `--theme-motif` in four blocks, plus contrast pairs.
5. Web shell: fetch the theme, set the attributes, render the strip.
6. Console: `/month-theme` with create, schedule, surfaces and preview.
7. Tests: the window resolution (Jerusalem month bounds, `startsAt`/`endsAt`), audience, and the theme-off baseline.

**Exit:** a scheduled empty theme switches on and off from the console, and no screen breaks.

### Phase 2: Cross-unit rule and partner units
1. `cross-unit.ts` and its unit tests.
2. `Recognition.crossUnit` with backfill. Partner arrays on `ContentItem` and `Project`.
3. Console: tags field and partner picker in `ContentEditor`; partner units in the Projects tab.

### Phase 3: Shell and Home
1. The skyline motif.
2. The full `MONTHLY_THEME` section: spotlight, story, mosaic.
3. Cross-unit line on the recognition wall; partner chips on projects and sessions.
4. Login line; loading skeleton height.

### Phase 4: Feed, Services, directory
1. Feed filter chip; `PostCard` mark and partners; "תודה לצוות" on `feed/[id]`.
2. Unit fields on `Department`/`District`; console editing; `/services/units` with search.
3. `User.askMeAbout`, its profile editor, and directory and picker search.
4. Unit filter on jobs.

### Phase 5: העולם שלי and profile
1. Mission preference for theme content.
2. Ministry mosaic beside `DepartmentQuest`.
3. `BRIDGE_BUILDER` badge; picker unit filter; the theme reason prompt.
4. Theme achievement (computed), the "פסיפס" backdrop, the recap unit count.

### Phase 6: Console analytics
1. Telemetry events `theme.view` and `theme.directory`, sent through the existing beacon.
2. The theme block on `/analytics`.

### Phase 7: Seed and polish
1. Seed a collaboration theme for the month the seed runs in, so it is always visible locally. Also seed a spotlight per week, about/topics for every unit, four tagged stories with partners, and two collaboration sessions. People stay fictional; the structure stays real.
2. Hebrew and English copy; empty states; `prefers-reduced-motion` on the mosaic fill.
3. Screenshot every changed screen in both designs, light and dark, with the theme on and off.
4. `CHANGELOG.md`; a README section "Setting a monthly theme".

## Verification

- **Unit tests:** the cross-unit rule (all branches, including missing units), the theme window around month edges in Jerusalem time, audience resolution for themes, the mosaic count, and the achievement computed from a past window.
- **e2e:** with the theme on, axe passes on every screen, in he/en and light/dark. With the theme off, a snapshot of Home, Feed, Services, העולם שלי and Profile matches the baseline (no strip, no section, no leftover space).
- **Contrast gate** covers the new pairs in all four blocks.
- **Manual:** sign in as `haifa.employee` and give a thank-you to someone at HQ. The wall shows "ממחוז חיפה ל…", and the mosaic moves by one. Then sign in as `employee` (HQ) and give a thank-you within HQ planning. It is not cross-unit and the mosaic does not move.

## Scope

Not in this plan:

- Unit rankings, per-unit shares, or a leaderboard of any kind.
- New XP rules or a change to the level curve.
- Push notifications (no notification model yet) and the district map.
- Any theme beyond the collaboration theme. The engine supports them, but they are content.
- A personal staff directory with private details. The directory lists units and what employees chose to share.
- Font or national design system changes (open questions in `README.md`).

## Notes

- **Rollback:** unscheduling the theme in the console reverts the product immediately. TTL caches hold it for at most 30–60 s. Migrations are additive, so a code rollback leaves unused columns and nothing breaks.
- **Uncommitted work:** `AppHeader.tsx`, `CityBackdrop.tsx`, `loading.tsx` and `tokens.css` (`--header-skyline`) are in the working tree. Phase 3 builds on them and must not revert them.
- **Production:** the API runs on Vercel and the database on Supabase (`docs/deployment.md`). The migration runs before the deploy. The new endpoints are cached reads, so a morning login spike adds one small cached query per shell render.
- **Privacy:** `askMeAbout` is opt-in personal information. Unit contact details must be generic unit addresses. This should be confirmed against the Ministry's privacy officer (open question 5).

### Open questions for the client

1. **Name.** Is "יחד בונים" approved? Other options: "משרד אחד", "בונים גשרים".
2. **Launch month.** Today is 22 December. Launch on 1 January 2027, or a soft start in the last week of December?
3. **Who manages themes?** Proposed: ADMIN, CONTENT_EDITOR, HR.
4. **Per-unit visibility.** This plan shows only a Ministry total, so that no unit is shamed. If the client wants to see which units took part, the safe form is the console only, aggregates, and no order. It should not appear in the employee app.
5. **"Ask me about" and unit contacts.** Does the privacy officer approve opt-in topics on profiles? Who writes each unit's "about" text? Without that text the directory is empty, because empty units are hidden.
6. **Accent.** Teal is also the Haifa district's chip color, and violet is the South's. Any single accent will echo some district, which looks like favoritism in a theme about all units. Proposed: let the mosaic's full palette carry the theme, keep theme text in brand navy, and leave `accent` for future themes.
