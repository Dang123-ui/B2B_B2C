"use client";
// 5 Renderer độc lập đồng bộ theo Persona chuẩn FOOD2BIZ v17 (`pp20s`, `c19`, `m19`, `b19`, `for16`):
// - Có thể đặt theo bất kỳ thứ tự nào qua CMS Section Registry nhờ PersonaContext.
// - Dữ liệu sản phẩm ở `m19` tham chiếu ID / category slug tới API thật (0 giá công khai / 0 giỏ hàng).
// - Persona công khai chỉ phục vụ cá nhân hóa nội dung đọc, tuyệt đối không cấp quyền dashboard.
import type { ProductSummary } from "@fudii/api-client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type {
  B19BlockSchema,
  C19BlockSchema,
  For16BlockSchema,
  M19BlockSchema,
  Pp20sBlockSchema,
} from "./landing-schema";
import { usePersona } from "./PersonaContext";
import type { z } from "zod";

type Pp20sContent = z.infer<typeof Pp20sBlockSchema>["content"];
type C19Content = z.infer<typeof C19BlockSchema>["content"];
type M19Content = z.infer<typeof M19BlockSchema>["content"];
type B19Content = z.infer<typeof B19BlockSchema>["content"];
type For16Content = z.infer<typeof For16BlockSchema>["content"];

