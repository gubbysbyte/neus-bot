import axios from "axios";
import { config } from "../config";
import { Article, Industry } from "../types";

interface QueryGroup {
  query: string;
  industry: Industry;
}

const QUERY_GROUPS: QueryGroup[] = [
  {
    query:
      "adtech OR ad tech OR demand side platform OR supply side platform OR ad exchange",
    industry: "AdTech",
  },
  {
    query: "DSP SSP programmatic advertising OR real-time bidding",
    industry: "AdTech",
  },
  {
    query: "gaming industry OR video game news OR esports",
    industry: "Gaming",
  },
];

interface NewsApiArticle {
  title: string;
  url: string;
  source: { name: string };
  description: string | null;
  publishedAt: string;
  urlToImage: string | null;
}

interface NewsApiResponse {
  status: string;
  totalResults: number;
  articles: NewsApiArticle[];
}

/**
 * Rotates through query groups across runs to stay within the 100 req/day free-tier limit.
 */
function pickQueryGroup(): QueryGroup {
  const hour = new Date().getHours();
  return QUERY_GROUPS[hour % QUERY_GROUPS.length];
}

export async function fetchFromNewsApi(): Promise<Article[]> {
  const group = pickQueryGroup();
  console.log(
    `[NewsAPI] Fetching "${group.industry}" with query: "${group.query}"`
  );

  try {
    const { data } = await axios.get<NewsApiResponse>(
      "https://newsapi.org/v2/everything",
      {
        params: {
          q: group.query,
          language: "en",
          sortBy: "publishedAt",
          pageSize: 20,
          apiKey: config.newsApiKey,
        },
        timeout: 15_000,
      }
    );

    if (data.status !== "ok") {
      console.error("[NewsAPI] Non-ok status:", data.status);
      return [];
    }

    return data.articles
      .filter((a) => a.title && a.url && a.title !== "[Removed]")
      .map((a) => ({
        title: a.title,
        url: a.url,
        source: a.source.name,
        industry: group.industry,
        summary: a.description,
        publishedAt: new Date(a.publishedAt),
        imageUrl: a.urlToImage,
      }));
  } catch (err) {
    console.error("[NewsAPI] Fetch error:", (err as Error).message);
    return [];
  }
}
