"""12 nhóm khách hàng doanh nghiệp của Business Portal (Web B2B).

Lấy từ 12 file b2b/TaiKhoan_*.html: các trang dùng chung một khung giao diện, chỉ khác cấu hình
bên dưới. Frontend đọc danh sách này qua API để dựng giao diện theo nhóm — thêm/sửa nhóm ở đây,
không viết trang riêng. Phân tích: b2b/docs/REFERENCE_ANALYSIS.md.
"""

from typing import Literal

from pydantic import BaseModel

Tab = Literal["overview", "orders", "documents", "profile", "permissions"]
BRAND = "#0A1F4D"


class Segment(BaseModel):
    code: str  # trùng hậu tố tên file TaiKhoan_<code>.html
    name: str
    icon: str
    persona: str
    tagline: str
    accent: str
    tabs: list[Tab]


_ALL: list[Tab] = ["overview", "orders", "documents", "profile", "permissions"]

SEGMENTS: list[Segment] = [
    Segment(
        code="sieu-thi-mini",
        name="Siêu thị mini",
        icon="🏪",
        persona="Chủ siêu thị mini",
        tagline="Theo dõi nhập hàng, tiết kiệm và lợi nhuận tiềm năng của từng ngành hàng trên kệ.",
        accent="#1E5BD8",
        tabs=_ALL,
    ),
    Segment(
        code="tap-hoa",
        name="Tạp hóa",
        icon="🛒",
        persona="Chủ tiệm tạp hóa",
        tagline="Đơn giản, dễ nhìn: tiền đã nhập, lãi dự kiến, hàng sắp hết hạn và chứng từ để kê khai.",
        accent="#138A55",
        tabs=_ALL,
    ),
    Segment(
        code="me-be",
        name="Mẹ & Bé",
        icon="🍼",
        persona="Chủ cửa hàng mẹ & bé",
        tagline="Theo dõi nguồn gốc, hạn dùng từng lô và hiệu quả nhóm hàng bán kèm.",
        accent="#D9719D",
        tabs=_ALL,
    ),
    Segment(
        code="nhap-khau",
        name="Cửa hàng nhập khẩu",
        icon="🌍",
        persona="Chủ cửa hàng nhập khẩu",
        tagline="Danh mục đa quốc gia, giấy tờ nhập khẩu và rủi ro đứt hàng.",
        accent="#1D6B5C",
        tabs=_ALL,
    ),
    Segment(
        code="nha-hang",
        name="Nhà hàng · Quán ăn",
        icon="🍝",
        persona="Chủ nhà hàng / bếp trưởng",
        tagline="Food cost từng món, biến động giá nguyên liệu và nguồn cung ổn định.",
        accent="#E06A2C",
        tabs=_ALL,
    ),
    Segment(
        code="cafe",
        name="Quán café · Trà",
        icon="☕",
        persona="Chủ quán café",
        tagline="Giá vốn mỗi ly, nguyên liệu pha chế và món bán kèm.",
        accent="#8A5A34",
        tabs=_ALL,
    ),
    Segment(
        code="khach-san",
        name="Khách sạn · Resort",
        icon="🏨",
        persona="Giám đốc F&B / thu mua",
        tagline="Food cost so với chuẩn ngành, price variance và hồ sơ ATTP cho kiểm toán.",
        accent="#16808A",
        tabs=_ALL,
    ),
    Segment(
        code="bep-an",
        name="Bếp ăn công nghiệp",
        icon="🍱",
        persona="Quản lý bếp ăn / thu mua",
        tagline="Chi phí mỗi suất, truy xuất nguồn gốc trong 24 giờ và nguồn cung không đứt.",
        accent="#4A6A85",
        tabs=_ALL,
    ),
    Segment(
        code="dai-ly",
        name="Đại lý · Nhà phân phối",
        icon="🚚",
        persona="Chủ đại lý / NPP cấp 2",
        tagline="Sell-in, sell-out, ngày tồn kho, công nợ và chiết khấu.",
        accent="#55606E",
        tabs=_ALL,
    ),
    Segment(
        code="nha-may",
        name="Nhà máy · Nhãn hàng",
        icon="🏭",
        persona="Giám đốc kinh doanh nhãn hàng",
        tagline="Độ phủ, sell-in/sell-out, khoảng trống thị trường và hiệu quả chương trình.",
        accent=BRAND,
        tabs=["overview", "documents", "profile", "permissions"],
    ),
    Segment(
        code="chuyen-gia-khu-vuc",
        name="Chuyên gia Phát triển Khu vực",
        icon="🧭",
        persona="Chuyên gia Phát triển Khu vực",
        tagline="Doanh số khu vực, thu nhập theo bậc, điểm bán cần chăm sóc hôm nay.",
        accent=BRAND,
        tabs=["overview", "orders", "profile", "permissions"],
    ),
    Segment(
        code="dieu-hanh",
        name="Điều hành FOOD2BIZ",
        icon="📊",
        persona="Ban điều hành",
        tagline="Toàn cảnh nền tảng: GMV, khách hàng theo loại hình, nhà phân phối và hàng chờ xác minh.",
        accent=BRAND,
        tabs=["overview", "permissions"],
    ),
]

SEGMENT_CODES = frozenset(s.code for s in SEGMENTS)
_BY_CODE = {s.code: s for s in SEGMENTS}


def get_segment(code: str | None) -> Segment | None:
    return _BY_CODE.get(code) if code else None
