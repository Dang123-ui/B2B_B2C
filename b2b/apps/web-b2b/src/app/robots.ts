import type { MetadataRoute } from "next";
import { PRIVATE_PATHS, SITE_URL } from "@/lib/site";

// Bot tìm kiếm (Google, Bing, ChatGPT search, Perplexity, Claude search) được phép vào khu vực công khai.
// Bot thu thập dữ liệu huấn luyện AI: theo AI_TRAINING_CRAWLERS ("allow" mặc định | "disallow") — quyết định
// kinh doanh, xem docs/architecture/seo-geo-standards.md.
const SEARCH_BOTS = ["Googlebot", "Bingbot", "OAI-SearchBot", "PerplexityBot", "Claude-SearchBot"];
const TRAINING_BOTS = ["GPTBot", "ClaudeBot", "Google-Extended", "CCBot", "Applebot-Extended"];

export default function robots(): MetadataRoute.Robots {
  const blockTraining = process.env.AI_TRAINING_CRAWLERS === "disallow";
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
      { userAgent: SEARCH_BOTS, allow: "/", disallow: PRIVATE_PATHS },
      blockTraining
        ? { userAgent: TRAINING_BOTS, disallow: "/" }
        : { userAgent: TRAINING_BOTS, allow: "/", disallow: PRIVATE_PATHS },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
