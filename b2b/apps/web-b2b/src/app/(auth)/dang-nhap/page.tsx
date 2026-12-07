import type { Metadata } from "next";
import { B2BLogin } from "@/features/auth/B2BLogin";

export const metadata: Metadata = { title: "Đăng nhập", alternates: { canonical: "/dang-nhap" } };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="text-3xl font-bold">Đăng nhập</h1>
      <p className="mt-1 text-muted-foreground">
        Một tài khoản cho cả hệ thống: doanh nghiệp vào dashboard của mình, quản trị viên và cộng
        tác viên được chuyển tới đúng ứng dụng.
      </p>
      <B2BLogin next={next?.startsWith("/") && !next.startsWith("//") ? next : "/tai-khoan"} />
    </>
  );
}
