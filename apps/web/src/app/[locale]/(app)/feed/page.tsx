import type { Channel, FeedPage } from "@moch/contracts";
import { setRequestLocale } from "next-intl/server";
import { FeedClient } from "@/components/feed/FeedClient";
import { serverFetchOrLogin } from "@/lib/api";
import { getTheme, onSurface } from "@/lib/theme";

export default async function FeedRoute({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tag?: string }>;
}) {
  const { locale } = await params;
  const { tag } = await searchParams;
  setRequestLocale(locale);

  // While a monthly theme is live on the feed, its tag is a filter beside the channels.
  const theme = await getTheme();
  const themeTag =
    onSurface(theme, "feed") && theme.tagSlug ? { slug: theme.tagSlug, name: locale === "he" ? theme.nameHe : theme.nameEn } : null;
  const initialTag = themeTag && tag === themeTag.slug ? themeTag.slug : null;

  // The first page is rendered on the server so the feed is readable before any
  // JavaScript executes; everything after that is client-side.
  const [channels, firstPage] = await Promise.all([
    serverFetchOrLogin<Channel[]>("/feed/channels", locale),
    serverFetchOrLogin<FeedPage>(
      `/feed/posts?limit=10${initialTag ? `&tag=${encodeURIComponent(initialTag)}` : ""}`,
      locale,
    ),
  ]);

  return (
    <div className="mx-auto w-full max-w-2xl">
      <FeedClient
        locale={locale}
        channels={channels}
        initialPage={firstPage}
        themeTag={themeTag}
        initialTag={initialTag}
      />
    </div>
  );
}
