import { Controller, Get, Put, Query } from "@nestjs/common";
import {
  type AskMeAbout,
  AskMeAboutSchema,
  type CurrentTheme,
  type PublicTheme,
  type UnitDirectory,
} from "@moch/contracts";
import { CurrentUser, Public } from "../auth/decorators";
import type { AuthenticatedUser } from "../auth/types";
import { ZodBody } from "../common/zod-body.decorator";
import { ThemeService } from "./theme.service";

@Controller("theme")
export class ThemeController {
  constructor(private readonly themes: ThemeService) {}

  /** The live monthly theme for the viewer, or null. The app shell asks on every render; it is cached. */
  @Get("current")
  async current(@CurrentUser() user: AuthenticatedUser): Promise<CurrentTheme> {
    return { theme: await this.themes.current(user.scope) };
  }

  /** The login screen's one line. Only a whole-Ministry theme, and only its words. */
  @Public()
  @Get("public")
  async publicTheme(): Promise<PublicTheme> {
    return { theme: await this.themes.publicTheme() };
  }

  /** "למי פונים?" — the unit directory and, with a query, people who chose to share topics. */
  @Get("directory")
  directory(@CurrentUser() user: AuthenticatedUser, @Query("q") q?: string): Promise<UnitDirectory> {
    return this.themes.directory(q?.slice(0, 40), user.id);
  }

  @Get("ask-me-about")
  async getAskMeAbout(@CurrentUser() user: AuthenticatedUser): Promise<AskMeAbout> {
    return { topics: await this.themes.askMeAbout(user.id) };
  }

  /** "אפשר לפנות אליי בנושא…" — opt-in, written only by the employee. Never XP. */
  @Put("ask-me-about")
  async setAskMeAbout(
    @CurrentUser() user: AuthenticatedUser,
    @ZodBody(AskMeAboutSchema) body: AskMeAbout,
  ): Promise<AskMeAbout> {
    return { topics: await this.themes.setAskMeAbout(user.id, body.topics) };
  }
}
