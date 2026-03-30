export type Industry = "AdTech" | "Gaming";

export interface Article {
  title: string;
  url: string;
  source: string;
  industry: Industry;
  summary: string | null;
  publishedAt: Date | null;
  imageUrl: string | null;
  aiTitle?: string;
  aiSummary?: string;
}

export interface DiscordEmbed {
  title: string;
  url: string;
  description: string;
  color: number;
  author?: { name: string; icon_url?: string };
  footer: { text: string; icon_url?: string };
  timestamp?: string;
  thumbnail?: { url: string };
  fields?: { name: string; value: string; inline?: boolean }[];
}
