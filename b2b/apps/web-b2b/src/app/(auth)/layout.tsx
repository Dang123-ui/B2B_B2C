import { ApiProvider } from "@fudii/api-client/react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BizziAiWidget } from "@/components/BizziAiWidget";
import { ContactWidget } from "@/components/ContactWidget";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getPublicCategories, getPublicCompanies, getPublicEcatalogues } from "@/lib/data";
import { getSiteSettings } from "@/lib/data/site-settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const [companies, categories, ecatalogues, settings] = await Promise.all([
    getPublicCompanies().catch(() => []),
    getPublicCategories().catch(() => []),
    getPublicEcatalogues().catch(() => []),
    getSiteSettings(),
  ]);

  return (
    <ApiProvider>
      <SiteHeader categories={categories} ecatalogues={ecatalogues} settings={settings} />
      <main id="noi-dung" className="min-h-screen bg-[#F4F6F9]">
        <div className="v39-auth-root pt-[72px]">{children}</div>
      </main>
      <SiteFooter companies={companies} settings={settings} />
      <div className="fixed bottom-5 right-5 z-[75] flex flex-col items-center gap-3">
        <ContactWidget config={settings.contactWidget} companies={companies} embedded />
        <BizziAiWidget config={settings.aiWidget} embedded />
      </div>
    </ApiProvider>
  );
}
