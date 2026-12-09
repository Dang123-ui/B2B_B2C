# Quy tắc bắt buộc cho cả 3 Coding Agent

## 1. Trước mỗi issue
- Đọc AGENTS.md / CLAUDE.md / skill hiện hữu, tài liệu liên quan, issue/PR đang mở và trạng thái main. Kiểm tra `git status`, `git log`, `git diff`, base SHA. Không reset hoặc xóa công việc của người khác.
- Kiểm kê file thực tế và ownership; đưa mapping đường dẫn đề xuất → đường dẫn repo vào issue. Nếu có chồng lấn, dừng **phần chồng lấn**, báo chủ repo và làm phần độc lập. Không dừng toàn bộ wave vì một blocker.
- Mỗi issue chỉ một deliverable review được; xác định file allowlist, dependency, acceptance criteria, test và migration risk. Sử dụng branch/worktree riêng; không dùng chung working directory, database dev, port hoặc volume Docker.
- Tận dụng Foundation/CI/skills đã tồn tại; không tự đổi framework, package manager, DB naming, auth, API version hay cấu trúc folder. Không tạo folder/module rỗng.

## 2. Quy tắc thiết kế
- Database-first, contract-first, modular monolith, một backend và 3 app hiện hữu; không dựng checkout/payment engine, không đưa Ecomobi, Kubernetes, Kafka hay vector DB riêng vào MVP.
- PostgreSQL là nguồn sự thật cho dữ liệu FOOD2BIZ sở hữu; Haravan là nguồn bên ngoài theo field ownership. Public API chỉ trả dữ liệu published được phép công khai, **không giá sỉ**, kể cả JSON-LD, sitemap, SSE, WebMCP, AI public. Không giả giá/tồn kho/doanh số.
- Frontend gọi shared API client. AI gọi service/tool có quyền, không query SQL/URL tùy ý, không tự publish, gửi thông tin, chi tiền hoặc đặt hàng. Giá đầu vào do khách nhập cho calculator phải được phân biệt với giá chính thức.
- Mọi thay đổi schema/API/event thuộc Agent A; thay đổi shared package/lockfile theo giao thức trong PARALLEL_PLAN. Không sửa phần của Agent khác để "fix nhanh".
- No breaking change khi chưa có ADR, kế hoạch tương thích và chủ repo duyệt. Không xóa route, test, kiểm tra SEO hoặc security để pass CI.
- Không thêm production mock/fallback giả thành công; fixture chỉ trong tests/dev preview có nhãn rõ. Khi chưa cấu hình provider, trả trạng thái lỗi/disabled rõ ràng.

## 3. Git và phối hợp
- Branch `feat/<issue>-<short-name>`; PR nhỏ, không force push nhánh người khác, không merge main tự động. Không rebase khi còn thay đổi chưa commit; phối hợp trước khi cập nhật branch có nhiều người.
- Mỗi Agent ghi status lên GitHub Issue của mình: base SHA, scope, file sở hữu, dependency, kết quả test, blockers, next handoff. Gắn issue phụ thuộc và mention chủ nhiệm liên quan; không giả định Agent tự nhìn được thông báo.
- Khi cần thay contract, gửi change request kèm schema diff, consumer impact và test. A tạo PR riêng; B/C chỉ bắt đầu consumer sau contract freeze merge.
- PR description: mục tiêu, thay đổi, out-of-scope, danh sách file, migration/rollback, security/privacy, test command + output thật, screenshot nếu UI, handoff và issue tiếp theo. Không dán secret/PII.
- Nếu conflict thật: người sở hữu file quyết định nội dung, Agent còn lại rebase sau khi PR owner merge. Không chọn ours/theirs toàn bộ một cách máy móc.

## 4. Definition of Done chung
- Đúng scope; lint/typecheck/unit/integration phù hợp; migration test nếu schema đổi; negative authorization và no-price test nếu dữ liệu public; e2e cho vertical slice. Báo rõ NOT RUN và lý do.
- Không secret, dữ liệu cá nhân hoặc mock giả trong production; không có lỗi high/critical chưa được xử lý/được chủ repo chấp nhận rõ.
- Docs, API/event schemas, migration, generated client đồng bộ theo ownership. CI pass trên base mới; reviewer khác Agent và chủ repo duyệt.
- Chỉ đóng issue sau merge. Sau merge tạo issue/branch mới từ main, không tái sử dụng nhánh cũ cho chức năng mới.

## 5. Quy tắc giải quyết bất đồng
Ưu tiên quyết định nghiệp vụ mới được chủ dự án xác nhận > ADR và contract đã duyệt > quy chuẩn hiện hữu > prototype tham chiếu. Nếu mâu thuẫn, ghi issue/ADR; không tự chọn. Các tài liệu kit là đề xuất cho tới khi được duyệt. Không phát tán file HTML chứa dữ liệu/ảnh khi chưa xác nhận quyền sử dụng.
