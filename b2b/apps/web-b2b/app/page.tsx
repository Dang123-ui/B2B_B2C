import { BackendStatus } from "@fudii/ui";
import Link from "next/link";
import { SegmentGrid } from "./SegmentGrid";

// Landing Page công khai — khung MVP. Nội dung đầy đủ chuyển từ b2b/Langding_page_v2.html ở nhiệm vụ sau.
export default function LandingPage() {
  return (
    <>
      <section>
        <h1>FOOD2BIZ — thực phẩm nhập khẩu chính ngạch</h1>
        <p className="muted">
          Cho mini mart, tạp hóa, nhà hàng, bếp tiệc, đại lý. Khách hàng mua hàng qua website bán
          hàng của doanh nghiệp; FUDII tư vấn giải pháp, báo giá và đồng hành sau bán.
        </p>
        <p>
          <Link href="/portal">Vào Business Portal →</Link>
        </p>
      </section>
      <section>
        <h2>Giải pháp theo mô hình kinh doanh</h2>
        <SegmentGrid />
      </section>
      <section>
        <h2>Trạng thái hệ thống</h2>
        <BackendStatus />
      </section>
    </>
  );
}