/** 3. `pp20s` — Chọn mô hình kinh doanh (Accordion 5 thẻ ảnh co giãn theo hover) */
export function Pp20sSection({ content }: { content: Pp20sContent }) {
  const { personas, selectedCode, setSelectedCode } = usePersona();

  const displayedPersonas = useMemo(() => {
    if (content.personaCodes.length === 0) return personas;
    const byCode = new Map(personas.map((p) => [p.code, p]));
    const picked = content.personaCodes
      .map((code) => byCode.get(code))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    return picked.length > 0 ? picked : personas;
  }, [content.personaCodes, personas]);

  return (
    <section
      id="ban-la-ai"
      data-cms-section="pp20s"
      aria-labelledby="pp20-heading"
      className="bg-white pb-8 pt-14"
    >
      <div className="v17-wrap">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <h2
            id="pp20-heading"
            className="text-[clamp(28px,3.4vw,44px)] font-extrabold leading-[1.08] tracking-tight text-[#0B1B33]"
          >
            {content.titlePrefix}{" "}
            <em className="not-italic text-[#0A35A6]">{content.titleAccent}</em>
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-[#5E6B85]">{content.subtitle}</p>
        </div>

        <ul className="v17-pp20-list">
          {displayedPersonas.map((p, idx) => {
            const isSelected = selectedCode === p.code;
            return (
              <li
                key={p.code}
                style={{ animationDelay: `${idx * 85}ms` }}
                className="v17-pp20-item"
              >
                <div
                  className={`v17-pp20-card group relative block h-full overflow-hidden rounded-[24px] bg-[#0B2545] text-white ${
                    isSelected ? "is-selected ring-2 ring-[#0A35A6] ring-offset-2" : ""
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.imageUrl}
                    alt={p.imageAlt}
                    loading={idx < 3 ? "eager" : "lazy"}
                    className="v17-pp20-img absolute inset-0 h-full w-full object-cover"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#040C1C]/0 via-[#040C1C]/20 to-[#040C1C]/85"
                  />
                  <div className="relative z-10 flex h-full flex-col justify-end p-5">
                    <span className="font-mono text-xs font-bold tracking-[0.14em] text-white/75">
                      {p.number}
                    </span>
                    <span className="mt-1 text-[clamp(19px,1.8vw,28px)] font-extrabold leading-tight drop-shadow">
                      {p.label}
                    </span>
                    <div className="v17-pp20-go mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCode(p.code);
                          const el = document.getElementById("cam-ket-mo-hinh");
                          el?.scrollIntoView({ behavior: "smooth", block: "start" });
                        }}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-white px-4 text-xs font-bold text-[#0B2545] shadow transition hover:bg-[#F7A800]"
                      >
                        {content.ctaLabel} →
                      </button>
                      <Link
                        href={p.href}
                        className="inline-flex min-h-[38px] items-center rounded-full border border-white/40 bg-white/15 px-3.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/25"
                      >
                        Trang giải pháp
                      </Link>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** 6. `c19` — Cam kết theo mô hình đang chọn */
export function C19Section({ content }: { content: C19Content }) {
  const { personas, activePersona, setSelectedCode } = usePersona();

  return (
    <section
      id="cam-ket-mo-hinh"
      data-cms-section="c19"
      aria-label="Cam kết theo mô hình"
      className="bg-white py-12"
    >
      <div className="v17-wrap">
        <div
          role="tablist"
          aria-label="Xem cam kết theo mô hình kinh doanh"
          className="mb-6 flex flex-wrap items-center gap-2"
        >
          <span className="mr-1 text-xs font-bold uppercase tracking-wider text-[#5E6B85]">
            {content.tabPrefix}
          </span>
          {personas.map((p) => {
            const selected = p.code === activePersona.code;
            return (
              <button
                key={p.code}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setSelectedCode(p.code)}
                className={`min-h-[42px] rounded-full border px-4 text-sm font-bold transition ${
                  selected
                    ? "border-[#0B2545] bg-[#0B2545] text-white shadow-sm"
                    : "border-[#DCE4F2] bg-white text-[#2E3A55] hover:border-[#0A35A6] hover:text-[#0A35A6]"
                }`}
              >
                {p.shortLabel}
              </button>
            );
          })}
        </div>

        <div
          key={activePersona.code}
          className="grid items-center gap-8 lg:grid-cols-[5fr_7fr] lg:gap-12"
        >
          <figure className="relative aspect-[4/4] max-h-[520px] w-full overflow-hidden rounded-[24px] bg-[#E9E4D8] lg:aspect-[4/5]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activePersona.commitmentImageUrl ?? activePersona.imageUrl}
              alt={activePersona.imageAlt}
              loading="lazy"
              className="v17-c19-photo h-full w-full object-cover"
            />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#070F23]/90 via-[#070F23]/35 to-transparent px-6 pb-6 pt-16 text-white">
              <span className="block text-xs font-extrabold uppercase tracking-[0.12em] text-[#9DBBFF]">
                Dành cho
              </span>
              <b className="mt-1 block text-3xl font-extrabold leading-tight">
                {activePersona.label}
              </b>
            </figcaption>
          </figure>

          <div>
            <span className="v17-eyebrow">{activePersona.commitmentEyebrow}</span>
            <h2 className="mt-2 text-[clamp(24px,2.5vw,34px)] font-extrabold leading-tight tracking-tight text-[#0B1B33]">
              {activePersona.commitmentHeadline}
            </h2>

            <ol className="mt-5 divide-y divide-[#DCE4F2] border-y border-[#DCE4F2]">
              {activePersona.commitments.map((c, idx) => (
                <li
                  key={c.number}
                  style={{ animationDelay: `${0.08 + idx * 0.08}s` }}
                  className="v17-c19-item grid grid-cols-[48px_minmax(0,1fr)] gap-3 py-4"
                >
                  <span className="font-mono text-2xl font-extrabold leading-none text-[#0A4BD6] tabular-nums">
                    {c.number}
                  </span>
                  <div>
                    <b className="block text-base font-extrabold text-[#0B1B33]">{c.title}</b>
                    <p className="mt-1 text-sm leading-relaxed text-[#2E3A55]">{c.description}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          c.statusTone === "active"
                            ? "bg-[#DCFCE7] text-[#166534]"
                            : "bg-[#FEF3C7] text-[#92400E]"
                        }`}
                      >
                        {c.statusLabel}
                      </span>
                      {c.actionLabel && c.actionHref && (
                        <Link
                          href={c.actionHref}
                          className="text-xs font-bold text-[#0A4BD6] hover:underline"
                        >
                          {c.actionLabel} →
                        </Link>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ol>

            <p className="mt-4 text-sm text-[#5E6B85]">{activePersona.proofNote}</p>

            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Link
                href={content.primaryCtaHref}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0A35A6] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#062A85]"
              >
                {content.primaryCtaLabel} →
              </Link>
              <Link
                href={activePersona.href}
                className="text-sm font-bold text-[#0A4BD6] hover:underline"
              >
                Xem giải pháp chi tiết cho {activePersona.shortLabel} →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** 7. `m19` — Danh sách sản phẩm chủ lực theo persona (tham chiếu ID/category từ API thật, 0 giá công khai) */
export function M19Section({
  content,
  products,
}: {
  content: M19Content;
  products: ProductSummary[];
}) {
  const { activePersona } = usePersona();

  const matchedProducts = useMemo(() => {
    const byId = new Map<string, ProductSummary>();
    for (const p of products) {
      byId.set(p.code, p);
      byId.set(p.slug, p);
    }

    const explicit = activePersona.featuredProductIds
      .map((ref) => byId.get(ref))
      .filter((p): p is ProductSummary => Boolean(p));

    if (explicit.length > 0) {
      return explicit.slice(0, content.maxItemsPerPersona);
    }

    const preferred = new Set(activePersona.preferredCategories);
    const primary = products.filter((p) => p.category_slug && preferred.has(p.category_slug));
    const fallback = products.filter((p) => !primary.includes(p));
    return [...primary, ...fallback].slice(0, content.maxItemsPerPersona);
  }, [
    activePersona.featuredProductIds,
    activePersona.preferredCategories,
    content.maxItemsPerPersona,
    products,
  ]);

  return (
    <section
      id="ma-chu-luc"
      data-cms-section="m19"
      aria-label="Mã chủ lực theo mô hình"
      className="bg-[#FAF8F5] py-12"
    >
      <div className="v17-wrap">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="v17-eyebrow">{activePersona.skuEyebrow}</span>
            <h2 className="mt-1.5 text-[clamp(24px,2.8vw,36px)] font-extrabold leading-tight tracking-tight text-[#0B1B33]">
              {activePersona.skuHeadlinePrefix}{" "}
              <em className="v17-serif-em text-[#0A4BD6]">{activePersona.skuHeadlineAccent}</em>
            </h2>
          </div>
          <Link
            href={content.viewAllHref}
            className="text-sm font-bold text-[#0A4BD6] hover:underline"
          >
            {content.viewAllLabel} →
          </Link>
        </div>
        <p className="mt-2 text-sm text-[#5E6B85]">{activePersona.skuNote}</p>

        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
          {matchedProducts.map((p) => (
            <article key={p.code} className="v17-sku-card flex flex-col">
              <Link
                href={`/san-pham/${p.slug}`}
                prefetch={false}
                className="relative block aspect-square overflow-hidden rounded-2xl bg-gradient-to-b from-[#F7F8FA] to-[#EFF2F6]"
              >
                {p.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.image}
                    alt={p.name}
                    loading="lazy"
                    className="v17-sku-img h-full w-full object-contain p-5 mix-blend-multiply"
                  />
                ) : (
                  <span className="grid h-full w-full place-items-center text-xs text-[#5E6B85]">
                    Chưa có ảnh
                  </span>
                )}
                <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-[#0B1B33] shadow-sm">
                  {p.brand}
                </span>
              </Link>
              <div className="flex flex-1 flex-col gap-1 px-2 pt-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5E6B85]">
                  {[p.brand, p.origin].filter(Boolean).join(" · ")}
                </span>
                <h3 className="line-clamp-2 text-sm font-bold leading-snug text-[#0B1B33]">
                  <Link
                    href={`/san-pham/${p.slug}`}
                    prefetch={false}
                    className="hover:text-[#0A4BD6] hover:underline"
                  >
                    {p.name}
                  </Link>
                </h3>
                {p.pack_size && (
                  <span className="text-xs text-[#5E6B85]">
                    Quy cách: {p.pack_size}
                    {p.unit ? ` (${p.unit})` : ""}
                  </span>
                )}
                <div className="mt-auto flex items-center justify-between border-t border-[#ECE7DE] pt-3">
                  <Link
                    href={`/san-pham/${p.slug}`}
                    prefetch={false}
                    className="inline-flex min-h-[36px] items-center rounded-full bg-[#0B1B33] px-3.5 text-xs font-bold text-white transition hover:bg-[#0A4BD6]"
                  >
                    Xem quy cách
                  </Link>
                  <Link
                    href="/#dat-hang"
                    className="text-xs font-bold text-[#0A4BD6] hover:underline"
                  >
                    Liên hệ
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/** 8. `b19` — Trợ lý Bizzy hỏi nhanh một chạm theo persona */
export function B19Section({ content }: { content: B19Content }) {
  const { activePersona } = usePersona();
  const [bizzyQuery, setBizzyQuery] = useState("");
  const [activePrompt, setActivePrompt] = useState<string | null>(null);

  return (
    <section
      id="bizzy-nhanh"
      data-cms-section="b19"
      aria-labelledby="b19-heading"
      className="bg-[#0B1630] py-12 text-white"
    >
      <div className="v17-wrap grid items-center gap-8 lg:grid-cols-[5fr_7fr] lg:gap-12">
        <div>
          <span className="inline-block text-xs font-extrabold uppercase tracking-[0.12em] text-[#9DBBFF]">
            {content.eyebrow}
          </span>
          <h2
            id="b19-heading"
            className="mt-2 text-[clamp(28px,3vw,40px)] font-extrabold leading-tight tracking-tight text-white"
          >
            {content.titlePrefix}{" "}
            <em className="v17-serif-em text-[#9DBBFF]">{content.titleAccent}</em>.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/80">{content.subtitle}</p>
          <Link
            href={content.moreLinkHref}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#FFC43D] hover:underline"
          >
            {content.moreLinkLabel} →
          </Link>
        </div>

        <div className="min-w-0">
          <div className="flex flex-col gap-2.5">
            {activePersona.quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  setActivePrompt(prompt);
                  setBizzyQuery(prompt);
                }}
                className="flex min-h-[52px] items-center justify-between gap-3 rounded-2xl border border-white/20 bg-white/[0.07] px-5 text-left text-sm font-semibold text-white transition hover:translate-x-1 hover:bg-white/[0.15]"
              >
                <span>{prompt}</span>
                <span aria-hidden="true" className="text-[#9DBBFF]">
                  →
                </span>
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (bizzyQuery.trim()) setActivePrompt(bizzyQuery.trim());
            }}
            className="mt-4 flex gap-2 rounded-full bg-white p-1.5 shadow-lg"
          >
            <input
              type="text"
              value={bizzyQuery}
              onChange={(e) => setBizzyQuery(e.target.value)}
              placeholder={`Hỏi nhanh về nguồn hàng cho ${activePersona.shortLabel}...`}
              aria-label="Nhập câu hỏi nhanh cho Bizzy"
              className="min-w-0 flex-1 rounded-full bg-transparent px-4 text-sm text-[#0B1B33] placeholder:text-[#5E6B85] focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[42px] shrink-0 rounded-full bg-[#0A35A6] px-5 text-sm font-bold text-white transition hover:bg-[#062A85]"
            >
              Gợi ý
            </button>
          </form>

          {activePrompt && (
            <div
              role="status"
              className="v17-cta12-ok mt-4 rounded-2xl border border-white/15 bg-white p-4 text-[#0B1B33] shadow-xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block rounded-full bg-[#EAF0FD] px-2.5 py-0.5 text-[11px] font-bold text-[#0A35A6]">
                    Gợi ý nhanh · Mô hình {activePersona.shortLabel}
                  </span>
                  <p className="mt-1.5 text-sm font-bold text-[#0B1B33]">“{activePrompt}”</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#5E6B85]">
                    Tính năng AI Workspace đa phiên trực tiếp thuộc lộ trình W3. Hiện bạn có thể tra
                    cứu ngay danh mục phù hợp hoặc trao đổi trực tiếp với chuyên viên khu vực:
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePrompt(null)}
                  aria-label="Đóng khung gợi ý"
                  className="rounded-lg px-2 py-1 text-xs font-bold text-[#5E6B85] hover:bg-[#F4F6F9]"
                >
                  ✕
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href={`/san-pham?q=${encodeURIComponent(activePersona.shortLabel)}`}
                  className="inline-flex min-h-[36px] items-center rounded-full bg-[#0A35A6] px-4 text-xs font-bold text-white hover:bg-[#062A85]"
                >
                  Tìm trong danh mục →
                </Link>
                <Link
                  href={activePersona.href}
                  className="inline-flex min-h-[36px] items-center rounded-full border border-[#DCE4F2] px-4 text-xs font-bold text-[#0B1B33] hover:bg-[#F4F6F9]"
                >
                  Giải pháp {activePersona.shortLabel}
                </Link>
                <Link
                  href="/#dat-hang"
                  className="inline-flex min-h-[36px] items-center rounded-full border border-[#0A35A6]/30 bg-[#EAF0FD] px-4 text-xs font-bold text-[#0A35A6]"
                >
                  Chuyển chuyên viên hỗ trợ
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** 9. `for16` — Khối đề xuất cá nhân hóa theo mô hình đang chọn (chuẩn .for16-in từ v17) */
export function For16Section({ content }: { content: For16Content }) {
  const { activePersona } = usePersona();
  const offer = activePersona.for16;

  return (
    <section
      data-cms-section="for16"
      aria-live="polite"
      aria-label={`Đề xuất riêng cho ${activePersona.label}`}
      className="bg-[#FAF8F5] py-8"
    >
      <div className="v17-wrap">
        <div
          key={activePersona.code}
          className="v17-c19-item grid overflow-hidden rounded-[24px] bg-[#0A1F4D] text-white shadow-xl lg:grid-cols-[0.9fr_1.1fr]"
        >
          <div className="relative min-h-[200px] lg:min-h-[260px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activePersona.imageUrl}
              alt={activePersona.imageAlt}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center p-7 sm:p-9">
            <span className="inline-block text-xs font-extrabold uppercase tracking-[0.12em] text-[#9DBBFF]">
              {content.eyebrowPrefix} {activePersona.label}
            </span>
            <h2 className="mt-2 text-[clamp(22px,2.5vw,32px)] font-extrabold leading-tight tracking-tight text-white">
              {offer.headline}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80">{offer.description}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href={offer.primaryCtaHref}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0A4BD6] px-5 text-sm font-bold text-white transition hover:bg-[#0839A8]"
              >
                {offer.primaryCtaLabel} →
              </Link>
              <Link
                href={offer.secondaryCtaHref}
                className="inline-flex min-h-[44px] items-center rounded-full border border-white/30 bg-white/10 px-5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                {offer.secondaryCtaLabel}
              </Link>
            </div>
            <p className="mt-4 text-[11.5px] text-white/60">{content.publicScopeNote}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
