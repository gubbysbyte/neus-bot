import dotenv from "dotenv";
import path from "path";

dotenv.config();

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  discordWebhookUrl: requireEnv("DISCORD_WEBHOOK_URL"),
  newsApiKey: requireEnv("NEWSAPI_KEY"),
  geminiApiKey: requireEnv("GEMINI_API_KEY"),

  // Every 3 hours during 9 AM - 9 PM: 9:00, 12:00, 15:00, 18:00
  cronSchedule: process.env.CRON_SCHEDULE || "0 9,12,15,18 * * *",

  dbPath: process.env.DB_PATH || path.join(process.cwd(), "data", "news.db"),
  purgeAfterDays: 30,

  articlesPerIndustry: 5,
  maxArticlesPerRun: 10,
  rateLimitDelayMs: 1200,

  activeHourStart: 9,
  activeHourEnd: 21,
};
