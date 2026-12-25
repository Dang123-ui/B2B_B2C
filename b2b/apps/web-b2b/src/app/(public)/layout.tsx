import type { ReactNode } from "react";
import { BizziAiWidget } from "@/components/BizziAiWidget";
import { ContactWidget } from "@/components/ContactWidget";
import { JsonLd } from "@/components/JsonLd";
import { PublicRealtimeSync } from "@/components/PublicRealtimeSync";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getPublicCategories, getPublicCompanies, getPublicEcatalogues } from "@/lib/data";
import { getSiteSettings } from "@/lib/data/site-settings";
import { organizationLd, websiteLd } from "@/lib/seo/structured-data";
import { AgentTools } from "@/lib/webmcp/AgentTools";

// Server-render mỗi request (HTML đầy đủ cho crawler, không cần JS), không prerender lúc build.
// Tuyệt đối không gọi auth/personalization trong public layout để giữ khả năng cache & crawl.
export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const [companies, categories, ecatalogues, settings] = await Promise.all([
    getPublicCompanies().catch(() => []),
    getPublicCategories().catch(() => []),
    getPublicEcatalogues().catch(() => []),
    getSiteSettings(),
  ]);
  const realtimeEnabled = !(process.env.VERCEL && !process.env.API_INTERNAL_URL);
  return (
    <>
      <PublicRealtimeSync enabled={realtimeEnabled} />
      <a
        href="#noi-dung"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-[#0A35A6] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Bỏ qua tới nội dung
      </a>
      <SiteHeader categories={categories} ecatalogues={ecatalogues} settings={settings} />
      <main id="noi-dung" className="mx-auto max-w-6xl px-4 py-8">
        {children}
      </main>
      <SiteFooter companies={companies} settings={settings} />
      <div className="fixed bottom-5 right-5 z-[75] flex flex-col items-center gap-3">
        <ContactWidget config={settings.contactWidget} companies={companies} embedded />
        <BizziAiWidget config={settings.aiWidget} embedded />
      </div>
      <JsonLd data={[organizationLd(companies), websiteLd()]} />
      <AgentTools
        names={[
          "search_products",
          "list_categories",
          "search_knowledge",
          "get_business_solution",
          "get_business_contact",
        ]}
      />
    </>
  );
}
