import type { ReactNode } from "react";
import { JsonLd } from "@/components/JsonLd";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getPublicCompanies } from "@/lib/data";
import { organizationLd, websiteLd } from "@/lib/seo/structured-data";
import { AgentTools } from "@/lib/webmcp/AgentTools";

// Server-render mỗi request (HTML đầy đủ cho crawler, không cần JS), không prerender lúc build.
// Tuyệt đối không gọi auth/personalization trong public layout để giữ khả năng cache & crawl.
export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const companies = await getPublicCompanies();
  return (
    <>
      <a
        href="#noi-dung"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Bỏ qua tới nội dung
      </a>
      <SiteHeader />
      <main id="noi-dung" className="mx-auto max-w-6xl px-4 py-8">
        {children}
      </main>
      <div className="pb-16 md:pb-0">
        <SiteFooter companies={companies} />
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
