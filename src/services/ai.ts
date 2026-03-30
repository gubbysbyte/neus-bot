import axios from "axios";
import { config } from "../config";
import { Article } from "../types";

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${config.geminiApiKey}`;

interface GeminiResponse {
  candidates?: {
    content?: {
      parts?: { text?: string }[];
    };
  }[];
}

interface AiResult {
  aiTitle: string;
  aiSummary: string;
}

function buildPrompt(articles: Article[]): string {
  const items = articles
    .map(
      (a, i) =>
        `[${i}] Title: ${a.title}\nSource: ${a.source}\nSnippet: ${a.summary || "N/A"}`
    )
    .join("\n\n");

  return `You are a news editor for an industry newsletter covering AdTech (DSP, SSP, ad exchanges, programmatic advertising) and Gaming.

For each article below, generate:
1. A SHORT title (max 10 words, punchy, no clickbait)
2. A 2-3 sentence summary explaining why this matters to someone in the industry

Reply ONLY with valid JSON — an array of objects with keys "index", "title", "summary".
No markdown, no explanation, just the JSON array.

Articles:
${items}`;
}

function parseResponse(text: string, count: number): AiResult[] {
  const cleaned = text.replace(/```json\s*/g, "").replace(/```/g, "").trim();

  try {
    const parsed = JSON.parse(cleaned) as {
      index: number;
      title: string;
      summary: string;
    }[];
    const results: AiResult[] = [];

    for (let i = 0; i < count; i++) {
      const match = parsed.find((p) => p.index === i);
      results.push({
        aiTitle: match?.title || "",
        aiSummary: match?.summary || "",
      });
    }
    return results;
  } catch (err) {
    console.error("[AI] Failed to parse response:", (err as Error).message);
    return Array.from({ length: count }, () => ({
      aiTitle: "",
      aiSummary: "",
    }));
  }
}

export async function enrichArticles(articles: Article[]): Promise<Article[]> {
  if (articles.length === 0) return articles;

  console.log(`[AI] Generating summaries for ${articles.length} articles...`);

  try {
    const { data } = await axios.post<GeminiResponse>(
      GEMINI_URL,
      {
        contents: [{ parts: [{ text: buildPrompt(articles) }] }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 2048,
        },
      },
      { timeout: 30_000 }
    );

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    if (!text) {
      console.warn("[AI] Empty response from Gemini");
      return articles;
    }

    const results = parseResponse(text, articles.length);

    return articles.map((article, i) => ({
      ...article,
      aiTitle: results[i].aiTitle || article.title,
      aiSummary: results[i].aiSummary || article.summary || "",
    }));
  } catch (err) {
    console.error("[AI] Gemini API error:", (err as Error).message);
    return articles;
  }
}
