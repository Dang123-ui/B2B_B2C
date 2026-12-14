import type {
  ArticleSummary,
  Category,
  Ecatalogue,
  ProductSummary,
  RecipeSummary,
} from "@fudii/api-client";
import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import { ProductGrid } from "@/features/catalog/ProductCard";

/**
 * Phục dựng cụm `dl20` theo chính sách không giá công khai (ADR-02 / Q2 chờ Owner chốt tiêu đề cuối):
 * không hiển thị giá, không giảm giá, không giỏ hàng; ảnh dưới fold dùng `prioritizeFirst={0}`.
 */
export function FeaturedProductsView({ items }: { items: ProductSummary[] }) {
  return (
    <section className="mt-12" aria-labelledby="san-pham-tieu-bieu">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-primary">
            Danh mục nhập khẩu chọn lọc
          </p>
          <h2 id="san-pham-tieu-bieu" className="mt-1 text-2xl font-bold text-foreground">
            Sản phẩm nhập khẩu tiêu biểu
          </h2>
        </div>
        <Link
          href="/san-pham"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline"
        >
          Xem toàn bộ sản phẩm →
        </Link>
      </div>
      <div className="mt-5">
        <ProductGrid
          items={items}
          prioritizeFirst={0}
          emptyTitle="Đang cập nhật sản phẩm tiêu biểu"
          emptyDescription="Bạn có thể tra cứu trực tiếp toàn bộ danh mục sản phẩm hiện có."
          resetHref="/san-pham"
        />
      </div>
    </section>
  );
}

