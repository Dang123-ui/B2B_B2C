"""11 loại hình tài khoản doanh nghiệp của Web B2B (một dashboard dùng chung, cấu hình theo loại).

Nguồn: 11 file b2b/references/account-templates/TaiKhoan_*.html — cùng khung giao diện, chỉ khác
cấu hình dưới đây (phân tích: b2b/docs/architecture/html-mapping.md). Không dùng TaiKhoan_dieu-hanh.
Đây cũng là danh sách hợp lệ khi đăng ký — thêm loại mới ở đây, không viết trang riêng.
"""

from typing import Literal

from pydantic import BaseModel

Tab = Literal["overview", "orders", "documents", "profile", "permissions"]
BRAND = "#0A1F4D"
_ALL: list[Tab] = ["overview", "orders", "documents", "profile", "permissions"]


class BusinessType(BaseModel):
    code: str  # trùng hậu tố TaiKhoan_<code>.html và đường dẫn /giai-phap/<code>
    name: str
    icon: str
    persona: str
    tagline: str
    accent: str
    tabs: list[Tab]
    data_scope: str  # mô tả phạm vi dữ liệu hiển thị cho người dùng


def _t(
    code, name, icon, persona, tagline, accent, tabs=_ALL, scope="Chỉ dữ liệu của doanh nghiệp bạn"
):
    return BusinessType(
        code=code, name=name, icon=icon, persona=persona, tagline=tagline, accent=accent,
        tabs=tabs, data_scope=scope,
    )  # fmt: skip


BUSINESS_TYPES: list[BusinessType] = [
    _t("sieu-thi-mini", "Siêu thị mini", "🏪", "Chủ siêu thị mini",
       "Theo dõi nhập hàng, tiết kiệm và lợi nhuận tiềm năng của từng ngành hàng trên kệ.", "#1E5BD8"),
    _t("tap-hoa", "Tạp hóa", "🛒", "Chủ tiệm tạp hóa",
       "Đơn giản, dễ nhìn: tiền đã nhập, lãi dự kiến, hàng sắp hết hạn và chứng từ để kê khai.", "#138A55"),
    _t("me-be", "Mẹ & Bé", "🍼", "Chủ cửa hàng mẹ & bé",
       "Theo dõi nguồn gốc, hạn dùng từng lô và hiệu quả nhóm hàng bán kèm.", "#D9719D"),
    _t("nhap-khau", "Cửa hàng nhập khẩu", "🌍", "Chủ cửa hàng nhập khẩu",
       "Danh mục đa quốc gia, giấy tờ nhập khẩu và rủi ro đứt hàng.", "#1D6B5C"),
    _t("nha-hang", "Nhà hàng · Quán ăn", "🍝", "Chủ nhà hàng / bếp trưởng",
       "Food cost từng món, biến động giá nguyên liệu và nguồn cung ổn định.", "#E06A2C"),
    _t("cafe", "Quán café · Trà", "☕", "Chủ quán café",
       "Giá vốn mỗi ly, nguyên liệu pha chế và món bán kèm.", "#8A5A34"),
    _t("khach-san", "Khách sạn · Resort", "🏨", "Giám đốc F&B / thu mua",
       "Food cost so với chuẩn ngành, price variance và hồ sơ ATTP cho kiểm toán.", "#16808A"),
    _t("bep-an", "Bếp ăn công nghiệp", "🍱", "Quản lý bếp ăn / thu mua",
       "Chi phí mỗi suất, truy xuất nguồn gốc trong 24 giờ và nguồn cung không đứt.", "#4A6A85"),
    _t("dai-ly", "Đại lý · Nhà phân phối", "🚚", "Chủ đại lý / NPP cấp 2",
       "Sell-in, sell-out, ngày tồn kho, công nợ và chiết khấu.", "#55606E"),
    _t("nha-may", "Nhà máy · Nhãn hàng", "🏭", "Giám đốc kinh doanh nhãn hàng",
       "Độ phủ, sell-in/sell-out, khoảng trống thị trường và hiệu quả chương trình.", BRAND,
       ["overview", "documents", "profile", "permissions"],
       "Số tổng hợp của nhãn hàng bạn — không thấy dữ liệu nhãn hàng khác hay chi tiết từng điểm bán"),
    _t("chuyen-gia-khu-vuc", "Chuyên gia Phát triển Khu vực", "🧭", "Chuyên gia Phát triển Khu vực",
       "Doanh số khu vực, thu nhập theo bậc, điểm bán cần chăm sóc hôm nay.", BRAND,
       ["overview", "orders", "profile", "permissions"],
       "Chỉ điểm bán trong khu vực bạn phụ trách"),
]  # fmt: skip

BUSINESS_TYPE_CODES = frozenset(t.code for t in BUSINESS_TYPES)
_BY_CODE = {t.code: t for t in BUSINESS_TYPES}


def get_business_type(code: str | None) -> BusinessType | None:
    return _BY_CODE.get(code) if code else None
