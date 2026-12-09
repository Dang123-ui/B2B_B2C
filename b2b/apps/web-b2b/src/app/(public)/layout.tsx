import { getCompanies } from "@fudii/api-client";
import type { ReactNode } from "react";
import { JsonLd } from "@/components/JsonLd";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { organizationLd, websiteLd } from "@/lib/seo/structured-data";
import { PUBLIC_CACHE } from "@/lib/site";
import { AgentTools } from "@/lib/webmcp/AgentTools";

// Server-render mỗi request (HTML đầy đủ cho crawler, không cần JS), dữ liệu API cache 5 phút.
// Không prerender lúc build → build không cần backend.
export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const companies = await getCompanies(PUBLIC_CACHE);
  return (
    <>
      <a href="#noi-dung" className="sr-only focus:not-sr-only focus:absolute focus:p-2">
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
