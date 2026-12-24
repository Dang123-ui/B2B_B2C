import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import v39Pages from "@/features/solutions/v39-solution-pages.json";
import { V39SolutionRuntime } from "@/features/solutions/V39SolutionRuntime";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbLd } from "@/lib/seo/structured-data";

const INDEX_PAGE = v39Pages.index;

export const metadata: Metadata = pageMetadata({
  title: "Giải pháp theo ngành",
  description:
    INDEX_PAGE.description ||
    "Giải pháp nhập hàng và vận hành cho tạp hóa, siêu thị mini, cửa hàng nhập khẩu, mẹ thông thái, nhà hàng, café, khách sạn, bếp ăn công nghiệp và đại lý.",
  path: "/giai-phap",
});

export default function SolutionsPage() {
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Giải pháp theo ngành", path: "/giai-phap" }])} />
      <V39SolutionRuntime
        slug="index"
        model=""
        t32=""
        html={INDEX_PAGE.html}
        enableInteractiveTools={false}
      />
    </>
  );
}
