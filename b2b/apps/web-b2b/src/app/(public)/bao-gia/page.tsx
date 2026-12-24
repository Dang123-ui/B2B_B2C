import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { V39_FALLBACK_DEALS } from "@/features/landing/landing-schema";
import { QuoteRequestStudio, type QuoteCatalogItem } from "@/features/quote/QuoteRequestStudio";
import { queryPublicProducts } from "@/lib/data";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbLd } from "@/lib/seo/structured-data";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Yêu cầu báo giá riêng",
  description: `Lập danh sách sản phẩm và gửi yêu cầu báo giá riêng cho cửa hàng, nhà hàng, khách sạn, đại lý trên ${SITE_NAME}.`,
  path: "/bao-gia",
});

export default async function QuotePage() {
  const productsRes = await queryPublicProducts({ limit: 40, offset: 0 }).catch(() => ({
    items: [],
    total: 0,
  }));

  const catalog: QuoteCatalogItem[] =
    productsRes.items.length > 0
      ? productsRes.items.map((p) => ({
          code: p.code,
          slug: p.slug,
          name: p.name,
          brand: p.brand,
          pack: p.pack_size || "Quy cách chuẩn B2B",
          origin: p.origin || "Nhập khẩu",
          imageUrl: p.image ?? null,
        }))
      : V39_FALLBACK_DEALS.map((d) => ({
          code: d.code,
          slug: d.slug,
          name: d.name,
          brand: d.brand,
          pack: d.pack,
          origin: d.origin,
          imageUrl: d.imageUrl ?? null,
        }));

  return (
    <div className="v39-full-bleed min-h-screen bg-[#F4F6F9] pt-[72px]">
      <JsonLd data={breadcrumbLd([{ name: "Yêu cầu báo giá", path: "/bao-gia" }])} />

      {/* Reference .phead navy banner from bao-gia.html */}
      <section className="bg-gradient-to-br from-[#0A1F4D] via-[#0B2A6B] to-[#0A35A6] pb-16 pt-8 text-white">
        <div className="v17-wrap">
          <nav aria-label="Breadcrumb" className="text-xs font-medium text-[#9FB3DD]">
            <Link href="/" className="hover:text-white hover:underline">
              Trang chủ
            </Link>
            <span className="mx-2 opacity-60">›</span>
            <span className="text-white">Yêu cầu báo giá</span>
          </nav>

          <div className="mt-4 max-w-3xl">
            <span className="inline-block rounded-full bg-[#F7A800]/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#F7A800]">
              Báo giá B2B · Không công bố giá công khai
            </span>
            <h1 className="v39-fd mt-2.5 text-[clamp(28px,3.4vw,42px)] font-extrabold leading-tight tracking-[-0.025em] text-white">
              Yêu cầu báo giá riêng
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#C9D6F2] sm:text-[15px]">
              Báo giá ghi đúng tên cửa hàng, gửi riêng theo từng mô hình để đảm bảo chính sách ổn
              định cho đối tác. Cách nhanh nhất: chọn sản phẩm và gửi <strong>mã yêu cầu</strong>{" "}
              qua Zalo Đồng Thắng (0353 325 353).
            </p>
          </div>
        </div>
      </section>

      <section className="v17-wrap -mt-8 pb-16">
        <QuoteRequestStudio catalog={catalog} />
      </section>
    </div>
  );
}
