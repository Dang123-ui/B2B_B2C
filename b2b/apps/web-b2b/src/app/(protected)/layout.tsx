import { ApiProvider } from "@fudii/api-client/react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";

// Khu vực riêng tư: render phía trình duyệt bằng cookie phiên của người dùng → không có dữ liệu
// tài khoản trong HTML server hay cache chung; không index.
export const metadata: Metadata = { title: "Tài khoản", robots: { index: false, follow: false } };

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <ApiProvider>
      <SiteHeader />
      <main id="noi-dung" className="mx-auto max-w-6xl px-4 py-8">
        {children}
      </main>
    </ApiProvider>
  );
}
