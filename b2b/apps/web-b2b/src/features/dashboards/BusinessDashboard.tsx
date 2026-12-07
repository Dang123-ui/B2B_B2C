"use client";

import { getPortal, type Me, type PortalTab } from "@fudii/api-client";
import { RequireAuth, useLogout } from "@fudii/auth-client";
import { Button } from "@fudii/ui/components/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@fudii/ui/components/tabs";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, type CSSProperties } from "react";

// Nội dung từng tab theo 11 file TaiKhoan_*.html (xem docs/architecture/html-mapping.md).
// Module đơn hàng/chứng từ chưa có ở backend → trạng thái trống trung thực, không dữ liệu giả.
const TAB: Record<PortalTab, { label: string; empty: string }> = {
  overview: {
    label: "Tổng quan",
    empty: "Việc cần làm hôm nay, chỉ số và AI Insights sẽ hiện khi có dữ liệu đơn hàng.",
  },
  orders: {
    label: "Đơn hàng",
    empty:
      "Chưa có đơn hàng. Đơn đặt trên website bán hàng sẽ được đồng bộ về đây khi có tích hợp.",
  },
  documents: {
    label: "Chứng từ",
    empty: "Hóa đơn, chứng từ nhập khẩu và giấy tờ ATTP sẽ lưu tại đây.",
  },
  profile: { label: "Hồ sơ & xác minh", empty: "Hồ sơ pháp lý và hợp đồng điện tử." },
  permissions: { label: "Phân quyền", empty: "Mời nhân viên và quy định ai được xem dữ liệu nào." },
};

function Dashboard({ me }: { me: Me }) {
  const router = useRouter();
  const logout = useLogout();
  const portal = useQuery({ queryKey: ["portal"], queryFn: getPortal });
  if (portal.isPending) return <p className="text-muted-foreground">Đang tải dashboard…</p>;
  if (portal.isError)
    return (
      <p role="alert" className="text-destructive">
        Không tải được dashboard: {portal.error.message}
      </p>
    );

  const { organization, business_type: bt } = portal.data;
  return (
    <div style={{ "--segment": bt.accent } as CSSProperties}>
      <section className="rounded-lg border border-t-4 border-t-segment bg-card p-6">
        <p className="text-sm text-muted-foreground">
          {bt.persona} · {me.full_name}
        </p>
        <h1 className="mt-1 text-3xl font-bold">
          <span aria-hidden="true">{bt.icon}</span> {organization.name}
        </h1>
        <p className="mt-1">
          {bt.name} — {bt.tagline}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">🔒 {bt.data_scope}</p>
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => logout().then(() => router.replace("/dang-nhap"))}
        >
          Đăng xuất
        </Button>
      </section>
      <Tabs defaultValue={bt.tabs[0]} className="mt-6">
        <TabsList>
          {bt.tabs.map((t) => (
            <TabsTrigger key={t} value={t}>
              {TAB[t].label}
            </TabsTrigger>
          ))}
        </TabsList>
        {bt.tabs.map((t) => (
          <TabsContent key={t} value={t} className="rounded-lg border bg-card p-6">
            <h2 className="text-xl font-bold">{TAB[t].label}</h2>
            <p className="mt-2 text-muted-foreground">{TAB[t].empty}</p>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

export function BusinessDashboard() {
  const router = useRouter();
  const toLogin = useCallback(() => router.replace("/dang-nhap?next=/tai-khoan"), [router]);
  return (
    <RequireAuth app="b2b" onAnonymous={toLogin}>
      {(me) => <Dashboard me={me} />}
    </RequireAuth>
  );
}
