import Parser from "rss-parser";
import { RSS_FEEDS } from "./feeds";
import { Article, Industry } from "../types";

const parser = new Parser({
  timeout: 15_000,
  headers: {
    "User-Agent": "NewsDeliveryBot/1.0",
  },
});

async function fetchSingleFeed(
  feedUrl: string,
  sourceName: string,
  industry: Industry
): Promise<Article[]> {
  try {
    const feed = await parser.parseURL(feedUrl);
    return (feed.items || [])
      .filter((item) => item.title && item.link)
      .map((item) => ({
        title: item.title!,
        url: item.link!,
        source: sourceName,
        industry,
        summary: item.contentSnippet?.slice(0, 300) || null,
        publishedAt: item.isoDate ? new Date(item.isoDate) : null,
        imageUrl: null,
      }));
  } catch (err) {
    console.error(
      `[RSS] Failed to fetch ${sourceName}:`,
      (err as Error).message
    );
    return [];
  }
}

export async function fetchFromRss(): Promise<Article[]> {
  console.log(`[RSS] Fetching from ${RSS_FEEDS.length} feeds...`);

  const results = await Promise.allSettled(
    RSS_FEEDS.map((feed) =>
      fetchSingleFeed(feed.url, feed.name, feed.industry)
    )
  );

  const articles: Article[] = [];
  for (const result of results) {
    if (result.status === "fulfilled") {
      articles.push(...result.value);
    }
  }

  console.log(`[RSS] Collected ${articles.length} articles total`);
  return articles;
}
