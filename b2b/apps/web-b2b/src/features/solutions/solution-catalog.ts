// Dữ liệu hiển thị & fallback chuẩn 9 mô hình kinh doanh FOOD2BIZ v39 cho `/giai-phap` và `/giai-phap/[segment]`:
// - Luôn ưu tiên dữ liệu thật từ Backend API (`getPublicSolutions` / `getPublicSolution`).
// - Khi backend local chưa bật (`ECONNREFUSED`), giữ nguyên đầy đủ 9 ngành với ảnh nội bộ `/images/v39/img24/*`
//   (0 hotlink Unsplash), vẫn trả 404 thật cho slug không tồn tại.
// - Tuân thủ ADR-02: 0 giá bán công khai, 0 checkout, không bày Dashboard công khai.
import type { Seo, Solution } from "@fudii/api-client";

const DEFAULT_SEO: Seo = {
  seo_title: null,
  meta_description: null,
  social_image_url: null,
  noindex: false,
  updated_at: "2026-12-23T00:00:00Z",
};

export interface SolutionVisualMeta {
  segment: string;
  group: "Bán lẻ" | "Ăn uống · Lưu trú" | "Phân phối";
  rankBadge: string;
  imageUrl: string;
  imageAlt: string;
  highlightNote: string;
  accentColor: string;
  fallbackSolution: Solution;
}

