import type { MetadataRoute } from "next";
import { PRIVATE_PATHS, SITE_URL } from "@/lib/site";

// Bot tìm kiếm (Google, Bing, ChatGPT search, Perplexity, Claude search) được phép vào khu vực công khai.
// Bot thu thập dữ liệu huấn luyện AI: theo AI_TRAINING_CRAWLERS ("allow" mặc định | "disallow") — quyết định
// kinh doanh, xem docs/architecture/seo-geo-standards.md.
// Đối chiếu tài liệu chính thức 05/12/2026: OpenAI (developers.openai.com/api/docs/bots), Anthropic
// (support.claude.com), Perplexity (docs.perplexity.ai/guides/bots). *-User: lấy trang khi người dùng hỏi AI.
const SEARCH_BOTS = ["Googlebot", "Bingbot", "OAI-SearchBot", "Claude-SearchBot", "PerplexityBot"];
const USER_FETCHERS = ["ChatGPT-User", "Claude-User", "Perplexity-User"];
// Đọc SITE_URL/AI_TRAINING_CRAWLERS lúc chạy (không đóng cứng lúc build).
export const dynamic = "force-dynamic";

const TRAINING_BOTS = ["GPTBot", "ClaudeBot", "Google-Extended", "CCBot", "Applebot-Extended"];

export default function robots(): MetadataRoute.Robots {
  const blockTraining = process.env.AI_TRAINING_CRAWLERS === "disallow";
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
      { userAgent: [...SEARCH_BOTS, ...USER_FETCHERS], allow: "/", disallow: PRIVATE_PATHS },
      blockTraining
        ? { userAgent: TRAINING_BOTS, disallow: "/" }
        : { userAgent: TRAINING_BOTS, allow: "/", disallow: PRIVATE_PATHS },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
