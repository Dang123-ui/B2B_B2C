import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("GET /llms.txt (Dynamic Technical GEO)", () => {
  it("trả Markdown động gồm trang tổng /giai-phap + tất cả giải pháp, danh mục, eCatalogue, công thức, Góc Ẩm Thực", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/markdown");

    const text = await res.text();
    expect(text).toContain("# FOOD2BIZ");
    expect(text).toContain("/giai-phap)");
    expect(text).toContain("/giai-phap/tap-hoa");
    expect(text).toContain("/ecatalogue)");
    expect(text).toContain("/ecatalogue/global-selection");
    expect(text).toContain("/danh-muc/thit");
    expect(text).toContain("/cong-thuc/ca-ri-do-vai");
    expect(text).toContain("/goc-am-thuc)");
    expect(text).toContain("/sitemap.xml");
    // Tuyệt đối không lộ giá công khai (ADR-02)
    expect(text).not.toMatch(/giá bán:|VND|₫/i);
  });
});
