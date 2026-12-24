"use client";
// Khối tương tác trên trang Giải pháp theo ngành (`/giai-phap/[segment]`):
// - Chọn các khó khăn hiện tại của cửa hàng/bếp để đánh dấu nhanh giải pháp tương ứng (giống `.sn-pains` trong mẫu HTML).
// - Thêm nhanh mã sản phẩm gợi ý vào ngăn kéo Báo giá (`f2b:add-quote` + mở `f2b:open-quote`) — 0 giá công khai (ADR-02).
import Link from "next/link";
import { useState } from "react";

export interface SolutionSuggestedProduct {
  code: string;
  slug: string;
  name: string;
  brand: string;
  pack: string;
  origin: string;
  supplier: string;
  imageUrl: string | null;
}

export function SolutionInteractivePanel({
  segment,
  segmentName,
  challenges,
  products,
}: {
  segment: string;
  segmentName: string;
  challenges: { title: string; context: string; text: string }[];
  products: SolutionSuggestedProduct[];
}) {
  const [selectedIdx, setSelectedIdx] = useState<number[]>([]);

  const togglePain = (idx: number) => {
    setSelectedIdx((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx],
    );
  };

  const handleAddToQuote = (p: SolutionSuggestedProduct) => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent("f2b:add-quote", {
        detail: {
          code: p.code,
          slug: p.slug,
          name: p.name,
          pack: p.pack,
          supplier: p.supplier,
          imageUrl: p.imageUrl,
          qty: 1,
        },
      }),
    );
    window.dispatchEvent(new CustomEvent("f2b:open-quote"));
  };

  return (
    <div className="space-y-8">
      {/* 1. Interactive Pain-Point Selector (Reference .sn-pains) */}
      {challenges.length > 0 && (
        <section
          id="van-de"
          className="rounded-[20px] border border-[#DCE4F2] bg-white p-6 shadow-sm sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0A35A6]">
                Khảo sát nhanh mô hình
              </span>
              <h2 className="v39-fd mt-1 text-xl font-extrabold text-[#0E1A33] sm:text-2xl">
                {segmentName} của anh/chị đang gặp vấn đề nào?
              </h2>
            </div>
            {selectedIdx.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIdx([])}
                className="cursor-pointer rounded-full border border-[#C7D3E8] px-3 py-1 text-xs font-bold text-[#5B6474] hover:border-[#0A35A6] hover:text-[#0A35A6]"
              >
                Bỏ chọn ({selectedIdx.length})
              </button>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            {challenges.map((c, idx) => {
              const active = selectedIdx.includes(idx);
              return (
                <button
                  key={c.title}
                  type="button"
                  aria-pressed={active}
                  onClick={() => togglePain(idx)}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-left text-xs font-bold transition sm:text-sm ${
                    active
                      ? "border-[#0A35A6] bg-[#0A35A6] text-white shadow-sm"
                      : "border-[#DCE4F2] bg-[#F8FAFD] text-[#0E1A33] hover:border-[#0A35A6] hover:bg-[#EEF3FF]"
                  }`}
                >
                  <span aria-hidden="true">{active ? "✓" : "+"}</span>
                  <span>{c.title}</span>
                </button>
              );
            })}
          </div>

          {/* Structured GEO/SEO Table */}
          <div className="mt-6 overflow-x-auto rounded-xl border border-[#E3E8F2]">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Vấn đề và giải pháp cho {segmentName}</caption>
              <thead className="bg-[#F4F6F9] text-xs font-extrabold uppercase tracking-wider text-[#4A5672]">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Vấn đề thường gặp
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Bối cảnh thực tế
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Cách FOOD2BIZ hỗ trợ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFF5]">
                {challenges.map((c, idx) => {
                  const highlighted = selectedIdx.length === 0 || selectedIdx.includes(idx);
                  return (
                    <tr
                      key={c.title}
                      className={`align-top transition ${
                        selectedIdx.includes(idx)
                          ? "bg-[#EEF3FF]/70"
                          : highlighted
                            ? "bg-white"
                            : "bg-white opacity-45"
                      }`}
                    >
                      <th scope="row" className="px-4 py-3.5 font-bold text-[#0E1A33]">
                        {c.title}
                      </th>
                      <td className="px-4 py-3.5 text-[#5B6474]">{c.context}</td>
                      <td className="px-4 py-3.5 text-[#1D2939]">{c.text}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 2. Suggested Products for this industry (0 public prices — adds to Quote Drawer!) */}
      {products.length > 0 && (
        <section
          id="san-pham-goi-y"
          className="rounded-[20px] border border-[#DCE4F2] bg-white p-6 shadow-sm sm:p-7"
        >
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#ECEFF5] pb-4">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0A35A6]">
                Danh mục tiêu biểu · 0 giá công khai
              </span>
              <h2 className="v39-fd mt-1 text-xl font-extrabold text-[#0E1A33] sm:text-2xl">
                Mã sản phẩm gợi ý cho {segmentName}
              </h2>
            </div>
            <Link href="/san-pham" className="text-sm font-bold text-[#0A35A6] hover:underline">
              Xem toàn bộ danh mục →
            </Link>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <article
                key={p.code}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#DCE4F2] bg-[#FAFBFD] transition hover:border-[#0A35A6]/40 hover:shadow-md"
              >
                <Link
                  href={`/san-pham/${p.slug}`}
                  prefetch={false}
                  className="grid aspect-[4/3] place-items-center bg-white p-4"
                >
                  {p.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      loading="lazy"
                      className="h-36 w-36 object-contain"
                    />
                  ) : (
                    <span className="v39-fd text-lg font-extrabold text-[#0A35A6]">{p.brand}</span>
                  )}
                </Link>

                <div className="flex flex-1 flex-col p-4">
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#B8892F]">
                    {p.brand} · {p.origin}
                  </span>
                  <h3 className="v39-fd mt-1 line-clamp-2 text-[15px] font-bold leading-snug text-[#0E1A33]">
                    <Link
                      href={`/san-pham/${p.slug}`}
                      prefetch={false}
                      className="hover:text-[#0A35A6]"
                    >
                      {p.name}
                    </Link>
                  </h3>
                  <p className="mt-1 text-xs text-[#5B6474]">Quy cách: {p.pack}</p>

                  <div className="mt-auto flex items-center gap-2 pt-4">
                    <button
                      type="button"
                      onClick={() => handleAddToQuote(p)}
                      className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center rounded-full bg-[#0A35A6] px-3 text-xs font-bold text-white transition hover:bg-[#082B8A]"
                    >
                      + Thêm báo giá
                    </button>
                    <Link
                      href={`/san-pham/${p.slug}`}
                      prefetch={false}
                      className="inline-flex h-9 items-center justify-center rounded-full border border-[#C7D3E8] bg-white px-3 text-xs font-bold text-[#0E1A33] transition hover:border-[#0A35A6]"
                    >
                      Chi tiết
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 3. Consultation & Registration CTA (no public dashboard dock) */}
      <section className="flex flex-wrap items-center justify-between gap-5 rounded-[20px] bg-gradient-to-r from-[#0A1F4D] via-[#0B2A6B] to-[#0A35A6] p-6 text-white sm:p-8">
        <div className="max-w-xl">
          <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#F7A800]">
            Đồng hành cùng {segmentName}
          </span>
          <h2 className="v39-fd mt-1.5 text-xl font-extrabold sm:text-2xl">
            Nhận danh mục &amp; báo giá riêng cho mô hình của anh/chị
          </h2>
          <p className="mt-1.5 text-sm text-[#C9D6F2]">
            Gửi yêu cầu báo giá trực tiếp không cần hợp đồng, hoặc đăng ký tài khoản doanh nghiệp để
            được duyệt chính sách riêng.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") {
                window.dispatchEvent(new CustomEvent("f2b:open-quote"));
              }
            }}
            className="v39-sheen inline-flex h-11 cursor-pointer items-center rounded-full bg-[#F7A800] px-6 text-sm font-extrabold text-[#0E1A33] transition hover:bg-[#FFB61F]"
          >
            Mở danh sách báo giá →
          </button>
          <Link
            href={`/dang-ky?loai=${encodeURIComponent(segment)}`}
            className="inline-flex h-11 items-center rounded-full border border-white/70 bg-white/10 px-6 text-sm font-bold text-white transition hover:bg-white hover:text-[#0E1A33]"
          >
            Đăng ký đối tác
          </Link>
        </div>
      </section>
    </div>
  );
}
