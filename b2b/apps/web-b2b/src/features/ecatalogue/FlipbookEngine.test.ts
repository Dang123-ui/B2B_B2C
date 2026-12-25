import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FlipbookEngine } from "./FlipbookEngine";

describe("FlipbookEngine (Dynamic MinIO Pages / MinIO PDF / v39 Preserved)", () => {
  it("ưu tiên render MinIO pages[] khi CMS có manifest trang ảnh", () => {
    const html = renderToStaticMarkup(
      createElement(FlipbookEngine, {
        slug: "tet-2027",
        title: "eCatalogue Tết 2027",
        subtitle: "HoReCa",
        manifest: {
          slug: "tet-2027",
          title: "eCatalogue Tết 2027",
          pages: [
            { pageNumber: 1, label: "Trang bìa", imageUrl: "https://media.food2biz.vn/p1.webp" },
            { pageNumber: 2, label: "Trang 2", imageUrl: "https://media.food2biz.vn/p2.webp" },
          ],
          relatedProductSlugs: [],
        },
        legacyFlipbookUrl: "/v39-ecat/global-selection.html",
      }),
    );
    expect(html).toContain('data-flipbook-engine="minio-pages"');
    expect(html).toContain("https://media.food2biz.vn/p1.webp");
    // Lazy loading: không render ngay thẻ <img> cho trang 2 ở HTML ban đầu
    expect(html).not.toContain("https://media.food2biz.vn/p2.webp");
  });

  it("render MinIO PDF viewer khi manifest chỉ có pdfUrl", () => {
    const html = renderToStaticMarkup(
      createElement(FlipbookEngine, {
        slug: "horeca-pdf",
        title: "HoReCa PDF",
        manifest: {
          slug: "horeca-pdf",
          title: "HoReCa PDF",
          pdfUrl: "https://media.food2biz.vn/horeca.pdf",
          pages: [],
          relatedProductSlugs: [],
        },
      }),
    );
    expect(html).toContain('data-flipbook-engine="minio-pdf"');
    expect(html).toContain("https://media.food2biz.vn/horeca.pdf");
  });

  it("bảo toàn flipbook v39 khi chưa có manifest MinIO", () => {
    const html = renderToStaticMarkup(
      createElement(FlipbookEngine, {
        slug: "global-selection",
        title: "Global Selection",
        legacyFlipbookUrl: "/v39-ecat/global-selection.html",
      }),
    );
    expect(html).toContain('data-flipbook-engine="v39-preserved"');
    expect(html).toContain("/v39-ecat/global-selection.html");
  });
});
