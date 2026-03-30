import { Industry } from "../types";

export interface FeedSource {
  name: string;
  url: string;
  industry: Industry;
}

export const RSS_FEEDS: FeedSource[] = [
  // --- AdTech / Programmatic / DSP / SSP / Ad Exchange ---
  {
    name: "AdExchanger",
    url: "https://www.adexchanger.com/feed/",
    industry: "AdTech",
  },
  {
    name: "Digiday",
    url: "https://digiday.com/feed/",
    industry: "AdTech",
  },
  {
    name: "The Drum",
    url: "https://www.thedrum.com/feeds/content-type/news.xml",
    industry: "AdTech",
  },
  {
    name: "Marketing Dive",
    url: "https://www.marketingdive.com/feeds/news/",
    industry: "AdTech",
  },

  // --- Gaming ---
  {
    name: "GamesIndustry.biz",
    url: "https://www.gamesindustry.biz/feed",
    industry: "Gaming",
  },
  {
    name: "GameSpot",
    url: "https://www.gamespot.com/feeds/mashup/",
    industry: "Gaming",
  },
  {
    name: "PC Gamer",
    url: "https://www.pcgamer.com/rss/",
    industry: "Gaming",
  },
];
