# Hướng dẫn cho thành viên không chuyên kỹ thuật

Bạn **không cần** biết lập trình, Git hay lệnh máy tính. Bạn nói chuyện với Claude bằng tiếng Việt; Claude lo phần kỹ thuật và ghi mọi việc lên GitHub để cả nhóm cùng thấy.

## 1. Cài đặt lần đầu (khoảng 15 phút, làm một lần)
1. Nhờ Technical Lead: thêm tài khoản GitHub của bạn vào repository, cho biết tên repository (hiện tại: `Dang123-ui/b2b_b2c`).
2. Cài **VS Code** và tiện ích **Claude Code** (theo hướng dẫn của công ty).
3. Windows: mở **PowerShell**, dán lệnh (thay tên repo):
   ```
   powershell -ExecutionPolicy Bypass -File scripts\development\bootstrap.ps1 -Repo Dang123-ui/b2b_b2c
   ```
   Nếu chưa có thư mục dự án, Technical Lead gửi bạn file `bootstrap.ps1` để chạy. macOS: `bash scripts/development/bootstrap.sh Dang123-ui/b2b_b2c`.
4. Làm theo câu hỏi trên màn hình: đồng ý cài công cụ, trình duyệt mở ra để **đăng nhập GitHub** bằng tài khoản của bạn, nhập tên và email GitHub của bạn.
5. Mở thư mục dự án (mặc định `fudii` trong thư mục người dùng) bằng VS Code → mở Claude Code → nói: **"Tôi có nhiệm vụ mới không?"**

Gặp lỗi? Nói với Claude: **"Cài đặt môi trường giúp tôi"** hoặc **"Sửa giúp tôi các lỗi cài đặt"**.

## 2. Mỗi ngày
**07:30 — bản tin buổi sáng** (không cần bật máy): GitHub gửi bạn thông báo/email từ issue **"📬 Hộp thư FUDII — @tên-bạn"**, chỉ gồm việc của bạn:
```
@ban — FUDII Daily Briefing · Thứ Sáu 04/12/2026
Bạn có 3 nhiệm vụ cần xử lý:
1. #12 — Hoàn thiện giao diện sản phẩm · In Progress · ưu tiên cao · hạn hôm nay
2. #15 — Sửa trang đăng ký · Assigned
3. #18 — Tích hợp API sản phẩm · Blocked · đang chờ #17
Cần bạn review: PR #21 của `minh`
```
**Khi mở Claude Code** bạn thấy **hộp thư** (cập nhật mới nhất) và việc đang dở từ phiên trước. Claude **không tự làm** cho tới khi bạn chọn việc.

**17:00 — tự lưu công việc** (nếu bạn đã đồng ý cài khi thiết lập): máy tự lưu phần đang làm dở lên nhánh riêng của bạn trên GitHub, tạo bản nháp chờ review và ghi tiến độ vào nhiệm vụ. Không đụng bản chính, không gửi review thay bạn. Máy tắt lúc 17:00 thì tự chạy bù khi bật lại. Nếu thấy file lạ (mật khẩu, file ngoài nhiệm vụ…) nó dừng và báo cho bạn.

