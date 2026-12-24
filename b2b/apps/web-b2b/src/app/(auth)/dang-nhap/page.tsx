import type { Metadata } from "next";
import Link from "next/link";
import { B2BLogin } from "@/features/auth/B2BLogin";

export const metadata: Metadata = { title: "Đăng nhập", alternates: { canonical: "/dang-nhap" } };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : "/tai-khoan";

  return (
    <>
      {/* Reference .ac-h navy editorial banner */}
      <section className="bg-gradient-to-br from-[#0A1F4D] via-[#0B2A6B] to-[#0A35A6] pb-16 pt-8 text-white">
        <div className="v17-wrap">
          <nav aria-label="Breadcrumb" className="text-xs font-medium text-[#9FB3DD]">
            <Link href="/" className="hover:text-white hover:underline">
              Trang chủ
            </Link>
            <span className="mx-2 opacity-60">›</span>
            <span className="text-white">Đăng nhập tài khoản</span>
          </nav>

          <div className="mt-4 max-w-2xl">
            <span className="inline-block rounded-full bg-[#F7A800]/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#F7A800]">
              Tài khoản FOOD2BIZ
            </span>
            <h1 className="v39-fd mt-2.5 text-[clamp(28px,3.4vw,42px)] font-extrabold leading-tight tracking-[-0.025em] text-white">
              Đăng nhập hệ thống
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#C9D6F2] sm:text-[15px]">
              Một tài khoản duy nhất cho cả hệ thống: doanh nghiệp tự động mở đúng Dashboard theo mô
              hình kinh doanh, quản trị viên và cộng tác viên được điều hướng tới đúng ứng dụng.
            </p>
          </div>
        </div>
      </section>

      {/* Reference .rg-b / .au 2-column card */}
      <section className="v17-wrap -mt-8 pb-16">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="rounded-[20px] border border-[#DCE4F2] bg-white p-6 shadow-[0_20px_50px_-24px_rgba(10,31,77,0.28)] sm:p-8">
            <div className="mb-5 border-b border-[#ECEFF5] pb-4">
              <h2 className="v39-fd text-xl font-extrabold text-[#0E1A33]">Thông tin đăng nhập</h2>
              <p className="mt-1 text-xs text-[#5B6474]">
                Sử dụng email và mật khẩu đã được FOOD2BIZ phê duyệt kích hoạt.
              </p>
            </div>
            <B2BLogin next={safeNext} />
          </div>

          <aside className="space-y-4 rounded-[20px] border border-[#DCE4F2] bg-white p-6 shadow-sm sm:p-7">
            <h2 className="v39-fd text-lg font-extrabold text-[#0E1A33]">
              Sau khi đăng nhập, bạn có gì?
            </h2>
            <ul className="space-y-3 text-sm text-[#344054]">
              <li className="flex items-start gap-3 rounded-xl bg-[#F6F8FC] p-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#0A35A6] text-xs font-extrabold text-white">
                  01
                </span>
                <div>
                  <b className="block text-[#0E1A33]">Dashboard riêng theo mô hình</b>
                  <span className="text-xs text-[#5B6474]">
                    Tự động hiển thị không gian làm việc đúng ngành hàng bạn đã đăng ký (siêu thị
                    mini, tạp hóa, nhà hàng, café, khách sạn, đại lý…).
                  </span>
                </div>
              </li>
              <li className="flex items-start gap-3 rounded-xl bg-[#F6F8FC] p-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#0A35A6] text-xs font-extrabold text-white">
                  02
                </span>
                <div>
                  <b className="block text-[#0E1A33]">Hồ sơ &amp; chính sách B2B riêng</b>
                  <span className="text-xs text-[#5B6474]">
                    Theo dõi hồ sơ xác minh doanh nghiệp, phân quyền thành viên và danh mục nguồn
                    hàng phù hợp.
                  </span>
                </div>
              </li>
              <li className="flex items-start gap-3 rounded-xl bg-[#F6F8FC] p-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#0A35A6] text-xs font-extrabold text-white">
                  03
                </span>
                <div>
                  <b className="block text-[#0E1A33]">Bảo mật phiên đăng nhập</b>
                  <span className="text-xs text-[#5B6474]">
                    Xác thực tập trung qua Cookie HttpOnly &amp; CSRF, cô lập dữ liệu hoàn toàn giữa
                    các doanh nghiệp.
                  </span>
                </div>
              </li>
            </ul>

            <div className="rounded-xl border border-[#DCE4F2] bg-[#EEF3FF]/60 p-4 text-xs text-[#344054]">
              <p className="font-bold text-[#0A35A6]">Chưa có tài khoản đối tác?</p>
              <p className="mt-1">
                Đăng ký trong 1 phút để FOOD2BIZ xác minh và mở Dashboard theo đúng mô hình kinh
                doanh của anh/chị.
              </p>
              <Link
                href="/dang-ky"
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#0A35A6] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#082B8A]"
              >
                Đăng ký tài khoản đối tác →
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
