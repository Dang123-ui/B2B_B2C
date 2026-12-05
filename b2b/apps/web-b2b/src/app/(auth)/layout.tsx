import { ApiProvider } from "@fudii/api-client/react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <ApiProvider>
      <SiteHeader />
      <main id="noi-dung" className="mx-auto max-w-xl px-4 py-10">
        {children}
      </main>
    </ApiProvider>
  );
}