## 3. Nói gì để làm gì
| Bạn muốn | Cứ nói |
|---|---|
| Xem việc của mình | "Hôm nay tôi cần làm những gì?" · "Tôi có nhiệm vụ mới không?" |
| Xem cả nhóm | "Hôm nay mọi người đang làm gì?" · "Minh đang làm chức năng nào?" · "Có ai đang sửa trang sản phẩm không?" · "Báo cáo hôm nay" |
| Việc chờ mình duyệt | "Kiểm tra những việc đang chờ tôi duyệt" |
| Lưu việc lên GitHub ngay | "Đồng bộ công việc của tôi lên GitHub" |
| Lịch tự lưu 17:00 | "Cài lịch tự động" · "Tạm tắt đồng bộ tự động" · "Bật lại" · "Gỡ lịch tự động" · "Lịch tự động có chạy không?" |
| Merge (nếu bạn được giao quyền) | "Review PR #5 giúp tôi" → "Tôi đồng ý, merge PR #5 đi" |
| Nhận việc | "Bắt đầu nhiệm vụ #108" |
| Giao việc | "Giao cho Lan thiết kế lại trang danh sách sản phẩm, hoàn thành thứ Hai" |
| Nhờ nhóm khác | "Nhờ anh phụ trách Backend bổ sung API thống kê doanh thu để tôi làm dashboard" |
| Hỏi đồng đội | "Hỏi Lan xem bộ lọc này cần những trường nào" |
| Làm chức năng | "Tôi muốn thêm bộ lọc theo giá vào trang sản phẩm" |
| Sửa giao diện | Gửi ảnh + "Chỉnh trang này giống hình tôi gửi" — muốn sửa tiếp cứ nói tiếp |
| Báo lỗi | "Trang tài khoản café bấm nút Lưu không được" (kèm ảnh nếu có) |
| Xem thử | "Mở cho tôi xem trang vừa sửa" |
| Báo tiến độ | "Cập nhật: xong phần giao diện, còn phần lọc" · "Cập nhật rằng tôi đang chờ Backend" |
| Gửi kiểm duyệt | "Kiểm tra và gửi công việc của tôi để review" |
| Sửa theo góp ý | "Reviewer yêu cầu sửa, xử lý giúp tôi" |
| Bàn giao | "Bàn giao việc #108 cho bạn Minh, ghi chú còn phần responsive" |

## 4. Claude sẽ hỏi bạn gì?
Chỉ những điều **thuộc về nghiệp vụ**: ai được dùng, quy tắc tính toán, chữ hiển thị, chọn giữa hai kiểu giao diện, hạn hoàn thành (khi bạn giao việc). Claude **không** hỏi bạn về tên nhánh, lệnh, công nghệ. Trước khi gửi kết quả lên GitHub, Claude tóm tắt và hỏi bạn một lần (trừ khi bạn đã nói "gửi").

## 5. Những điều Claude sẽ không làm (để bảo vệ dự án)
- Không tự đưa thay đổi vào bản chính (merge) — chỉ merge khi người được giao quyền (Technical Lead) nói rõ "đồng ý merge PR #…", và chỉ khi kiểm tra tự động đạt, đã được review, không xung đột. Không tự triển khai lên website thật.
- Không ghi đè việc bạn đang làm dở, không xóa thay đổi chưa lưu.
- Không nhận việc người khác đang làm; nếu trùng sẽ đề nghị bạn trao đổi.
- Việc nhạy cảm (hoa hồng, doanh thu, phân quyền, tích hợp Haravan/Zalo/Facebook/TikTok, xóa dữ liệu): bạn vẫn **đề xuất/tạo việc** được, nhưng Claude chỉ làm sau khi Technical Lead duyệt.
- Không đọc/lưu mật khẩu, khóa bí mật. Đừng dán mật khẩu vào chat hoặc issue.

## 6. Trạng thái công việc
**Backlog** ý tưởng/việc chưa có người làm · **Assigned** đã giao, chờ làm · **Reopened** được mở lại · **In Progress** đang làm · **Blocked** đang chờ việc/người khác · **In Review** đã gửi kiểm duyệt · **Changes Requested** cần sửa theo góp ý · **Approved** đã được duyệt · **Done** đã đưa vào bản chính và đạt yêu cầu · **Cancelled** không làm nữa.

## 7. Khi thấy thông báo lạ
| Thông báo | Nghĩa là | Làm gì |
|---|---|---|
| ⚠ DỮ LIỆU CŨ / không kết nối được GitHub | Mất mạng hoặc GitHub chậm | Vẫn làm tiếp được; giao/nhận việc sẽ đợi có mạng |
| Không đủ quyền | Tài khoản chưa được cấp quyền | Nhờ Technical Lead |
| Việc đang do @ai đó thực hiện | Người khác đã nhận | Hỏi họ trong issue hoặc nhờ người giao điều phối |
| Có thay đổi chưa lưu | Bạn đang làm dở việc khác | Nói "lưu việc đang làm" hoặc hỏi Claude nên làm gì |
| Cần Technical Lead duyệt | Việc rủi ro cao | Nhắn Technical Lead xem issue |
| [FUDII guard] … | Claude định làm thao tác bị cấm và đã bị chặn | Không cần làm gì; Claude sẽ chọn cách an toàn |

Khi Claude Code không mở, bạn vẫn nhận thông báo GitHub qua email/ứng dụng GitHub (cài trong GitHub → Settings → Notifications).
