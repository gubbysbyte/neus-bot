import Database from "better-sqlite3";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { config } from "../config";
import { Article } from "../types";

let db: Database.Database;

function hashUrl(url: string): string {
  return crypto.createHash("sha256").update(url).digest("hex");
}

export function initDb(): void {
  const dir = path.dirname(config.dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(config.dbPath);
  db.pragma("journal_mode = WAL");

  db.exec(`
    CREATE TABLE IF NOT EXISTS sent_articles (
      url_hash TEXT PRIMARY KEY,
      url      TEXT NOT NULL,
      title    TEXT NOT NULL,
      sent_at  TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
}

export function filterNew(articles: Article[]): Article[] {
  const check = db.prepare(
    "SELECT 1 FROM sent_articles WHERE url_hash = ?"
  );

  return articles.filter((article) => {
    const hash = hashUrl(article.url);
    const exists = check.get(hash);
    return !exists;
  });
}

export function markSent(articles: Article[]): void {
  const insert = db.prepare(
    "INSERT OR IGNORE INTO sent_articles (url_hash, url, title) VALUES (?, ?, ?)"
  );

  const transaction = db.transaction((items: Article[]) => {
    for (const article of items) {
      insert.run(hashUrl(article.url), article.url, article.title);
    }
  });

  transaction(articles);
}

export function purgeOld(): void {
  const days = config.purgeAfterDays;
  const result = db.prepare(
    `DELETE FROM sent_articles WHERE sent_at < datetime('now', '-${days} days')`
  ).run();
  if (result.changes > 0) {
    console.log(`[Dedup] Purged ${result.changes} old entries`);
  }
}

export function closeDb(): void {
  if (db) db.close();
}
