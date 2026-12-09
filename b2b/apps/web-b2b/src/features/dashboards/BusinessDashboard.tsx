"use client";

import { getPortal, getSolutions, type Me, type PortalTab } from "@fudii/api-client";
import { RequireAuth, useLogout } from "@fudii/auth-client";
import { Button } from "@fudii/ui/components/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@fudii/ui/components/tabs";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCallback, type CSSProperties } from "react";

// Cấu trúc 5 tab theo 11 mẫu TaiKhoan_*.html. Chỉ hiển thị dữ liệu được API xác nhận.
const TAB: Record<PortalTab, { label: string; empty: string }> = {
  overview: { label: "Tổng quan", empty: "" },
  orders: {
    label: "Đơn hàng",
    empty:
      "Chưa có dữ liệu đơn hàng trong FUDII. Mua hàng được thực hiện trên website bán hàng Phát Kiến Gia; việc đồng bộ đơn hàng cần được xác nhận riêng.",
  },
  documents: {
    label: "Chứng từ",
    empty:
      "Chưa có API chứng từ cho tài khoản này. Hồ sơ sản phẩm công khai có thể xem trong danh mục sản phẩm.",
  },
  profile: { label: "Hồ sơ & xác minh", empty: "" },
  permissions: { label: "Phân quyền", empty: "" },
};

