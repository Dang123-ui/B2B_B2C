import { getBusinessTypes } from "@fudii/api-client";
import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/features/auth/RegisterForm";
import { PUBLIC_CACHE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Đăng ký & xác minh đối tác",
  alternates: { canonical: "/dang-ky" },
};

const FALLBACK_BUSINESS_TYPES = [
  { code: "sieu-thi-mini", name: "Siêu thị mini" },
  { code: "tap-hoa", name: "Cửa hàng tạp hóa" },
  { code: "me-be", name: "Mẹ thông thái" },
  { code: "nhap-khau", name: "Siêu thị tư nhân & Cửa hàng nhập khẩu" },
  { code: "nha-hang", name: "Nhà hàng · Quán ăn" },
  { code: "cafe", name: "Quán café · Trà" },
  { code: "khach-san", name: "Khách sạn · Resort" },
  { code: "bep-an", name: "Bếp ăn công nghiệp" },
  { code: "dai-ly", name: "Đại lý · Nhà phân phối" },
  { code: "nha-may", name: "Nhà máy · Nhãn hàng" },
  { code: "chuyen-gia-khu-vuc", name: "Chuyên gia Phát triển Khu vực" },
];

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ loai?: string }>;
}) {
  const [{ loai }, liveTypes] = await Promise.all([
    searchParams,
    getBusinessTypes(PUBLIC_CACHE).catch(() => []),
  ]);

  const businessTypes =
    liveTypes.length > 0
      ? liveTypes.map(({ code, name }) => ({ code, name }))
      : FALLBACK_BUSINESS_TYPES;

  const validCodes = new Set(businessTypes.map((b) => b.code));
  const initialBusinessType = loai && validCodes.has(loai) ? loai : undefined;

  return (
    <>
      {/* Reference .phead editorial banner from dang-ky-doi-tac.html */}
      <section className="bg-gradient-to-br from-[#0A1F4D] via-[#0B2A6B] to-[#0A35A6] pb-16 pt-8 text-white">
        <div className="v17-wrap">
          <nav aria-label="Breadcrumb" className="text-xs font-medium text-[#9FB3DD]">
            <Link href="/" className="hover:text-white hover:underline">
              Trang chủ
            </Link>
            <span className="mx-2 opacity-60">›</span>
            <span className="text-white">Đăng ký đối tác</span>
          </nav>

          <div className="mt-4 max-w-3xl">
            <span className="inline-block rounded-full bg-[#F7A800]/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#F7A800]">
              Mở tài khoản B2B · Đối tác FOOD2BIZ
            </span>
            <h1 className="v39-fd mt-2.5 text-[clamp(28px,3.4vw,42px)] font-extrabold leading-tight tracking-[-0.025em] text-white">
              Đăng ký &amp; xác minh đối tác
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#C9D6F2] sm:text-[15px]">
              Mỗi đối tác có tài khoản riêng. Chọn đúng vai trò &amp; mô hình kinh doanh — sau khi
              FOOD2BIZ thẩm định thông tin, tài khoản sẽ tự động kích hoạt Dashboard phù hợp.
            </p>
          </div>
        </div>
      </section>

      {/* Reference .rg container */}
      <section className="v17-wrap -mt-8 pb-16">
        <div className="mx-auto max-w-[980px]">
          <RegisterForm businessTypes={businessTypes} initialBusinessType={initialBusinessType} />
        </div>
      </section>
    </>
  );
}