export const SOLUTION_VISUALS: SolutionVisualMeta[] = [
  {
    segment: "tap-hoa",
    group: "Bán lẻ",
    rankBadge: "Bán lẻ truyền thống",
    imageUrl: "/images/v39/img24/taphoa-hero.jpg",
    imageAlt: "Lối đi giữa các kệ hàng trong cửa hàng tạp hóa",
    highlightNote: "Nhập từ 1 thùng · quay vòng vốn nhanh · đủ hóa đơn VAT",
    accentColor: "#138A55",
    fallbackSolution: {
      segment: "tap-hoa",
      name: "Cửa hàng tạp hóa",
      tagline:
        "Nhập ít mà chắc: tuyển chọn các mã thực phẩm nhập khẩu bán đều tay, quy cách gọn và đủ hóa đơn đầu vào.",
      image_url: "/images/v39/img24/taphoa-hero.jpg",
      challenges: [
        {
          title: "Kệ nhỏ, vốn mỏng — ngại nhập ôm hàng",
          context: "Không gian trưng bày hạn chế, cần mã bán chạy rõ nhu cầu.",
          pillar: null,
          text: "Gợi ý bộ mã chủ lực dễ bán theo khu dân cư, hỗ trợ nhập ghép thùng từ 2 nhà cung cấp chính ngạch.",
        },
        {
          title: "Sợ hàng cận date hoặc không rõ nguồn gốc",
          context: "Khách quen quanh xóm rất nhạy cảm với chất lượng thực phẩm.",
          pillar: null,
          text: "100% sản phẩm có tem nhãn phụ tiếng Việt, hạn sử dụng rõ ràng và hồ sơ công bố sản phẩm.",
        },
        {
          title: "Cần hóa đơn đầu vào minh bạch",
          context: "Chuyển đổi sang hóa đơn điện tử khi kinh doanh hộ cá thể.",
          pillar: null,
          text: "Mỗi nhà cung cấp xuất hóa đơn VAT điện tử riêng, đầy đủ chứng từ hợp lệ cho từng đơn hàng.",
        },
      ],
      ecatalogue_brand: null,
      pains: [],
      tool: null,
      seo: DEFAULT_SEO,
    },
  },
  {
    segment: "sieu-thi-mini",
    group: "Bán lẻ",
    rankBadge: "Mini Mart hiện đại",
    imageUrl: "/images/v39/img24/hero-stm.jpg",
    imageAlt: "Quầy kệ trong siêu thị mini hiện đại",
    highlightNote: "Tối ưu từng mét kệ · danh mục Kệ Vàng chọn sẵn",
    accentColor: "#0A35A6",
    fallbackSolution: {
      segment: "sieu-thi-mini",
      name: "Siêu thị mini",
      tagline:
        "Biến mỗi mét kệ thành doanh thu: chọn đúng mã bán chạy, xếp kệ hợp lý và đồng bộ chứng từ nhập khẩu.",
      image_url: "/images/v39/img24/hero-stm.jpg",
      challenges: [
        {
          title: "Kệ chiếm chỗ nhưng hàng quay vòng chậm",
          context: "Chi phí mặt bằng cao đòi hỏi mỗi vị trí kệ phải tạo doanh số.",
          pillar: null,
          text: "Áp dụng bộ danh mục eCatalogue Kệ Vàng gồm các mã thịt hộp, mì Ý, xốt, nước ép có tần suất mua lại cao.",
        },
        {
          title: "Cạnh tranh với chuỗi lớn về độ đa dạng hàng ngoại",
          context: "Khách thích trải nghiệm thương hiệu châu Âu, Mỹ, Thái Lan.",
          pillar: null,
          text: "Cung cấp danh mục đa dạng thương hiệu quốc tế chính ngạch (Tulip, SPAM, Monini, Malee, Kewpie…).",
        },
        {
          title: "Hồ sơ kiểm tra vệ sinh an toàn thực phẩm",
          context: "Cần xuất trình nhanh bản tự công bố và hóa đơn VAT khi kiểm tra.",
          pillar: null,
          text: "Cung cấp đầy đủ hồ sơ công bố, nhãn phụ chuẩn quy định và hóa đơn điện tử từ đơn vị nhập khẩu.",
        },
      ],
      ecatalogue_brand: null,
      pains: [],
      tool: null,
      seo: DEFAULT_SEO,
    },
  },
  {
    segment: "nhap-khau",
    group: "Bán lẻ",
    rankBadge: "Hàng ngoại chính ngạch",
    imageUrl: "/images/v39/img24/hero-nk.jpg",
    imageAlt: "Kệ mì Ý, dầu ô-liu và thực phẩm nhập khẩu cao cấp",
    highlightNote: "Global Selection · rõ xuất xứ châu Âu, Mỹ, Úc, Nhật",
    accentColor: "#1D6B5C",
    fallbackSolution: {
      segment: "nhap-khau",
      name: "Siêu thị tư nhân & Cửa hàng nhập khẩu",
      tagline:
        "Tuyển chọn thương hiệu thế giới chính ngạch theo xuất xứ — tạo điểm khác biệt hoàn toàn với tạp hóa phổ thông.",
      image_url: "/images/v39/img24/hero-nk.jpg",
      challenges: [
        {
          title: "Không muốn đụng hàng đại trà với tạp hóa xung quanh",
          context: "Tệp khách thu nhập khá sẵn sàng chi trả cho sản phẩm chuẩn gốc.",
          pillar: null,
          text: "Bộ danh mục Global Selection tập trung dầu ô-liu Ý, mì Ý, xốt châu Âu, thịt hộp Đan Mạch & trái cây nhập khẩu.",
        },
        {
          title: "Yêu cầu nghiêm ngặt về chứng từ nhập khẩu",
          context: "Rủi ro lớn nhất của shop hàng ngoại là thiếu hồ sơ công bố.",
          pillar: null,
          text: "Tất cả sản phẩm đều nhập khẩu chính ngạch bởi Phát Kiến Gia và Đồng Thắng, đủ hóa đơn & công bố.",
        },
        {
          title: "Đứt nguồn hàng mùa lễ Tết & giỏ quà",
          context: "Nhu cầu tăng đột biến dịp cuối năm và các kỳ lễ.",
          pillar: null,
          text: "Chủ động lên kế hoạch danh mục theo mùa và đặt lịch tư vấn giữ nguồn sớm cùng chuyên viên phụ trách.",
        },
      ],
      ecatalogue_brand: null,
      pains: [],
      tool: null,
      seo: DEFAULT_SEO,
    },
  },
  {
    segment: "me-be",
    group: "Bán lẻ",
    rankBadge: "Bữa ăn gia đình",
    imageUrl: "/images/v39/img24/hero-mebe.jpg",
    imageAlt: "Gia đình có con nhỏ chọn thực phẩm tại cửa hàng",
    highlightNote: "An toàn nhãn thành phần · eCatalogue Nâng Niu",
    accentColor: "#C85A17",
    fallbackSolution: {
      segment: "me-be",
      name: "Mẹ thông thái",
      tagline:
        "Thực phẩm an toàn, rõ nguồn gốc và thành phần dinh dưỡng cho bữa ăn gia đình có trẻ nhỏ.",
      image_url: "/images/v39/img24/hero-mebe.jpg",
      challenges: [
        {
          title: "Phụ huynh kiểm tra rất kỹ nhãn thành phần & xuất xứ",
          context: "Niềm tin là yếu tố quyết định khách quay lại hàng tuần.",
          pillar: null,
          text: "Ưu tiên các dòng dầu ăn, mì nui, bơ mứt, nước ép nguyên chất có xuất xứ minh bạch và hạn dùng xa.",
        },
        {
          title: "Khó tư vấn công thức chế biến nhanh cho mẹ bận rộn",
          context: "Khách muốn mua nguyên liệu kèm gợi ý nấu gọn trong 15 phút.",
          pillar: null,
          text: "Kèm sẵn thư viện công thức & Góc Ẩm Thực giúp nhân viên bán hàng gợi ý combo món ăn dễ dàng.",
        },
      ],
      ecatalogue_brand: null,
      pains: [],
      tool: null,
      seo: DEFAULT_SEO,
    },
  },
  {
    segment: "dai-ly",
    group: "Phân phối",
    rankBadge: "Hệ thống phân phối",
    imageUrl: "/images/v39/img24/hero-dl.jpg",
    imageAlt: "Kho hàng pallet của đại lý và nhà phân phối",
    highlightNote: "Chính sách theo thương hiệu · nguồn hàng ổn định",
    accentColor: "#475467",
    fallbackSolution: {
      segment: "dai-ly",
      name: "Đại lý · Nhà phân phối",
      tagline:
        "Danh mục thương hiệu quốc tế quay vòng nhanh, chính sách riêng theo nhóm sản lượng và hỗ trợ phát triển điểm bán.",
      image_url: "/images/v39/img24/hero-dl.jpg",
      challenges: [
        {
          title: "Cần nguồn hàng đều và ổn định dài hạn cho tuyến bán hàng",
          context: "Đứt hàng làm mất uy tín đại lý với các cửa hàng cấp dưới.",
          pillar: null,
          text: "Kết nối trực tiếp 2 đơn vị nhập khẩu chính ngạch với danh mục chủ lực luôn duy trì cung ứng ổn định.",
        },
        {
          title: "Tài liệu bán hàng & hình ảnh sản phẩm cho đội ngũ sale",
          context: "Sale thị trường cần eCatalogue gọn để chào hàng nhanh trên điện thoại.",
          pillar: null,
          text: "Dùng trực tiếp 4 bộ eCatalogue chia sẵn theo kênh bán để gửi khách hàng xem ngay trên di động.",
        },
      ],
      ecatalogue_brand: null,
      pains: [],
      tool: null,
      seo: DEFAULT_SEO,
    },
  },
  {
    segment: "nha-hang",
    group: "Ăn uống · Lưu trú",
    rankBadge: "Bếp chuyên nghiệp",
    imageUrl: "/images/v39/img24/horeca.jpg",
    imageAlt: "Đầu bếp chế biến món ăn trong bếp nhà hàng",
    highlightNote: "Quy cách lớn cho bếp · ổn định vị món & định lượng",
    accentColor: "#B42318",
    fallbackSolution: {
      segment: "nha-hang",
      name: "Nhà hàng · Quán ăn",
      tagline:
        "Nguyên liệu bếp chuyên nghiệp chuẩn vị, quy cách đóng gói tối ưu thao tác giờ cao điểm và dễ kiểm soát food cost.",
      image_url: "/images/v39/img24/horeca.jpg",
      challenges: [
        {
          title: "Vị món ăn không đồng đều giữa các ca bếp",
          context: "Phụ thuộc nhiều vào tay nghề cá nhân khi thay đổi đầu bếp.",
          pillar: null,
          text: "Sử dụng xốt nền, mì Ý, dầu ô-liu và nguyên liệu đóng hộp chuẩn hóa giúp đồng nhất hương vị mỗi suất ăn.",
        },
        {
          title: "Khó kiểm soát định lượng & giá vốn (food cost)",
          context: "Nguyên liệu hao hụt cao làm giảm biên lợi nhuận nhà hàng.",
          pillar: null,
          text: "Cung cấp công thức chuẩn định lượng theo suất kèm công cụ tính giá vốn do chủ bếp tự nhập giá thực tế.",
        },
      ],
      ecatalogue_brand: null,
      pains: [],
      tool: null,
      seo: DEFAULT_SEO,
    },
  },
  {
    segment: "cafe",
    group: "Ăn uống · Lưu trú",
    rankBadge: "Đồ uống & Pha chế",
    imageUrl: "/images/v39/img24/hero-cafe.jpg",
    imageAlt: "Quầy pha chế cà phê và đồ uống hiện đại",
    highlightNote: "Nước ép · trái cây ngâm · topping & tính giá vốn ly",
    accentColor: "#7A4F00",
    fallbackSolution: {
      segment: "cafe",
      name: "Quán café · Trà",
      tagline:
        "Nguyên liệu pha chế, nước ép trái cây, trái cây đóng hộp và bánh kèm giúp ra món nhanh và tối ưu chi phí mỗi ly.",
      image_url: "/images/v39/img24/hero-cafe.jpg",
      challenges: [
        {
          title: "Trái cây tươi biến động chất lượng theo mùa",
          context: "Khó giữ vị đồ uống ổn định quanh năm và tốn công sơ chế.",
          pillar: null,
          text: "Kết hợp nước ép nhập khẩu, đào/vải ngâm và topping đóng hộp giúp pha chế nhanh, vị đồng đều mọi mùa.",
        },
        {
          title: "Cần làm mới menu theo mùa để tăng giá trị đơn hàng",
          context: "Khách thích các món signature mới và đồ ăn nhẹ kèm trà/cà phê.",
          pillar: null,
          text: "Thư viện công thức đồ uống kèm công cụ tính cost mỗi ly giúp quán chủ động thiết kế menu lợi nhuận tốt.",
        },
      ],
      ecatalogue_brand: null,
      pains: [],
      tool: null,
      seo: DEFAULT_SEO,
    },
  },
  {
    segment: "khach-san",
    group: "Ăn uống · Lưu trú",
    rankBadge: "Buffet · Tiệc · Lưu trú",
    imageUrl: "/images/v39/img24/hero-ks.jpg",
    imageAlt: "Quầy buffet sáng tại khách sạn và resort",
    highlightNote: "Buffet sáng · tiệc hội nghị · tiêu chuẩn chứng từ 4–5 sao",
    accentColor: "#0E2F78",
    fallbackSolution: {
      segment: "khach-san",
      name: "Khách sạn · Resort",
      tagline:
        "Giải pháp thực phẩm cho buffet sáng, tiệc hội nghị và gọi món với đầy đủ hồ sơ kiểm định chất lượng và hóa đơn VAT.",
      image_url: "/images/v39/img24/hero-ks.jpg",
      challenges: [
        {
          title: "Tiêu chuẩn khắt khe về hồ sơ CO/CQ, tự công bố & VSATTP",
          context: "Bộ phận thu mua khách sạn cần bộ chứng từ đầy đủ trước khi nhập kho.",
          pillar: null,
          text: "Cung cấp trọn bộ hồ sơ pháp lý sản phẩm nhập khẩu chính ngạch và xuất hóa đơn điện tử chuẩn xác.",
        },
        {
          title: "Đáp ứng sản lượng lớn cho buffet sáng & tiệc đoàn",
          context: "Cần quy cách đóng gói lớn (lon 3kg, can 5L…) để tiết kiệm chi phí.",
          pillar: null,
          text: "Danh mục riêng các mã quy cách lớn chuyên cho bếp khách sạn, resort và tiệc cưới.",
        },
      ],
      ecatalogue_brand: null,
      pains: [],
      tool: null,
      seo: DEFAULT_SEO,
    },
  },
  {
    segment: "bep-an",
    group: "Ăn uống · Lưu trú",
    rankBadge: "Suất ăn theo ca",
    imageUrl: "/images/v39/img24/hero-bep.jpg",
    imageAlt: "Khu vực chia phần ăn trong bếp ăn công nghiệp",
    highlightNote: "Định mức suất ăn rõ ràng · nguồn cung đúng lịch ca",
    accentColor: "#344054",
    fallbackSolution: {
      segment: "bep-an",
      name: "Bếp ăn công nghiệp",
      tagline:
        "Nguồn thực phẩm đóng gói quy cách lớn, ổn định chất lượng và đủ chứng từ đầu vào cho hàng trăm đến hàng nghìn suất mỗi ca.",
      image_url: "/images/v39/img24/hero-bep.jpg",
      challenges: [
        {
          title: "Áp lực cân đối định mức nguyên liệu theo từng suất ăn",
          context: "Cần nguồn hàng ổn định quy cách để tính đúng chi phí từng ca nấu.",
          pillar: null,
          text: "Cung cấp các nhóm gia vị, dầu ăn, đồ hộp quy cách công nghiệp kèm bảng thông số định lượng rõ ràng.",
        },
        {
          title: "Yêu cầu nghiêm ngặt về truy xuất nguồn gốc & hóa đơn",
          context: "Kiểm tra định kỳ từ doanh nghiệp đối tác và cơ quan chức năng.",
          pillar: null,
          text: "Mọi lô hàng đều có nguồn gốc chính ngạch rõ ràng, nhãn phụ tiếng Việt và hóa đơn VAT đầy đủ.",
        },
      ],
      ecatalogue_brand: null,
      pains: [],
      tool: null,
      seo: DEFAULT_SEO,
    },
  },
];

export const SOLUTION_VISUAL_BY_SEGMENT = new Map(
  SOLUTION_VISUALS.map((item) => [item.segment, item]),
);
