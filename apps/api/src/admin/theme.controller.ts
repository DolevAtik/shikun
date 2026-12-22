import { Controller, Delete, Get, HttpCode, Param, Post, Put } from "@nestjs/common";
import {
  type AdminTheme,
  type AdminThemeList,
  type AdminUnitList,
  type ThemeAnalytics,
  UnitKindSchema,
  type UpdateUnit,
  UpdateUnitSchema,
  type UpsertSpotlight,
  UpsertSpotlightSchema,
  type UpsertTheme,
  UpsertThemeSchema,
} from "@moch/contracts";
import { CurrentUser, RequirePermissions } from "../auth/decorators";
import type { AuthenticatedUser } from "../auth/types";
import { ZodBody } from "../common/zod-body.decorator";
import { AdminThemeService } from "./theme.service";

/** The monthly theme: create, schedule, weekly spotlights. */
@Controller("admin/themes")
@RequirePermissions("admin:access", "theme:manage")
export class AdminThemesController {
  constructor(private readonly themes: AdminThemeService) {}

  @Get()
  list(): Promise<AdminThemeList> {
    return this.themes.list();
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @ZodBody(UpsertThemeSchema) body: UpsertTheme): Promise<AdminTheme> {
    return this.themes.create(user, body);
  }

  @Put(":id")
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @ZodBody(UpsertThemeSchema) body: UpsertTheme,
  ): Promise<AdminTheme> {
    return this.themes.update(user, id, body);
  }

  @Delete(":id")
  @HttpCode(204)
  remove(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string): Promise<void> {
    return this.themes.remove(user, id);
  }

  @Put(":id/spotlights")
  setSpotlight(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @ZodBody(UpsertSpotlightSchema) body: UpsertSpotlight,
  ): Promise<AdminTheme> {
    return this.themes.setSpotlight(user, id, body);
  }

  @Delete(":id/spotlights/:spotlightId")
  removeSpotlight(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Param("spotlightId") spotlightId: string,
  ): Promise<AdminTheme> {
    return this.themes.removeSpotlight(user, id, spotlightId);
  }
}

/** The unit directory ("למי פונים?"): what each unit does and how to reach it. */
@Controller("admin/units")
@RequirePermissions("admin:access", "theme:manage")
export class AdminUnitsController {
  constructor(private readonly themes: AdminThemeService) {}

  @Get()
  list(): Promise<AdminUnitList> {
    return this.themes.units();
  }

  @Put(":kind/:id")
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("kind") kind: string,
    @Param("id") id: string,
    @ZodBody(UpdateUnitSchema) body: UpdateUnit,
  ): Promise<AdminUnitList> {
    return this.themes.updateUnit(user, UnitKindSchema.parse(kind), id, body);
  }
}

/** Did the theme work? Aggregates only. */
@Controller("admin/theme-analytics")
@RequirePermissions("admin:access", "analytics:view")
export class AdminThemeAnalyticsController {
  constructor(private readonly themes: AdminThemeService) {}

  @Get()
  get(): Promise<ThemeAnalytics> {
    return this.themes.analytics();
  }
}
