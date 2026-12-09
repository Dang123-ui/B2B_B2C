# Design System (trích từ prototype)

Hiện có **hai bộ token** — chưa thống nhất. Khi sửa một file, dùng đúng bộ của file đó; việc hợp nhất là quyết định riêng (issue `type:question`).

## A. Website FUDII/FOOD2BIZ + trang tài khoản (`FOOD2BIZ_v17_Feedback_8-12.html`, `TaiKhoan_*.html`)
| Token | Giá trị | Dùng cho |
|---|---|---|
| `--navy` / `--bd` | `#0B2545` | nền đậm, tiêu đề |
| `--b` / `--b2` | `#123E73` / `#1F5A9E` | màu thương hiệu, nút |
| `--gold` / `--acc` | `#C9A24B` (`--gold2` `#F2D38A`, `--gold-grad`) | nhấn mạnh, CTA |
| `--ink` / `--text` / `--muted` | `#0B1B30` / `#1E2B3C` / `#5E6B7D` | chữ |
| `--bg` / `--card` / `--tint` / `--line` | `#FBFCFE` / `#fff` / `#EAF0F8` / `#DDE4EE` | nền, thẻ, viền |
| `--ok` / `--warn` / `--red` | `#1E8E5A` / `#B7791F` / `#D93C2B` | trạng thái |
| `--r` / `--r-s` | `18px` / `12px` | bo góc |
| `--sh` / `--sh-l` | bóng nhẹ / bóng lớn | thẻ, popup |
| `--fd` / `--fb` | `Playfair Display` / `Be Vietnam Pro` | font tiêu đề / nội dung |
| `--hdr` / `--w` | `72px` / `1240px` | chiều cao header, độ rộng nội dung |

Ghi chú từ CSS: "màu ngữ cảnh theo ngành ghi đè `--b*`, `--tint*`" — mỗi ngành có thể đổi màu nhấn qua các biến này.

## B. FUDII OS (`Management.html`)
| Token | Giá trị |
|---|---|
| `--navy` / `--navy2` | `#13204A` / `#1A3794` |
| `--blue` / `--blue2` | `#1E3FA8` / `#2B52D0` |
| `--yel` / `--yel2` | `#FFC93C` / `#FFE7A3` |
| `--cream` / `--wash` / `--line` | `#F7F9FD` / `#F3F6FC` / `#E3E7F2` |
| `--ink` / `--mut` | `#13204A` / `#55618C` |
| `--ok`/`--okbg`, `--warn`/`--warnbg`, `--bad`/`--badbg`, `--info`/`--infobg` | `#12A150`/`#E5F6EC`, `#C98200`/`#FFF4D6`, `#D23B3B`/`#FDEAEA`, `#1E3FA8`/`#E8EEFC` |
| `--r` | `14px` |
| Font | `Be Vietnam Pro`, fallback system-ui (offline, không tải font ngoài) |

Bố cục: sidebar 252px nền `--navy`, thanh điều hướng dưới (`BNAV`) trên mobile.

## Quy tắc khi sửa giao diện
1. Dùng biến CSS có sẵn; không thêm mã màu mới nếu biến tương đương đã có.
2. Tái sử dụng class/component sẵn có trong cùng file (tìm bằng Grep) trước khi viết mới.
3. Mỗi màn hình có đủ trạng thái: đang tải, trống, lỗi, thành công.
4. Responsive: kiểm tra ≤ 390px (mobile) và ≥ 1280px (desktop).
5. Accessibility: tương phản chữ ≥ 4.5:1, phần tử bấm được dùng `button`/`a` hoặc `role` + `tabindex` + xử lý Enter/Space (như menu Management.html), ảnh có `alt`.
6. Không thêm tài nguyên tải từ Internet vào FUDII OS (đang thiết kế chạy offline).
