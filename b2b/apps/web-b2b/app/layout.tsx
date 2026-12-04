import "@fudii/ui/styles.css";
import { AppShell } from "@fudii/ui";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "FOOD2BIZ · FUDII B2B",
  description:
    "Thực phẩm nhập khẩu chính ngạch cho mini mart, tạp hóa, nhà hàng, bếp tiệc, đại lý.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <AppShell
          title="B2B"
          nav={[
            { href: "/", label: "Trang chủ" },
            { href: "/portal", label: "Business Portal" },
          ]}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
