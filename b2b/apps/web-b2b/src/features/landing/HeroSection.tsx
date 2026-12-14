import Link from "next/link";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

const SERVICE_PILLARS = [
  {
    code: "01",
    title: "Nhập khẩu chính ngạch",
    text: "Hồ sơ công bố, xuất xứ, hạn dùng và quy cách đóng thùng minh bạch theo từng SKU.",
  },
  {
    code: "02",
    title: "Theo đúng mô hình kinh doanh",
    text: "9 bộ giải pháp riêng cho siêu thị mini, tạp hóa, HoReCa, café, khách sạn và đại lý.",
  },
  {
    code: "03",
    title: "Chuẩn hóa công thức & giá vốn",
    text: "Định lượng nguyên liệu theo suất và công cụ tính giá vốn từ giá nhập người dùng tự điền.",
  },
  {
    code: "04",
    title: "Đặt mua trực tiếp đơn vị phân phối",
    text: "Liên kết tới website bán hàng chính thức của đối tác phân phối khi có sẵn.",
  },
];

/**
 * Tier 1 Above-the-Fold (phục dựng cấu trúc Hero + USP bar `us20` của FOOD2BIZ v17).
 * - Đúng 1 thẻ `<h1>` duy nhất trên trang chủ.
 * - Không chờ dữ liệu tầng 2/3 để tối ưu TTFB & LCP.
 * - Tuân thủ ADR-01 (dùng SITE_NAME), ADR-09 (token hiện hành), không giá/giỏ hàng.
 */
export function HeroSection() {
  return (
    <>
      <section className="relative overflow-hidden rounded-3xl bg-navy px-5 py-10 text-white sm:px-9 sm:py-14 lg:px-14 lg:py-16">
        <div
          className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-gold/15 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[.15em] text-accent">
            {SITE_NAME} · Giải pháp thực phẩm nhập khẩu B2B
          </p>
          <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
            Thực phẩm nhập khẩu chính ngạch cho{" "}
            <span className="text-accent">cửa hàng, nhà hàng và đại lý</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/90 sm:text-lg">
            {SITE_DESCRIPTION}
          </p>

          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <Link
              href="/giai-phap"
              className="flex min-h-20 items-center gap-4 rounded-2xl border border-white/25 bg-white/10 p-4 transition-colors hover:border-accent hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span
                aria-hidden="true"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-lg font-bold text-primary-foreground"
              >
                ⌕
              </span>
              <span>
                <strong className="block text-white">Tìm giải pháp cho bạn</strong>
                <small className="mt-0.5 block text-white/80">
                  9 mô hình HoReCa, bán lẻ &amp; đại lý
                </small>
              </span>
            </Link>
            <Link
              href="/dang-ky"
              className="flex min-h-20 items-center gap-4 rounded-2xl border border-white/25 bg-white/10 p-4 transition-colors hover:border-accent hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span
                aria-hidden="true"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent text-lg font-bold text-accent-foreground"
              >
                ↗
              </span>
              <span>
                <strong className="block text-white">Đăng ký đối tác</strong>
                <small className="mt-0.5 block text-white/80">
                  Tạo tài khoản doanh nghiệp hoặc CTV
                </small>
              </span>
            </Link>
          </div>

          <form
            action="/san-pham"
            role="search"
            aria-label="Tìm nhanh sản phẩm nhập khẩu"
            className="mt-5 flex max-w-2xl gap-2 rounded-2xl bg-card p-2 text-foreground"
          >
            <label htmlFor="home-product-search" className="sr-only">
              Tìm sản phẩm theo tên hoặc thương hiệu
            </label>
            <input
              id="home-product-search"
              name="q"
              placeholder="Tìm sản phẩm, thương hiệu… (vd. nước cốt dừa, mì Ý)"
              className="min-h-11 min-w-0 flex-1 bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              className="inline-flex min-h-11 items-center rounded-xl bg-accent px-5 py-2 text-sm font-bold text-accent-foreground hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Tìm kiếm
            </button>
          </form>
        </div>
      </section>

      <section aria-label="Giá trị cốt lõi" className="mt-6">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICE_PILLARS.map((item) => (
            <li key={item.code} className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs font-bold text-primary">{item.code}</p>
              <h2 className="mt-1 text-sm font-bold text-foreground">{item.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
