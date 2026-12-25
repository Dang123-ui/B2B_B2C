// Renderer structured CMS cho trang Giải pháp theo ngành khi Admin đã xuất bản các section động từ Backend.
// - Bảo toàn nhận diện thương hiệu FOOD2BIZ v39 (navy #0A1F4D, blue #1452F0, gold #F7A800).
// - An toàn tuyệt đối: không render raw HTML; kiểm tra scheme URL; tái sử dụng ProductCard chuẩn.
import type { ProductSummary } from "@fudii/api-client";
import Link from "next/link";
import { ProductGrid } from "@/features/catalog/ProductCard";
import type { SolutionCmsPayload, SolutionSection } from "./solution-cms";

function safeHref(href?: string | null): string {
  if (!href) return "/bao-gia";
  const t = href.trim();
  if (/^(javascript|data|vbscript):/i.test(t)) return "/bao-gia";
  return t.startsWith("/") || t.startsWith("https://") || t.startsWith("http://") ? t : "/bao-gia";
}

function renderRichParagraphs(text: string) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, i) =>
      line.startsWith("## ") ? (
        <h3 key={i} className="v39-fd mt-5 text-xl font-bold text-[#0E1A33]">
          {line.slice(3)}
        </h3>
      ) : (
        <p key={i} className="mt-2.5 leading-relaxed text-[#374151]">
          {line}
        </p>
      ),
    );
}

