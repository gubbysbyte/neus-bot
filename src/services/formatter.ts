import { Article, DiscordEmbed, Industry } from "../types";

const INDUSTRY_CONFIG: Record<
  Industry,
  { color: number; emoji: string; label: string }
> = {
  AdTech: {
    color: 0xff6b35,
    emoji: "\uD83D\uDCE2",
    label: "AdTech \u2022 Advertising Industry",
  },
  Gaming: {
    color: 0x7b2ff7,
    emoji: "\uD83C\uDFAE",
    label: "Gaming Industry",
  },
};

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 1) + "\u2026";
}

function relativeTime(date: Date): string {
  const now = Date.now();
  const diffMs = now - date.getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export function formatArticle(article: Article): DiscordEmbed {
  const cfg = INDUSTRY_CONFIG[article.industry];

  const title = article.aiTitle || article.title;
  const summary = article.aiSummary || article.summary || "";

  const description = summary
    ? `${truncate(summary, 280)}\n\n[\u{1F517} Read full article](${article.url})`
    : `[\u{1F517} Read full article](${article.url})`;

  const footerParts: string[] = [article.source];
  if (article.publishedAt) {
    footerParts.push(relativeTime(article.publishedAt));
  }

  const embed: DiscordEmbed = {
    title: truncate(title, 256),
    url: article.url,
    description,
    color: cfg.color,
    author: {
      name: `${cfg.emoji}  ${cfg.label}`,
    },
    footer: {
      text: footerParts.join("  \u2022  "),
    },
  };

  if (article.publishedAt) {
    embed.timestamp = article.publishedAt.toISOString();
  }

  if (article.imageUrl) {
    embed.thumbnail = { url: article.imageUrl };
  }

  return embed;
}