/** Phục dựng dải thương hiệu `br20` từ dữ liệu thật `GET /catalog/brands`. */
export function BrandStripView({ brands }: { brands: { name: string; product_count: number }[] }) {
  if (!brands.length) return null;
  return (
    <section className="mt-12" aria-labelledby="thuong-hieu-nhap-khau">
      <p className="text-xs font-bold uppercase tracking-[.14em] text-primary">
        Đối tác thương hiệu
      </p>
      <h2 id="thuong-hieu-nhap-khau" className="mt-1 text-2xl font-bold text-foreground">
        Thương hiệu phân phối chính ngạch
      </h2>
      <ul className="mt-4 flex flex-wrap gap-2.5">
        {brands.slice(0, 20).map((b) => (
          <li key={b.name}>
            <Link
              href={`/san-pham?brand=${encodeURIComponent(b.name)}`}
              prefetch={false}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground hover:border-primary hover:text-primary"
            >
              <span>{b.name}</span>
              <span className="text-xs font-normal text-muted-foreground">({b.product_count})</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Phục dựng lưới 13 ngành hàng `cat13` từ dữ liệu thật `GET /catalog/categories`. */
export function CategoryGridView({ categories }: { categories: Category[] }) {
  return (
    <section className="mt-12" aria-labelledby="danh-muc-nganh-hang">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-primary">
            13 ngành hàng chủ lực
          </p>
          <h2 id="danh-muc-nganh-hang" className="mt-1 text-2xl font-bold text-foreground">
            Danh mục sản phẩm
          </h2>
        </div>
        <Link
          href="/danh-muc"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline"
        >
          Xem theo nhóm ngành →
        </Link>
      </div>
      {categories.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="Chưa có danh mục hiển thị"
            description="Danh mục sản phẩm đang được đồng bộ từ hệ thống."
          />
        </div>
      ) : (
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/danh-muc/${c.slug}`}
                prefetch={false}
                className="flex h-full flex-col rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary"
              >
                <span className="font-semibold text-foreground">{c.name}</span>
                {c.group_name && (
                  <span className="mt-1 text-xs text-muted-foreground">{c.group_name}</span>
                )}
                <span className="mt-auto pt-2 text-xs font-semibold text-primary">
                  {c.product_count} sản phẩm →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Phục dựng 4 eCatalogue `e19` theo kênh bán — 0 copy giỏ hàng/checkout. */
export function EcatalogueShowcaseView({ ecatalogues }: { ecatalogues: Ecatalogue[] }) {
  if (!ecatalogues.length) return null;
  return (
    <section className="mt-12" aria-labelledby="ecatalogue-kenh-ban">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-primary">
            Bộ sưu tập theo kênh bán
          </p>
          <h2 id="ecatalogue-kenh-ban" className="mt-1 text-2xl font-bold text-foreground">
            eCatalogue chọn sẵn cho từng loại điểm bán
          </h2>
        </div>
        <Link
          href="/ecatalogue"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline"
        >
          Xem tất cả eCatalogue →
        </Link>
      </div>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ecatalogues.map((e) => (
          <li
            key={e.slug}
            className="flex flex-col rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary"
          >
            <p className="text-xs font-semibold text-primary">{e.segment_label ?? "eCatalogue"}</p>
            <h3 className="mt-1 text-base font-bold text-foreground">
              <Link href={`/ecatalogue/${e.slug}`} className="hover:underline">
                {e.name}
              </Link>
            </h3>
            {e.tagline && <p className="mt-2 text-sm text-muted-foreground">{e.tagline}</p>}
            <Link
              href={`/ecatalogue/${e.slug}`}
              className="mt-auto inline-flex min-h-11 items-center pt-3 text-sm font-bold text-primary hover:underline"
            >
              Xem danh mục sản phẩm →
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Phục dựng cụm công thức & góc ẩm thực `kn20` từ dữ liệu thật. */
export function KnowledgeHighlightView({
  recipes,
  articles,
}: {
  recipes: RecipeSummary[];
  articles: ArticleSummary[];
}) {
  return (
    <section className="mt-12 grid gap-6 md:grid-cols-2" aria-label="Công thức và kiến thức F&B">
      <div className="rounded-2xl border border-border bg-card p-6">
        <p className="text-xs font-bold uppercase tracking-[.14em] text-primary">
          Định lượng &amp; tính giá vốn
        </p>
        <h2 className="mt-1 text-xl font-bold text-foreground">Công thức chuẩn định lượng</h2>
        {recipes.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Đang cập nhật công thức.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {recipes.slice(0, 6).map((r) => (
              <li key={r.slug} className="py-2.5">
                <Link
                  href={`/cong-thuc/${r.slug}`}
                  className="font-semibold text-foreground hover:text-primary hover:underline"
                >
                  {r.title}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {[r.dish_type, `${r.servings} suất`, r.time_minutes && `${r.time_minutes} phút`]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/cong-thuc"
          className="mt-4 inline-flex min-h-11 items-center text-sm font-bold text-primary hover:underline"
        >
          Tất cả công thức →
        </Link>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6">
        <p className="text-xs font-bold uppercase tracking-[.14em] text-primary">
          Vận hành bếp &amp; cửa hàng
        </p>
        <h2 className="mt-1 text-xl font-bold text-foreground">Góc ẩm thực &amp; vận hành</h2>
        {articles.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Đang cập nhật bài viết.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {articles.slice(0, 6).map((a) => (
              <li key={a.slug} className="py-2.5">
                <Link
                  href={`/goc-am-thuc/${a.slug}`}
                  className="font-semibold text-foreground hover:text-primary hover:underline"
                >
                  {a.title}
                </Link>
                {a.summary && (
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{a.summary}</p>
                )}
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/goc-am-thuc"
          className="mt-4 inline-flex min-h-11 items-center text-sm font-bold text-primary hover:underline"
        >
          Tất cả bài viết →
        </Link>
      </div>
    </section>
  );
}

/** Phục dựng cụm CTA đối tác & tư vấn (không hứa hoa hồng/chiết khấu chưa duyệt). */
export function PartnerCalloutView() {
  return (
    <section
      className="mt-12 rounded-2xl border border-border bg-secondary p-6 sm:p-8"
      aria-labelledby="hop-tac-doi-tac"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[.14em] text-primary">
            Đồng hành cùng doanh nghiệp F&amp;B
          </p>
          <h2 id="hop-tac-doi-tac" className="mt-1 text-2xl font-bold text-foreground">
            Cần tư vấn danh mục cho cửa hàng, nhà hàng hoặc hệ thống đại lý?
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Đăng ký tài khoản đối tác hoặc liên hệ trực tiếp đội ngũ đơn vị phân phối để nhận danh
            mục phù hợp theo mô hình kinh doanh.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/dang-ky"
            className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-navy"
          >
            Đăng ký tài khoản đối tác
          </Link>
          <Link
            href="/lien-he"
            className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground hover:border-primary"
          >
            Xem thông tin liên hệ
          </Link>
        </div>
      </div>
    </section>
  );
}

const FAQ_ITEMS = [
  {
    q: "Vì sao trang sản phẩm không hiển thị giá công khai?",
    a: "Hệ thống chuyên cung cấp thông tin quy cách, xuất xứ, hạn dùng và giải pháp vận hành B2B; chính sách cung ứng được trao đổi trực tiếp với đơn vị phân phối theo mô hình và nhu cầu thực tế của từng doanh nghiệp.",
  },
  {
    q: "Tôi đặt mua sản phẩm nhập khẩu bằng cách nào?",
    a: "Trên mỗi trang chi tiết sản phẩm có liên kết tới website bán hàng chính thức của đơn vị phân phối (khi có sẵn) hoặc trang Liên hệ để kết nối trực tiếp với phụ trách khu vực.",
  },
  {
    q: "Công cụ tính giá vốn (Food Cost / Drink Cost) lấy giá từ đâu?",
    a: "Công cụ tính hoàn toàn dựa trên đơn giá nhập nguyên liệu do chính bạn tự nhập vào, kết hợp định lượng chuẩn của công thức để ước tính chi phí mỗi suất và giá bán gợi ý.",
  },
];

/** Phục dựng cụm FAQ `f19` bằng `<details>` chuẩn A11y (chưa gắn JSON-LD FAQPage tới khi Owner duyệt nội dung FAQ). */
export function FaqSectionView() {
  return (
    <section className="mt-12" aria-labelledby="cau-hoi-thuong-gap">
      <p className="text-xs font-bold uppercase tracking-[.14em] text-primary">Hỗ trợ nhanh</p>
      <h2 id="cau-hoi-thuong-gap" className="mt-1 text-2xl font-bold text-foreground">
        Câu hỏi thường gặp
      </h2>
      <div className="mt-4 space-y-3">
        {FAQ_ITEMS.map((item) => (
          <details
            key={item.q}
            className="group rounded-xl border border-border bg-card px-5 py-3 open:border-primary"
          >
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-semibold text-foreground [&::-webkit-details-marker]:hidden">
              <span>{item.q}</span>
              <span
                aria-hidden="true"
                className="shrink-0 text-primary transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="pb-2 pt-1 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