function SolutionBlock({
  section,
  productsBySlug,
}: {
  section: SolutionSection;
  productsBySlug: Map<string, ProductSummary>;
}) {
  if (!section.enabled) return null;

  switch (section.type) {
    case "hero":
      return (
        <section className="relative overflow-hidden bg-[#0A1F4D] py-16 text-white">
          <div className="v17-wrap grid items-center gap-8 lg:grid-cols-2">
            <div>
              <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#F7A800]">
                Giải pháp theo ngành · FOOD2BIZ
              </span>
              <h1 className="v39-fd mt-3 text-[clamp(30px,4vw,48px)] font-extrabold leading-[1.1]">
                {section.heading}
              </h1>
              {section.description && (
                <p className="mt-4 text-base leading-relaxed text-[#E3E9F7]">
                  {section.description}
                </p>
              )}
              {section.ctaLabel && (
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href={safeHref(section.ctaHref)}
                    className="inline-flex min-h-11 items-center rounded-lg bg-[#F7A800] px-6 text-sm font-extrabold text-[#0E1A33] hover:bg-[#FFB61F]"
                  >
                    {section.ctaLabel} →
                  </Link>
                </div>
              )}
            </div>
            {section.imageUrl && (
              <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/5 shadow-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={section.imageUrl}
                  alt={section.heading}
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            )}
          </div>
        </section>
      );

    case "challenges": {
      const items = section.richText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .map((line) => {
          const [title, context, solution] = line.split("|").map((p) => p.trim());
          return { title: title ?? line, context: context ?? "", solution: solution ?? "" };
        });
      return (
        <section className="v17-wrap py-12">
          {section.heading && (
            <h2 className="v39-fd text-2xl font-extrabold text-[#0E1A33] sm:text-3xl">
              {section.heading}
            </h2>
          )}
          {section.description && <p className="mt-2 text-[#4A5568]">{section.description}</p>}
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {items.map((item, i) => (
              <article
                key={i}
                className="rounded-2xl border border-[#DCE4F2] bg-white p-5 shadow-xs"
              >
                <h3 className="text-base font-bold text-[#0E1A33]">{item.title}</h3>
                {item.context && <p className="mt-1 text-xs text-[#5B6474]">{item.context}</p>}
                {item.solution && (
                  <p className="mt-3 text-sm leading-relaxed text-[#1F2937]">{item.solution}</p>
                )}
              </article>
            ))}
          </div>
        </section>
      );
    }

    case "editorial":
      return (
        <section className="v17-wrap py-10">
          <div className="grid items-start gap-8 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              {section.heading && (
                <h2 className="v39-fd text-2xl font-extrabold text-[#0E1A33]">{section.heading}</h2>
              )}
              {section.description && <p className="mt-2 text-[#4A5568]">{section.description}</p>}
              <div className="mt-3">{renderRichParagraphs(section.richText)}</div>
            </div>
            {section.imageUrl && (
              <div className="overflow-hidden rounded-2xl border border-[#DCE4F2]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={section.imageUrl}
                  alt={section.heading || "Minh họa giải pháp"}
                  loading="lazy"
                  className="w-full object-cover"
                />
              </div>
            )}
          </div>
        </section>
      );

    case "video":
      if (!section.videoUrl) return null;
      return (
        <section className="v17-wrap py-10">
          {section.heading && (
            <h2 className="v39-fd text-2xl font-extrabold text-[#0E1A33]">{section.heading}</h2>
          )}
          <div className="mt-4 overflow-hidden rounded-2xl border border-[#DCE4F2] bg-[#0A1F4D]">
            {/\.(mp4|webm)(\?|$)/i.test(section.videoUrl) ? (
              <video controls preload="metadata" className="aspect-video w-full">
                <source src={section.videoUrl} />
              </video>
            ) : (
              <a
                href={safeHref(section.videoUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex aspect-video items-center justify-center text-sm font-bold text-white hover:underline"
              >
                Xem video giải pháp ↗
              </a>
            )}
          </div>
        </section>
      );

    case "products": {
      const resolved = section.productSlugs
        .map((s) => productsBySlug.get(s))
        .filter((p): p is ProductSummary => Boolean(p));
      return (
        <section className="v17-wrap py-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              {section.heading && (
                <h2 className="v39-fd text-2xl font-extrabold text-[#0E1A33]">{section.heading}</h2>
              )}
              {section.description && <p className="mt-1 text-sm text-[#4A5568]">{section.description}</p>}
            </div>
            {section.ctaLabel && (
              <Link
                href={safeHref(section.ctaHref)}
                className="text-sm font-bold text-[#0A35A6] hover:underline"
              >
                {section.ctaLabel} →
              </Link>
            )}
          </div>
          {resolved.length > 0 && (
            <div className="mt-5">
              <ProductGrid items={resolved} prioritizeFirst={4} />
            </div>
          )}
        </section>
      );
    }

    case "cta":
      return (
        <section className="v17-wrap py-10">
          <div className="rounded-2xl bg-[#0A1F4D] p-8 text-white">
            <h2 className="v39-fd text-2xl font-extrabold">{section.heading}</h2>
            {section.description && <p className="mt-2 text-sm text-[#E3E9F7]">{section.description}</p>}
            {section.ctaLabel && (
              <Link
                href={safeHref(section.ctaHref)}
                className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-[#F7A800] px-6 text-sm font-extrabold text-[#0E1A33] hover:bg-[#FFB61F]"
              >
                {section.ctaLabel} →
              </Link>
            )}
          </div>
        </section>
      );

    case "related":
      if (section.relatedSegments.length === 0) return null;
      return (
        <section className="v17-wrap border-t border-[#DCE4F2] py-10">
          <h2 className="v39-fd text-xl font-extrabold text-[#0E1A33]">
            {section.heading || "Giải pháp liên quan"}
          </h2>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {section.relatedSegments.map((seg) => (
              <Link
                key={seg}
                href={`/giai-phap/${seg}`}
                className="inline-flex min-h-10 items-center rounded-full border border-[#DCE4F2] bg-white px-4 text-sm font-bold text-[#0E1A33] hover:border-[#0A35A6] hover:text-[#0A35A6]"
              >
                {seg} →
              </Link>
            ))}
          </div>
        </section>
      );
  }
}

export function DynamicSolutionSections({
  cms,
  products,
}: {
  cms: SolutionCmsPayload;
  products: ProductSummary[];
}) {
  const ordered = [...cms.sections].filter((s) => s.enabled).sort((a, b) => a.order - b.order);
  const productsBySlug = new Map(products.map((p) => [p.slug, p]));

  return (
    <div className="v39-full-bleed pt-[72px]" data-solution-cms={cms.segment}>
      {ordered.map((sec) => (
        <SolutionBlock key={sec.id} section={sec} productsBySlug={productsBySlug} />
      ))}
    </div>
  );
}
