import "@fudii/ui/styles.css";
import { AppShell } from "@fudii/ui";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "FUDII · Quản trị",
  description: "Web quản trị và vận hành FUDII.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <AppShell title="Quản trị">{children}</AppShell>
      </body>
    </html>
  );
}
