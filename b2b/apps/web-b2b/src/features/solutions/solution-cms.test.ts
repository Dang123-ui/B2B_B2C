import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DynamicSolutionSections } from "./DynamicSolutionSections";
import { SolutionCmsPayloadSchema } from "./solution-cms";

describe("Dynamic Solution CMS (Structured Sections)", () => {
  it("render đúng thứ tự section, ẩn section tắt và chặn URL nguy hiểm (javascript:)", () => {
    const parsed = SolutionCmsPayloadSchema.parse({
      segment: "tap-hoa",
      name: "Giải pháp cho Tạp hóa",
      tagline: "Nhập thử lượng nhỏ, quay vòng vốn nhanh.",
      sections: [
        {
          id: "s-hidden",
          type: "cta",
          order: 0,
          enabled: false,
          heading: "Section bị ẩn",
          description: "Không được xuất hiện",
        },
        {
          id: "s-editorial",
          type: "editorial",
          order: 2,
          enabled: true,
          heading: "Hướng dẫn trưng bày",
          richText: "## Bước 1\nSắp xếp kệ theo nhóm quay nhanh.",
        },
        {
          id: "s-hero",
          type: "hero",
          order: 1,
          enabled: true,
          heading: "Tạp hóa hiện đại",
          description: "Nguồn hàng chính ngạch, hóa đơn VAT đầy đủ.",
          ctaLabel: "Nhận báo giá",
          ctaHref: "javascript:alert(1)",
        },
      ],
    });

    const html = renderToStaticMarkup(createElement(DynamicSolutionSections, { cms: parsed, products: [] }));
    expect(html).not.toContain("Section bị ẩn");
    expect(html).not.toContain("javascript:");
    expect(html).toContain('href="/bao-gia"');
    // Hero (order 1) phải xuất hiện trước Editorial (order 2)
    expect(html.indexOf("Tạp hóa hiện đại")).toBeLessThan(html.indexOf("Hướng dẫn trưng bày"));
  });
});
