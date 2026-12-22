import { Module } from "@nestjs/common";
import { ThemeModule } from "../theme/theme.module";
import { WorldModule } from "../world/world.module";
import { FeedController } from "./feed.controller";
import { FeedService } from "./feed.service";

@Module({
  imports: [WorldModule, ThemeModule],
  controllers: [FeedController],
  providers: [FeedService],
})
export class FeedModule {}
