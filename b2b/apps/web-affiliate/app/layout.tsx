import "@fudii/ui/styles.css";
import { AppShell } from "@fudii/ui";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "FUDII · Affiliate",
  description: "Web dành cho KOL, KOC và cộng tác viên (CTV).",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <AppShell title="Affiliate">{children}</AppShell>
      </body>
    </html>
  );
}