function Dashboard({ me }: { me: Me }) {
  const router = useRouter();
  const logout = useLogout();
  const portal = useQuery({ queryKey: ["portal"], queryFn: getPortal });
  const solutions = useQuery({ queryKey: ["dashboard-solutions"], queryFn: getSolutions });
  if (portal.isPending) return <p className="text-muted-foreground">Đang tải dashboard…</p>;
  if (portal.isError)
    return (
      <p role="alert" className="text-destructive">
        Không tải được dashboard: {portal.error.message}
      </p>
    );

  const { organization, business_type: bt } = portal.data;
  const solution = solutions.data?.find((item) => item.segment === bt.code);
  return (
    <div style={{ "--segment": bt.accent } as CSSProperties} className="pb-8">
      <nav aria-label="Đường dẫn" className="mb-4 text-sm text-muted-foreground">
        <Link href="/" className="hover:underline">
          Trang chủ
        </Link>
        <span className="mx-2">›</span>
        <span>Tài khoản · {bt.name}</span>
      </nav>
      <section className="rounded-[18px] border border-[#DDE4EE] bg-[#F5F7FB] p-5 sm:p-7">
        <div className="flex flex-wrap items-start gap-4">
          <span
            aria-hidden="true"
            className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white text-3xl shadow-sm sm:h-16 sm:w-16"
          >
            {bt.icon}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-widest text-segment">
              {bt.persona} · {me.full_name || me.email}
            </p>
            <h1 className="mt-1 break-words text-2xl font-extrabold text-[#0B1B30] sm:text-4xl">
              {organization.name}
            </h1>
            <p className="mt-2 max-w-3xl text-sm text-muted-foreground">{bt.tagline}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
            onClick={() => logout().then(() => router.replace("/dang-nhap"))}
          >
            Đăng xuất
          </Button>
        </div>
        <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full bg-[#EAF0F8] px-3 py-1 text-[#0B2545]">{bt.name}</span>
          <span className="max-w-full rounded-lg bg-white px-3 py-1 text-[#0B2545]">
            🔒 {bt.data_scope}
          </span>
        </div>
      </section>
      <Tabs defaultValue={bt.tabs[0]} className="mt-6">
        <div className="overflow-x-auto overflow-y-hidden pb-1">
          <TabsList
            variant="line"
            className="flex h-auto w-max min-w-full justify-start gap-1 rounded-none border-b border-[#DDE4EE] bg-transparent p-0"
          >
            {bt.tabs.map((t) => (
              <TabsTrigger key={t} value={t} className="shrink-0 rounded-t-xl px-4 py-3 text-sm">
                {TAB[t].label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        {bt.tabs.map((t) => (
          <TabsContent key={t} value={t} className="mt-5">
            {t === "overview" ? (
              <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
                <div className="space-y-5">
                  <section
                    className="rounded-[18px] border border-[#DDE4EE] bg-white p-5"
                    aria-labelledby="dashboard-actions"
                  >
                    <h2 id="dashboard-actions" className="text-xl font-bold">
                      Việc có thể làm hôm nay
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Lối tắt dựa trên hồ sơ và nội dung công khai; chưa có dữ liệu giao dịch để tạo
                      việc tự động.
                    </p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <Link
                        href={solution ? `/giai-phap/${solution.segment}` : "/giai-phap"}
                        className="rounded-xl border border-[#DDE4EE] p-4 hover:border-segment"
                      >
                        <strong className="block">Xem giải pháp theo mô hình</strong>
                        <span className="mt-1 block text-sm text-muted-foreground">
                          {solution?.name ?? "Khám phá các giải pháp hiện có"}
                        </span>
                      </Link>
                      <Link
                        href="/san-pham"
                        className="rounded-xl border border-[#DDE4EE] p-4 hover:border-segment"
                      >
                        <strong className="block">Tra cứu sản phẩm</strong>
                        <span className="mt-1 block text-sm text-muted-foreground">
                          Quy cách, nguồn gốc và website bán hàng
                        </span>
                      </Link>
                      <Link
                        href="/ecatalogue"
                        className="rounded-xl border border-[#DDE4EE] p-4 hover:border-segment"
                      >
                        <strong className="block">Mở eCatalogue</strong>
                        <span className="mt-1 block text-sm text-muted-foreground">
                          Danh mục phù hợp với kênh bán
                        </span>
                      </Link>
                      <Link
                        href="/cong-thuc"
                        className="rounded-xl border border-[#DDE4EE] p-4 hover:border-segment"
                      >
                        <strong className="block">Xem công thức</strong>
                        <span className="mt-1 block text-sm text-muted-foreground">
                          Gợi ý ứng dụng sản phẩm
                        </span>
                      </Link>
                    </div>
                  </section>
                  {solution && (
                    <section className="rounded-[18px] border border-[#DDE4EE] bg-white p-5">
                      <p className="text-xs font-bold uppercase tracking-widest text-segment">
                        Giải pháp cho {bt.name}
                      </p>
                      <h2 className="mt-2 text-xl font-bold">{solution.name}</h2>
                      <p className="mt-2 text-sm text-muted-foreground">{solution.tagline}</p>
                      <Link
                        href={`/giai-phap/${solution.segment}`}
                        className="mt-4 inline-block text-sm font-bold text-segment hover:underline"
                      >
                        Xem chi tiết →
                      </Link>
                    </section>
                  )}
                </div>
                <aside className="space-y-5">
                  <section className="rounded-[18px] border border-[#DDE4EE] bg-white p-5">
                    <h2 className="text-lg font-bold">Nguồn dữ liệu</h2>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Hồ sơ tài khoản và tổ chức lấy từ backend FUDII. Danh mục, giải pháp và công
                      thức là nội dung công khai.
                    </p>
                    <p className="mt-3 rounded-lg bg-[#F5F7FB] p-3 text-xs text-muted-foreground">
                      Chỉ số đơn hàng, AI Insights và hỏi dữ liệu cần nguồn giao dịch được doanh
                      nghiệp cung cấp.
                    </p>
                  </section>
                  <section className="rounded-[18px] border border-[#DDE4EE] bg-white p-5">
                    <h2 className="text-lg font-bold">Tài khoản của bạn</h2>
                    <p className="mt-2 text-sm">{me.full_name || me.email}</p>
                    <p className="text-sm text-muted-foreground">{me.email}</p>
                  </section>
                </aside>
              </div>
            ) : t === "profile" ? (
              <section className="rounded-[18px] border border-[#DDE4EE] bg-white p-5 sm:p-6">
                <h2 className="text-xl font-bold">Hồ sơ & xác minh</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Thông tin đã được lưu trong tài khoản FUDII.
                </p>
                <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-bold uppercase text-muted-foreground">
                      Tên tài khoản
                    </dt>
                    <dd className="mt-1 font-semibold">{me.full_name || "Chưa cập nhật"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-muted-foreground">Email</dt>
                    <dd className="mt-1 break-all font-semibold">{me.email}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-muted-foreground">
                      Doanh nghiệp
                    </dt>
                    <dd className="mt-1 font-semibold">{organization.name}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-muted-foreground">Loại hình</dt>
                    <dd className="mt-1 font-semibold">{bt.name}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-muted-foreground">
                      Trạng thái tài khoản
                    </dt>
                    <dd className="mt-1 font-semibold">
                      {me.status === "active" ? "Đang hoạt động" : me.status}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-muted-foreground">
                      Trạng thái doanh nghiệp
                    </dt>
                    <dd className="mt-1 font-semibold">
                      {organization.status === "active" ? "Đang hoạt động" : organization.status}
                    </dd>
                  </div>
                </dl>
                <p className="mt-5 rounded-lg bg-[#F5F7FB] p-3 text-sm text-muted-foreground">
                  Chứng từ xác minh và hợp đồng điện tử chưa được cung cấp qua API.
                </p>
              </section>
            ) : t === "permissions" ? (
              <section className="rounded-[18px] border border-[#DDE4EE] bg-white p-5 sm:p-6">
                <h2 className="text-xl font-bold">Phân quyền</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Quyền hiện tại do backend cấp cho tài khoản này.
                </p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {me.permissions.map((permission) => (
                    <li
                      key={permission}
                      className="rounded-full bg-[#EAF0F8] px-3 py-1 text-sm font-semibold text-[#0B2545]"
                    >
                      {permission}
                    </li>
                  ))}
                </ul>
                {me.permissions.length === 0 && (
                  <p className="mt-4 text-sm text-muted-foreground">
                    Tài khoản chưa có quyền nghiệp vụ.
                  </p>
                )}
                <p className="mt-5 rounded-lg bg-[#F5F7FB] p-3 text-sm text-muted-foreground">
                  Chức năng mời nhân viên và cấp quyền chưa có API.
                </p>
              </section>
            ) : (
              <section className="rounded-[18px] border border-[#DDE4EE] bg-white p-5 sm:p-6">
                <h2 className="text-xl font-bold">{TAB[t].label}</h2>
                <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{TAB[t].empty}</p>
                {t === "documents" && (
                  <Link
                    href="/san-pham"
                    className="mt-4 inline-block text-sm font-bold text-segment hover:underline"
                  >
                    Xem hồ sơ sản phẩm →
                  </Link>
                )}
              </section>
            )}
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
