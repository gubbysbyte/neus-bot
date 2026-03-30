import axios from "axios";
import { config } from "../config";
import { Article } from "../types";
import { formatArticle } from "./formatter";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function sendToDiscord(articles: Article[]): Promise<number> {
  if (articles.length === 0) {
    console.log("[Discord] No new articles to send.");
    return 0;
  }

  const capped = articles.slice(0, config.maxArticlesPerRun);
  console.log(
    `[Discord] Sending ${capped.length} articles (${articles.length} available, cap ${config.maxArticlesPerRun})`
  );

  const adtechCount = capped.filter((a) => a.industry === "AdTech").length;
  const gamingCount = capped.filter((a) => a.industry === "Gaming").length;

  const headerParts: string[] = [];
  if (adtechCount > 0) headerParts.push(`\uD83D\uDCE2 ${adtechCount} AdTech`);
  if (gamingCount > 0) headerParts.push(`\uD83C\uDFAE ${gamingCount} Gaming`);
  const headerLine = headerParts.join("  \u2502  ");

  try {
    await axios.post(
      config.discordWebhookUrl,
      {
        content: `\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\n**\uD83D\uDCF0  Fresh News Drop**\n${headerLine}\n\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500`,
      },
      { headers: { "Content-Type": "application/json" }, timeout: 10_000 }
    );
  } catch {
    // Non-critical, continue sending articles
  }

  await sleep(config.rateLimitDelayMs);

  let sentCount = 0;

  for (const article of capped) {
    const embed = formatArticle(article);

    try {
      await axios.post(
        config.discordWebhookUrl,
        { embeds: [embed] },
        { headers: { "Content-Type": "application/json" }, timeout: 10_000 }
      );
      sentCount++;
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 429) {
        const retryAfter =
          Number(err.response.headers["retry-after"]) || 5;
        console.warn(`[Discord] Rate limited, waiting ${retryAfter}s...`);
        await sleep(retryAfter * 1000);
        try {
          await axios.post(
            config.discordWebhookUrl,
            { embeds: [embed] },
            {
              headers: { "Content-Type": "application/json" },
              timeout: 10_000,
            }
          );
          sentCount++;
        } catch {
          console.error("[Discord] Retry failed, skipping article");
        }
      } else {
        console.error(
          "[Discord] Send error:",
          (err as Error).message
        );
      }
    }

    await sleep(config.rateLimitDelayMs);
  }

  return sentCount;
}
