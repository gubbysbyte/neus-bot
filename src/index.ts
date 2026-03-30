import cron from "node-cron";
import { config } from "./config";
import { fetchFromNewsApi } from "./sources/newsapi";
import { fetchFromRss } from "./sources/rss";
import {
  initDb,
  filterNew,
  markSent,
  purgeOld,
  closeDb,
} from "./services/dedup";
import { sendToDiscord } from "./services/discord";
import { enrichArticles } from "./services/ai";
import { Article } from "./types";

function isWithinActiveHours(): boolean {
  const hour = new Date().getHours();
  return hour >= config.activeHourStart && hour < config.activeHourEnd;
}

function sortByDate(articles: Article[]): Article[] {
  return [...articles].sort((a, b) => {
    const dateA = a.publishedAt?.getTime() ?? 0;
    const dateB = b.publishedAt?.getTime() ?? 0;
    return dateB - dateA;
  });
}

function pickBalanced(articles: Article[]): Article[] {
  const perIndustry = config.articlesPerIndustry;

  const adtech = sortByDate(
    articles.filter((a) => a.industry === "AdTech")
  ).slice(0, perIndustry);

  const gaming = sortByDate(
    articles.filter((a) => a.industry === "Gaming")
  ).slice(0, perIndustry);

  console.log(
    `[Run] Balanced pick: ${adtech.length} AdTech + ${gaming.length} Gaming`
  );

  return [...adtech, ...gaming];
}

async function run(): Promise<void> {
  console.log(`[Run] Starting news fetch at ${new Date().toISOString()}`);

  const [newsApiArticles, rssArticles] = await Promise.all([
    fetchFromNewsApi(),
    fetchFromRss(),
  ]);

  const allArticles = [...newsApiArticles, ...rssArticles];
  console.log(`[Run] Fetched ${allArticles.length} total articles`);

  const newArticles = filterNew(allArticles);
  console.log(`[Run] ${newArticles.length} are new (not previously sent)`);

  if (newArticles.length === 0) {
    console.log("[Run] Nothing new to deliver.");
    return;
  }

  const toSend = pickBalanced(newArticles);

  if (toSend.length === 0) {
    console.log("[Run] No articles after balancing.");
    return;
  }

  const enriched = await enrichArticles(toSend);

  const sentCount = await sendToDiscord(enriched);
  if (sentCount > 0) {
    markSent(toSend);
  }

  purgeOld();
  console.log(`[Run] Done. Delivered ${sentCount} articles.`);
}

function main(): void {
  console.log("=== AdTech & Gaming News Delivery Bot ===");
  initDb();

  const isOneShot = process.argv.includes("--now");

  if (isOneShot) {
    console.log("[Mode] One-shot fetch");
    run()
      .catch((err) => console.error("[Fatal]", err))
      .finally(() => closeDb());
  } else {
    console.log(`[Mode] Scheduled (cron: ${config.cronSchedule})`);
    console.log(
      `[Mode] Active hours: ${config.activeHourStart}:00 - ${config.activeHourEnd}:00`
    );
    console.log(
      `[Mode] ${config.articlesPerIndustry} AdTech + ${config.articlesPerIndustry} Gaming per run`
    );

    if (!cron.validate(config.cronSchedule)) {
      console.error(
        `[Fatal] Invalid cron expression: ${config.cronSchedule}`
      );
      process.exit(1);
    }

    if (isWithinActiveHours()) {
      run().catch((err) => console.error("[Run error]", err));
    } else {
      console.log("[Scheduler] Outside active hours, skipping initial run.");
    }

    cron.schedule(config.cronSchedule, () => {
      if (!isWithinActiveHours()) {
        console.log(
          `[Scheduler] Skipping — outside active hours (${config.activeHourStart}:00-${config.activeHourEnd}:00)`
        );
        return;
      }
      run().catch((err) => console.error("[Run error]", err));
    });

    console.log("[Scheduler] Running. Press Ctrl+C to stop.");
  }
}

main();
