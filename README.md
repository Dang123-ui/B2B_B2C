# FUDII — Hướng dẫn sử dụng cho cả nhóm (kể cả Non-Tech)

**FUDII** là nền tảng hỗ trợ kinh doanh B2B/B2C cho doanh nghiệp, nhà cung cấp, cộng tác viên (CTV) và KOL/KOC. Hiện dự án đang có bộ **giao diện mẫu (HTML)** trong thư mục `b2b/` (thư mục `b2c/` đang chuẩn bị triển khai).

Cả nhóm cùng làm việc qua **GitHub** và **Claude Desktop**: bạn **không cần biết lập trình, không cần biết Git hay gõ dòng lệnh**. Bạn chỉ cần **copy-paste các câu mẫu (prompt) bằng tiếng Việt** có sẵn trong hướng dẫn này — Claude sẽ lo toàn bộ phần kỹ thuật (tạo nhánh riêng, lưu bài, đẩy lên GitHub, gửi kiểm duyệt) để cả nhóm phối hợp nhịp nhàng mà không làm hỏng bản chính.

---

## Mục lục nhanh
1. [Chọn cách sử dụng phù hợp với bạn](#1-chọn-cách-sử-dụng-phù-hợp-với-bạn)
2. [Bước bắt buộc: Tạo tài khoản GitHub & Bật thông báo](#2-bước-bắt-buộc-tạo-tài-khoản-github--bật-thông-báo)
3. [Cài đặt để bắt đầu làm việc (Cách A & Cách B)](#3-cài-đặt-để-bắt-đầu-làm-việc)
4. [Nhịp làm việc tự động mỗi ngày (07:30 – Trong ngày – 17:00)](#4-nhịp-làm-việc-tự-động-mỗi-ngày)
5. [Hướng dẫn chi tiết từng chức năng (kèm Prompt copy-paste sẵn)](#5-hướng-dẫn-chi-tiết-từng-chức-năng-kèm-prompt-copy-paste-sẵn)
6. [Ý nghĩa các trạng thái & Cam kết an toàn](#6-ý-nghĩa-các-trạng-thái--cam-kết-an-toàn)
7. [Gặp sự cố thường gặp](#7-gặp-sự-cố-thường-gặp)
8. [Cấu trúc thư mục trong dự án](#8-cấu-trúc-thư-mục-trong-dự-án)

---

## 1. Chọn cách sử dụng phù hợp với bạn

| Vai trò / Nhu cầu của bạn | Chọn cách | Thời gian thiết lập |
|---|---|---|
| Chỉ giao việc, báo lỗi, xem tiến độ, nhận bản tin 07:30 mỗi sáng | **Cách A: Chỉ dùng trình duyệt** | ~5 phút (không cài gì) |
| Trực tiếp nhận việc, sửa giao diện/nội dung, gửi kiểm duyệt cùng Claude | **Cách B: Dùng app Claude Desktop** | ~15 phút (làm 1 lần duy nhất) |

Cả hai cách đều cần làm **[Bước 2 bên dưới](#2-bước-bắt-buộc-tạo-tài-khoản-github--bật-thông-báo)** trước tiên.

---

## 2. Bước bắt buộc: Tạo tài khoản GitHub & Bật thông báo

> **Tại sao phải bật thông báo?** Hệ thống gửi bản tin 07:30 sáng và báo tin ngay lập tức khi có nhiệm vụ mới thông qua **GitHub → Email / App điện thoại / Quả chuông trên web**.

### 2.1. Tạo tài khoản & tham gia dự án
1. Mở <https://github.com/signup>, nhập email, mật khẩu và chọn **tên đăng nhập (username)** dễ nhớ (ví dụ: `lan-nguyen`).
2. Mở hộp thư email, nhập mã hoặc bấm link xác nhận GitHub gửi về.
3. Gửi **tên đăng nhập (username)** cho Technical Lead *(chỉ gửi username, **tuyệt đối không** gửi mật khẩu)*.
4. Chờ nhận email mời có dòng *"invited you to collaborate on Dang123-ui/B2B_B2C"* → bấm **View invitation** → bấm **Accept invitation**.
   - Nếu không thấy email, mở thẳng: <https://github.com/Dang123-ui/B2B_B2C/invitations>.

### 2.2. Bật nhận thông báo qua Email *(nên bật)*
1. Mở trang cài đặt thông báo: <https://github.com/settings/notifications>.
2. Ở mục **Default notifications email**, kiểm tra đúng email bạn hay dùng chưa.
3. Kéo xuống mục **Subscriptions** → tìm dòng **Participating, @mentions and custom** → bấm **Notify me…** → tích chọn cả **On GitHub** và **Email** → bấm **Save**.
4. *(Mẹo với Gmail)*: Thư sẽ đến từ `notifications@github.com`. Nếu lần đầu thư rơi vào mục *Quảng cáo / Cập nhật / Spam*, hãy kéo ra *Hộp thư chính* để không bị sót việc.

### 2.3. Bật thông báo trên App GitHub điện thoại *(khuyên dùng — báo ting ting như Zalo)*
1. Tải ứng dụng **GitHub** chính chủ trên **App Store** (iPhone) hoặc **CH Play** (Android).
2. Đăng nhập bằng tài khoản GitHub vừa tạo → bấm **Cho phép (Allow)** khi điện thoại hỏi quyền gửi thông báo.
3. Vào tab **Profile** (góc dưới phải) → biểu tượng **bánh răng Cài đặt** (góc trên phải) → **Notifications** → bật **Push Notifications** và tích **Participating and @mentions**, **Assigned**.

### 2.4. Xem thông báo trực tiếp trên web GitHub *(có sẵn)*
- Mở <https://github.com/notifications> (hoặc bấm biểu tượng **quả chuông / hộp thư** có chấm xanh ở góc trên bên phải trang GitHub).

---

## 3. Cài đặt để bắt đầu làm việc

### Cách A: Chỉ dùng trình duyệt (không cài gì)
- **Tạo việc, báo lỗi, nhờ hỗ trợ:** mở <https://github.com/Dang123-ui/B2B_B2C/issues/new/choose>, chọn đúng biểu mẫu (*Nhiệm vụ / chức năng*, *Báo lỗi*, *Nhờ hỗ trợ / hỏi đáp*) và điền theo hướng dẫn. Hệ thống tự gắn loại việc và trạng thái.
- **Xem việc được giao cho mình:** mở <https://github.com/Dang123-ui/B2B_B2C/issues?q=is%3Aopen+assignee%3A%40me>.
- **Đọc bản tin 07:30 mỗi sáng:** mở email, app GitHub điện thoại hoặc mục **"📬 Hộp thư FUDII — @tên-bạn"** trên GitHub. *(Mục này là hộp thư tự động, không đóng đi nhé).*
- **Trao đổi với đồng nghiệp:** bình luận trực tiếp trong nhiệm vụ, gõ `@` kèm tên đăng nhập để gọi đúng người.

> Cách A **không** tự sửa được giao diện/nội dung trang. Muốn làm việc đó cùng AI, dùng **Cách B** bên dưới.

---

### Cách B: Dùng ứng dụng Claude Desktop *(không cần cài VS Code, không cần mở PowerShell)*

#### Bước B1: Tải và đăng nhập Claude Desktop
1. Tải ứng dụng **Claude Desktop** về máy tính tại: <https://claude.ai/download>.
2. Cài đặt như ứng dụng bình thường (bấm *Next / Install* đến khi xong).
3. Mở **Claude Desktop** và đăng nhập bằng **tài khoản Claude do công ty cấp**.

#### Bước B2: Dán Prompt cài đặt tự động (1 lần duy nhất)
1. Trong cửa sổ **Claude Desktop**, chuyển sang tab **Code** và chọn chế độ **Local** *(chạy trên máy tính của bạn — **lưu ý không dán nhầm ở tab Chat thường**)*.
2. Chọn tạm một thư mục trên máy (ví dụ thư mục người dùng `C:\Users\<tên-máy>` trên Windows hoặc `/Users/<tên>` trên macOS).
3. **Copy nguyên đoạn Prompt bên dưới, dán vào khung chat của Claude và nhấn Enter:**

```text
Hãy cài đặt môi trường làm việc dự án FUDII cho máy tôi bằng tiếng Việt thật dễ hiểu (tôi không biết lập trình):
1. Kiểm tra và tự cài phần còn thiếu gồm: Git, GitHub CLI (gh) và Node.js LTS (dùng winget trên Windows hoặc brew trên macOS). Nếu cần làm mới biến môi trường PATH sau khi cài thì tự xử lý giúp tôi.
2. Hỏi tôi Họ tên hiển thị và Email tài khoản GitHub (không hỏi mật khẩu) để cấu hình danh tính Git.
3. Nếu tôi chưa đăng nhập GitHub, hãy mở giúp tôi cửa sổ đăng nhập `gh auth login --web --git-protocol https` (trên Windows mở cửa sổ PowerShell riêng để tôi dễ bấm Enter) rồi hướng dẫn tôi từng bước dán mã xác nhận lên trình duyệt.
4. Tải dự án Dang123-ui/B2B_B2C về thư mục `fudii` nằm trong thư mục người dùng của tôi (`~/fudii`).
5. Sau khi tải xong, chạy `node scripts/development/fcdf.mjs doctor` trong thư mục `fudii` để kiểm tra mọi thứ đã ổn chưa. Sau đó hỏi tôi có muốn bật tự động lưu công việc lúc 17:00 hằng ngày không (nếu tôi đồng ý thì chạy `node scripts/development/fcdf.mjs schedule install`).
6. Làm xong hết thì nhắc tôi thoát hẳn Claude Desktop, mở lại vào đúng thư mục `fudii` và kiểm tra hộp thư.
```

**Trong lúc Claude tự cài đặt, bạn chỉ cần làm theo các bảng hiện lên:**

| Màn hình hiện gì | Bạn bấm / nhập gì |
|---|---|
| Claude Desktop hỏi quyền chạy lệnh | Bấm **Allow (Cho phép)** |
| Windows hiện bảng hỏi quyền cài phần mềm | Bấm **Yes** |
| Claude hỏi *Họ tên hiển thị* & *Email GitHub* | Nhập họ tên thật (vd `Nguyễn Thị Lan`) và email đã đăng ký ở Bước 2.1 |
| Hiện mã 8 ký tự dạng `ABCD-1234` và *"Press Enter to open github.com…"* | Ghi nhớ/copy mã → nhấn **Enter** → trình duyệt mở ra → dán mã → bấm **Authorize** |
| Claude hỏi *"Bật tự động lưu công việc lúc 17:00 hằng ngày?"* | Nên trả lời **Có / Đồng ý** |

#### Bước B3: Thoát hẳn & Mở đúng thư mục dự án `fudii`
1. **Thoát hẳn ứng dụng Claude Desktop rồi mở lại** *(bước này bắt buộc để app nhận các công cụ vừa cài)*:
   - **Windows:** chuột phải vào biểu tượng Claude ở góc phải dưới thanh Taskbar (khay đồng hồ) → chọn **Quit**. *(Chỉ bấm dấu `X` cửa sổ có thể chưa thoát hẳn).*
   - **macOS:** nhấn `Cmd + Q`.
2. Mở lại **Claude Desktop** → chọn tab **Code** (chế độ **Local**) → chọn mở thư mục **`fudii`**:
   - **Windows:** `C:\Users\<tên-máy-của-bạn>\fudii`
   - **macOS:** `/Users/<tên-của-bạn>/fudii`
3. Nếu app hỏi *"Do you trust…?"* → chọn **Yes, I trust**. Nếu hỏi cài plugin dự án (`superpowers`, `frontend-design`) → chọn **Đồng ý**.
4. Dán thử câu sau để kiểm tra:

```text
Tôi có nhiệm vụ mới không?
```

Nếu thấy hiện bảng **"FUDII — HỘP THƯ CỦA @tên-bạn"** là bạn đã sẵn sàng 100%!

> **Dành cho thành viên kỹ thuật (tùy chọn):** Bạn vẫn có thể mở thư mục `fudii` bằng **VS Code + Extension Claude Code** hoặc chạy script cài đặt nhanh `scripts/development/bootstrap.ps1` (Windows) / `scripts/development/bootstrap.sh` (macOS) nếu thích.

---

## 4. Nhịp làm việc tự động mỗi ngày

- **07:30 sáng (không cần bật máy):** GitHub tự gửi bản tin cá nhân về Email / App GitHub điện thoại / Web gồm: việc của bạn hôm nay, việc quá hạn, việc hết bị chặn và PR đang chờ bạn xem.
- **Khi mở Claude Desktop (tab Code — Local, thư mục `fudii`):** Màn hình tự hiện hộp thư mới nhất và nhắc việc bạn đang làm dở từ lần trước. Claude **không bao giờ tự ý sửa code** khi bạn chưa yêu cầu.
- **Đang mở Claude làm việc:** Mỗi 30 phút hệ thống tự kiểm tra ngầm GitHub; nếu đồng nghiệp vừa giao việc mới hoặc bình luận, hệ thống sẽ báo ngay trong khung chat.
- **17:00 chiều (tự động sao lưu nếu đã bật lịch):** Dù bạn quên đẩy bài hoặc đã đóng Claude, máy vẫn tự đóng gói phần làm dở, lưu lên **nhánh riêng của bạn** trên GitHub dạng bản nháp `[WIP]` và ghi tiến độ vào nhiệm vụ. Không đụng bản chính `main`, không gửi review thay bạn. Nếu 17:00 máy tắt thì hôm sau bật máy lên sẽ tự chạy bù.

---

## 5. Hướng dẫn chi tiết từng chức năng (kèm Prompt copy-paste sẵn)

> **Cách dùng:** Luôn mở **Claude Desktop → tab Code (Local) → thư mục `fudii`**. Với các đoạn có chữ trong ngoặc vuông `[...]`, bạn thay bằng thông tin thực tế của mình rồi gửi.

---

### Chức năng 1: Xem trạng thái việc của mình & Hộp thư mới nhất
**Khi nào dùng:** Đầu giờ sáng, lúc muốn xem việc mình đang ở trạng thái nào, xem file đang làm dở trên máy, hoặc kiểm tra xem có ai vừa giao việc mới / nhắc tên mình / yêu cầu sửa bài không.

**Các bước thực hiện:**
1. Mở Claude Desktop (tab **Code — Local**) vào thư mục `fudii`.
2. Copy-paste câu phù hợp nhu cầu:

- Xem toàn bộ việc của bạn & hộp thư mới nhất trên GitHub:
```text
Hôm nay tôi cần làm những gì? Kiểm tra dữ liệu mới nhất giúp tôi.
```
- Xem chi tiết trạng thái, tiêu chí nghiệm thu và bình luận của riêng 1 nhiệm vụ:
```text
Xem chi tiết trạng thái nhiệm vụ #[số nhiệm vụ, vd: 2] giúp tôi.
```
- Xem trên máy mình đang ở nhánh nào, sửa dở những file nào, đã sẵn sàng gửi chưa:
```text
Kiểm tra trạng thái công việc đang làm dở trên máy tôi.
```

**Kết quả:** Claude liệt kê đầy đủ việc đang mở kèm trạng thái (`In Progress`, `In Review`, `Blocked`…), đánh dấu `[MỚI]`, hạn hoàn thành, PR chờ review/cần sửa, cảnh báo trùng trang với đồng nghiệp, hoặc danh sách file đang sửa dở trên máy.

---

### Chức năng 2: Xem tiến độ cả nhóm, từng người hoặc theo trang/module
**Khi nào dùng:** Muốn biết đồng nghiệp đang làm gì, hoặc kiểm tra xem có ai đang sửa cùng màn hình trước khi mình đụng vào không.

**Các bước thực hiện:** Copy-paste câu phù hợp nhu cầu:

- Xem toàn bộ nhóm:
```text
Hôm nay mọi người đang làm gì?
```
- Xem riêng một đồng nghiệp:
```text
[Tên đồng nghiệp, vd: Minh] đang làm chức năng nào?
```
- Kiểm tra ai đang sửa cùng một trang/mảng:
```text
Có ai đang sửa [tên màn hình/mảng, vd: trang tài khoản / landing page / trang quản trị] không?
```
- Xem báo cáo tổng hợp ngày hoặc tuần (kèm danh sách ai đã/chưa đồng bộ 17:00):
```text
Báo cáo tiến độ hôm nay và kiểm tra xem ai chưa đồng bộ công việc?
```
```text
Báo cáo tiến độ 7 ngày qua giúp tôi.
```

---

### Chức năng 3: Giao việc cho đồng nghiệp (hoặc tự tạo việc mới)
**Khi nào dùng:** Bạn cần giao nhiệm vụ cho ai đó trong team (bất kể Tech hay Non-Tech), hoặc nhờ nhóm khác hỗ trợ.

**Các bước thực hiện:**
1. Xác định 3 ý: **Giao cho ai**, **Làm việc gì** (mô tả càng rõ càng tốt), và **Hạn hoàn thành** (nếu cần).
2. Copy-paste prompt dưới và điền vào phần trong ngoặc:

```text
Giao cho [Tên đồng nghiệp, vd: Lan] việc: [mô tả việc cần làm, vd: thiết kế lại phần đầu trang tài khoản quán café cho gọn hơn], hoàn thành vào [ngày/thứ, vd: thứ Hai tuần sau], mức ưu tiên [cao / trung bình / thấp].
```
*(Nếu không cần đặt deadline, cứ bỏ phần "hoàn thành vào..." đi — Claude sẽ không tự đặt hạn bừa).*

3. Nếu Claude hỏi xác nhận khi có 2 người trùng tên hoặc đã có nhiệm vụ tương tự trên GitHub → trả lời lựa chọn của bạn.

**Kết quả:** Claude tự tạo Issue chuẩn có *Tiêu chí nghiệm thu*, gắn đúng người nhận (GitHub lập tức báo qua Email & App điện thoại cho người đó) và gửi lại bạn **số nhiệm vụ + đường link**.

---

### Chức năng 4: Nhận việc để bắt đầu làm *(tự tạo nhánh riêng, chống làm trùng)*
**Khi nào dùng:** Khi bạn chuẩn bị bắt tay làm một nhiệm vụ đã có số (ví dụ `#12`) trong hộp thư.

**Các bước thực hiện:**
1. Xem số nhiệm vụ trong hộp thư (ví dụ `#12`).
2. Copy-paste:

```text
Bắt đầu nhiệm vụ #[số nhiệm vụ, vd: 12] giúp tôi.
```

3. Đọc phản hồi của Claude:
   - Nếu có người khác đang làm rồi, hoặc việc thuộc nhóm **rủi ro cao** chưa được Technical Lead duyệt → Claude sẽ dừng và giải thích bằng tiếng Việt.
   - Nếu ổn → Claude tự tạo **nhánh riêng** cho bạn (không đụng bản chính `main`), chuyển trạng thái nhiệm vụ sang **Đang làm (`In Progress`)** và sẵn sàng chờ bạn yêu cầu bước tiếp theo.

---

### Chức năng 5: Chỉnh sửa giao diện (theo mô tả hoặc ảnh mẫu)
**Khi nào dùng:** Bạn muốn sửa chữ, đổi màu, sắp xếp lại bố cục hoặc làm trang web giống một ảnh thiết kế mẫu.

**Các bước thực hiện:**
1. Nếu chưa nhận việc, hãy làm **Chức năng 4** trước (hoặc nói luôn việc cần sửa, Claude sẽ tự tạo nhiệm vụ + nhánh riêng giúp bạn).
2. *(Nếu có ảnh mẫu)* Kéo thả hoặc dán ảnh trực tiếp vào khung chat Claude.
3. Copy-paste:

- Sửa chữ / màu / chi tiết nhỏ:
```text
Trên trang [tên trang, vd: tài khoản quán café], hãy đổi [mô tả chỗ cần sửa, vd: chữ nút "Báo giá" thành "Nhận báo giá ngay" và làm chữ đậm hơn].
```
- Sửa theo ảnh mẫu:
```text
Chỉnh phần [tên khu vực, vd: đầu trang / bảng giá] của trang [tên trang, vd: tài khoản siêu thị mini] giống hình tôi vừa gửi.
```
4. Xem thử trang vừa sửa (**Chức năng 8**). Chưa ưng chỗ nào cứ nhắn sửa tiếp — Claude sẽ sửa trên **cùng nhánh đó**:
```text
Nút này màu hơi chói và chữ hơi nhỏ, chỉnh dịu lại theo màu chủ đạo của trang và tăng cỡ chữ giúp tôi.
```

---

### Chức năng 6: Yêu cầu làm chức năng mới
**Khi nào dùng:** Bạn muốn thêm một tính năng mới hoàn chỉnh (ví dụ: thêm bộ lọc sản phẩm, thêm form đăng ký, thêm bảng thống kê...).

**Các bước thực hiện:**
1. Copy-paste prompt mô tả nhu cầu bằng tiếng Việt thường:

```text
Tôi muốn thêm chức năng [mô tả chức năng, vd: bộ lọc sản phẩm theo khoảng giá và nhóm hàng] vào trang [tên trang, vd: quản trị sản phẩm]. Hãy phân tích giúp tôi và hỏi lại nếu còn thiếu thông tin nghiệp vụ.
```

2. Claude sẽ phân tích yêu cầu thành mục tiêu, các bước tương tác, tiêu chí nghiệm thu và **chỉ hỏi lại các câu hỏi nghiệp vụ** (ai dùng, hiển thị gì, quy tắc ra sao — không hỏi chuyện kỹ thuật).
3. Bạn trả lời các câu hỏi nghiệp vụ đó → duyệt kế hoạch ngắn → Claude bắt tay triển khai và tự kiểm thử.

> **Lưu ý:** Nếu chức năng chạm mảng **rủi ro cao** (hoa hồng, doanh thu, phân quyền, tích hợp Haravan/Zalo/Facebook/TikTok, xóa dữ liệu), Claude sẽ tạo đề xuất lên GitHub và **chờ Technical Lead gắn duyệt** trước khi triển khai.

---

### Chức năng 7: Báo lỗi & Nhờ AI tìm sửa
**Khi nào dùng:** Bạn bấm thử trang web thấy nút không chạy, hiển thị lệch, mất chữ hoặc ra số liệu sai.

**Các bước thực hiện:**
1. *(Nếu có)* Chụp ảnh màn hình chỗ bị lỗi và dán vào khung chat.
2. Copy-paste:

```text
Trang [tên trang, vd: tài khoản quán café] đang bị lỗi: [mô tả bạn đã bấm gì và nó bị sao, vd: bấm nút Lưu nhưng không có phản ứng gì]. Hãy kiểm tra nguyên nhân và sửa giúp tôi.
```

3. Sau khi Claude sửa xong, làm **Chức năng 8** để tự bấm thử lại xem đã hết lỗi chưa.

---

### Chức năng 8: Xem thử trang vừa sửa trên trình duyệt
**Khi nào dùng:** Sau mỗi lần Claude sửa giao diện hoặc sửa lỗi, bạn muốn mở lên xem tận mắt trước khi gửi duyệt.

**Các bước thực hiện:** Copy-paste:

```text
Mở cho tôi xem trang vừa sửa trên trình duyệt.
```

**Kết quả:** Trình duyệt trên máy bạn (Chrome/Edge/Safari) sẽ tự mở đúng file trang web vừa sửa để bạn kiểm tra.

---

### Chức năng 9: Báo tiến độ & Hỏi đồng đội ngay trong nhiệm vụ
**Khi nào dùng:** Bạn muốn cập nhật tiến độ để cả nhóm và Technical Lead nắm được, hoặc muốn hỏi đồng nghiệp một chi tiết liên quan đến việc đang làm.

**Các bước thực hiện:** Copy-paste mẫu tương ứng:

- Cập nhật tiến độ:
```text
Cập nhật tiến độ cho nhiệm vụ #[số nhiệm vụ]: [nội dung, vd: đã xong phần giao diện máy tính, đang chỉnh lại cho gọn trên điện thoại].
```
- Hỏi đồng nghiệp ngay trong nhiệm vụ:
```text
Hỏi [Tên đồng nghiệp, vd: Lan] trong nhiệm vụ #[số nhiệm vụ] giúp tôi: [câu hỏi, vd: bộ lọc khách hàng cần giữ những cột nào?].
```

**Kết quả:** Claude ghi bình luận trực tiếp vào đúng nhiệm vụ trên GitHub và tag đúng người cần hỏi (người đó sẽ nhận thông báo qua Email/App điện thoại).

---

### Chức năng 10: Báo bị kẹt & Nhờ nhóm khác làm phần phụ thuộc
**Khi nào dùng:** Bạn đang làm việc `#12` nhưng bị kẹt vì cần Backend tạo API hoặc cần người khác chốt dữ liệu trước.

**Các bước thực hiện:**
1. Copy-paste:

```text
Nhờ [Tên hoặc vai trò, vd: người phụ trách Backend] hỗ trợ: [mô tả thứ bạn cần, vd: bổ sung API thống kê doanh thu theo tháng để tôi ghép vào dashboard]. Đồng thời liên kết phụ thuộc để nhiệm vụ #[số việc của bạn] chờ việc đó xong và chuyển sang trạng thái đang bị chặn.
```

2. Claude sẽ tự tạo việc cho người kia, nối quan hệ phụ thuộc (`blocked-by`) trên GitHub và đổi việc của bạn sang **Bị chặn (`Blocked`)**.
3. **Tự động báo lại:** Ngay khi đồng nghiệp làm xong và đóng việc kia, GitHub sẽ tự bình luận nhắc tên bạn *"có thể tiếp tục"*.

---

### Chức năng 11: Bàn giao việc cho người khác
**Khi nào dùng:** Bạn làm xong phần của mình (hoặc bận việc đột xuất) và muốn chuyển tiếp nhiệm vụ cho đồng nghiệp làm tiếp.

**Các bước thực hiện:**
1. Copy-paste:

```text
Bàn giao nhiệm vụ #[số nhiệm vụ] cho [Tên đồng nghiệp, vd: Minh], ghi chú: [đã làm xong phần nào, còn phần nào cần làm tiếp].
```

2. Nếu trên máy bạn vẫn còn phần sửa dở chưa đẩy lên GitHub, Claude sẽ nhắc lưu lên trước để đồng nghiệp nhận đủ bài, rồi mới chuyển người phụ trách và ghi rõ biên bản bàn giao.

---

### Chức năng 12: Tự lưu công việc lên GitHub & Quản lý lịch tự động 17:00
**Khi nào dùng:** Bạn muốn lưu ngay phần làm dở lên nhánh riêng trên GitHub (không đợi 17:00), hoặc muốn kiểm tra/tắt/bật lại lịch tự động 17:00.

**Các bước thực hiện:** Copy-paste câu tương ứng:

- Lưu ngay phần đang làm dở lên nhánh riêng của bạn:
```text
Đồng bộ công việc của tôi lên GitHub ngay bây giờ.
```
- Kiểm tra lịch tự động 17:00 có đang hoạt động không:
```text
Lịch đồng bộ tự động 17:00 trên máy tôi có đang chạy không?
```
- Cài / tạm tắt / bật lại / gỡ bỏ lịch 17:00:
```text
Cài lịch đồng bộ tự động 17:00 giúp tôi.
```
```text
Tạm tắt đồng bộ tự động 17:00.
```
```text
Bật lại đồng bộ tự động 17:00.
```
```text
Gỡ hẳn lịch đồng bộ tự động 17:00.
```

---

### Chức năng 13: Kiểm tra & Gửi công việc để kiểm duyệt (Tạo Pull Request)
**Khi nào dùng:** Bạn đã xem thử trang web, ưng ý hoàn toàn và muốn gửi lên cho Technical Lead / người phụ trách duyệt để đưa vào bản chính.

**Các bước thực hiện:**
1. Copy-paste:

```text
Kiểm tra toàn bộ phần tôi vừa làm và gửi công việc của tôi lên GitHub để review.
```

2. Claude sẽ tự làm hết các bước kỹ thuật mà bạn không cần đụng tay:
   - Quét lỗi, kiểm tra xung đột, quét mật khẩu lỡ dính (`precheck`) và chạy kiểm thử.
   - Tóm tắt lại những gì đã thay đổi cho bạn xem qua.
   - Tự lưu (commit) đúng các file thuộc nhiệm vụ, đẩy (push) lên nhánh riêng và mở **Pull Request** (tự gắn người duyệt).
   - Tự chuyển trạng thái nhiệm vụ sang **Chờ duyệt (`In Review`)** và trả bạn link PR.

---

### Chức năng 14: Xử lý khi người duyệt (Reviewer) yêu cầu sửa
**Khi nào dùng:** Hộp thư báo *"PR của bạn cần chỉnh sửa"* (hoặc nhận email GitHub có góp ý của reviewer).

**Các bước thực hiện:**
1. Copy-paste:

```text
Reviewer yêu cầu sửa cho PR #[số PR], đọc góp ý và xử lý giúp tôi.
```
*(Nếu không nhớ số PR, chỉ cần gõ: `Reviewer yêu cầu sửa, kiểm tra và xử lý giúp tôi.`)*

2. Claude sẽ đọc toàn bộ nhận xét trên GitHub, **dịch sang tiếng Việt dễ hiểu** cho bạn, sửa trực tiếp trên **cùng nhánh cũ** (không mở PR mới), đẩy bản sửa lên, trả lời từng góp ý và mời reviewer xem lại.

---

### Chức năng 15: Báo xong việc không phải code / Hủy nhiệm vụ
**Khi nào dùng:** Nhiệm vụ không có thay đổi file trên repo (ví dụ: đã khảo sát khách hàng, đã gửi báo giá) hoặc kế hoạch đổi nên hủy việc.

**Các bước thực hiện:**
- Hoàn thành việc không phải code:
```text
Nhiệm vụ #[số nhiệm vụ] (việc không phải code) đã xong, ghi nhận kết quả là: [bằng chứng / kết quả đã làm].
```
*(Lưu ý: Với việc có sửa giao diện/code, bạn **không** tự báo xong bằng cách này — việc chỉ tự thành **Done** khi PR được duyệt và gộp vào bản chính).*

- Hủy nhiệm vụ:
```text
Hủy nhiệm vụ #[số nhiệm vụ], lý do: [ghi rõ lý do hủy].
```

---

### Chức năng 16: Sửa lỗi môi trường khi Claude báo lỗi kết nối
**Khi nào dùng:** Claude báo *"Chưa đăng nhập GitHub"*, *"Không kết nối được"*, hoặc thiếu công cụ.

**Các bước thực hiện:** Copy-paste:

```text
Kiểm tra và sửa giúp tôi các lỗi cài đặt môi trường.
```

---

### Chức năng 17: Dành riêng cho Technical Lead / Người có quyền duyệt & gộp (Merge)

#### 17.1. Nhờ AI kiểm tra (Review) PR của thành viên
```text
Review PR #[số PR] giúp tôi và báo cáo lại bằng tiếng Việt những điểm cần lưu ý.
```

#### 17.2. Chốt đồng ý gộp (Merge) PR vào bản chính `main`
1. Sau khi bạn kiểm tra xong và hoàn toàn đồng ý đưa thay đổi vào bản chính, hãy gõ **câu khẳng định rõ ràng (không có dấu hỏi `?`)**:

```text
Tôi đồng ý, merge PR #[số PR] đi.
```
*(Hoặc nếu Claude vừa trình bày xong tóm tắt PR và hỏi bạn có đồng ý không, bạn chỉ cần gõ ngắn gọn: `Đồng ý` hoặc `Merge đi`).*

2. Hệ thống tự xác minh bạn đúng là người có thẩm quyền, kiểm tra tự động (CI) đã đạt, không xung đột, khớp đúng bản vừa duyệt rồi tự gộp vào `main` và đóng nhiệm vụ thành **Done**.

> **Lưu ý:** Những câu dạng hỏi như *"Merge PR #5 được không?"* hoặc phủ định như *"Khoan merge PR #5"* sẽ **không** được tính là lệnh duyệt (cơ chế chống duyệt nhầm). Phiếu duyệt có hiệu lực 30 phút và chỉ dùng 1 lần.

#### 17.3. Thêm thành viên mới vào hệ thống
1. Trên web GitHub, vào **Settings → Collaborators → Add people**, mời username của thành viên mới với quyền **Write** (hoặc **Triage** nếu họ chỉ giao việc bằng trình duyệt).
2. Vào Claude Desktop copy-paste:

```text
Thêm thành viên mới vào hệ thống: username [github-username], tên hiển thị [Họ tên], vai trò [ba / designer / frontend / backend / member], phụ trách mảng [landing / account-dashboards / management-os / docs]. Cập nhật team.json, CODEOWNERS và tạo PR giúp tôi.
```

*(Chi tiết quản trị chuyên sâu như bật bảo vệ nhánh `main`, nâng `minApprovals` khi nhóm ≥ 2 người, cài nhãn: xem [docs/development/TECH_LEAD_GUIDE.md](docs/development/TECH_LEAD_GUIDE.md)).*

---

## 6. Ý nghĩa các trạng thái & Cam kết an toàn

### 10 trạng thái công việc bạn sẽ gặp
| Trạng thái | Nghĩa dễ hiểu |
|---|---|
| **Backlog** | Ý tưởng / việc mới tạo, chưa giao ai |
| **Assigned** | Đã giao cho bạn, chờ bạn bấm bắt đầu |
| **Reopened** | Việc từng đóng nhưng được mở lại để làm tiếp |
| **In Progress** | Bạn đang thực hiện |
| **Blocked** | Đang bị kẹt, chờ việc hoặc người khác xong trước |
| **In Review** | Bạn đã gửi duyệt, đang chờ người kiểm tra |
| **Changes Requested** | Người duyệt có góp ý, cần bạn sửa thêm |
| **Approved** | Người duyệt đã đồng ý, chờ đưa vào bản chính |
| **Done** | Đã gộp vào bản chính và hoàn tất |
| **Cancelled** | Hủy, không làm nữa |

### 5 cam kết an toàn để người Non-Tech yên tâm dùng
1. **Không bao giờ làm hỏng bản chính (`main`):** Mọi chỉnh sửa luôn đi trên nhánh riêng; không ai (kể cả AI) được phép tự đẩy đè lên bản chính.
2. **Không bao giờ mất bài đang làm dở:** Hệ thống chặn chuyển việc khi bạn còn file chưa lưu, và tự sao lưu hộ lúc 17:00 mỗi ngày.
3. **Không đè lên việc của đồng nghiệp:** Hệ thống từ chối nhận việc đang có người làm và cảnh báo ngay nếu hai người sửa trùng trang.
4. **Chặn lộ mật khẩu:** Trước mỗi lần lưu/đẩy lên GitHub, hệ thống tự quét và chặn nếu phát hiện mật khẩu/khóa bí mật.
5. **Khóa chặt vùng nhạy cảm:** Hoa hồng, doanh thu, phân quyền, tích hợp Haravan/MXH luôn cần Technical Lead duyệt phạm vi trước khi làm.

Xem thêm sổ tay rút gọn tại [docs/development/NON_TECH_GUIDE.md](docs/development/NON_TECH_GUIDE.md).

---

## 7. Gặp sự cố thường gặp

| Bạn thấy thông báo | Nguyên nhân | Cách xử lý |
|---|---|---|
| *"Chưa cài GitHub CLI (gh)"* dù vừa cài xong | Chưa thoát hẳn Claude Desktop sau khi cài | Chuột phải biểu tượng Claude ở khay đồng hồ (góc phải dưới Windows) → **Quit** (macOS: `Cmd + Q`) rồi mở lại. Vẫn bị thì khởi động lại máy. |
| Mở Claude nhưng không thấy hộp thư FUDII | Đang đứng ở tab **Chat** thường, hoặc mở nhầm thư mục khác `fudii`, hoặc chưa bấm *Trust* | Chuyển sang tab **Code (Local)** → mở đúng thư mục `fudii` → bấm **Yes, I trust**. |
| Không thấy email bản tin 07:30 hoặc email việc mới | Chưa bật nhận Email ở GitHub, hoặc mail rơi vào mục Quảng cáo/Spam | Làm lại [Mục 2.2](#22-bật-nhận-thông-báo-qua-email-nên-bật) và kiểm tra thư từ `notifications@github.com` trong Gmail. |
| *"Không đủ quyền"* / không gửi được lên GitHub | Chưa chấp nhận lời mời vào repo hoặc thiếu quyền ghi | Mở <https://github.com/Dang123-ui/B2B_B2C/invitations> để chấp nhận lời mời, hoặc nhắn Technical Lead cấp quyền **Write**. |
| *"Chưa đăng nhập GitHub"* | Phiên đăng nhập hết hạn | Dán prompt: `Kiểm tra và sửa giúp tôi các lỗi cài đặt môi trường.` |
| `⚠ DỮ LIỆU CŨ` | Mất mạng hoặc GitHub đang chậm | Bạn vẫn sửa bài bình thường; việc giao/nhận/gửi duyệt sẽ thực hiện khi có mạng lại. |
| `[FUDII guard] …` | Hệ thống vừa chặn một thao tác không an toàn | Không cần lo lắng — Claude sẽ tự chuyển sang cách làm an toàn hơn. |
| `winget is not recognized` (Windows) | Máy thiếu công cụ cài ứng dụng của Microsoft | Mở **Microsoft Store**, tìm và cài **App Installer**, rồi dán lại Prompt ở Bước B2. |

---

## 8. Cấu trúc thư mục trong dự án

| Thư mục | Nội dung |
|---|---|
| `b2b/` | **Hệ thống FUDII B2B (khung MVP chạy được)**: Web B2B (Landing + Business Portal theo 12 nhóm khách hàng), Web quản trị, Web Affiliate (KOL/KOC/CTV), backend dùng chung — cách chạy: [b2b/README.md](b2b/README.md). Kèm các file giao diện mẫu HTML để tham khảo: website (`Langding_page*.html`), 12 trang tài khoản (`TaiKhoan_*.html`), quản trị & CTV (`Management.html`) |
| `b2c/` | Khu vực dành cho sản phẩm B2C (chưa có nội dung) |
| `docs/development/` | Tài liệu dự án: [hướng dẫn Non-Tech](docs/development/NON_TECH_GUIDE.md), [hướng dẫn Technical Lead](docs/development/TECH_LEAD_GUIDE.md), [kiến trúc](docs/development/ARCHITECTURE_MAP.md), [nghiệp vụ](docs/development/BUSINESS_CONTEXT.md), [thiết kế](docs/development/DESIGN_SYSTEM.md), [quy tắc phát triển](docs/development/DEVELOPMENT_RULES.md), [quy trình cộng tác](docs/development/COLLABORATION_WORKFLOW.md), [bảo mật](docs/development/SECURITY_POLICY.md) |
| `.claude/`, `.github/`, `scripts/development/` | Bộ công cụ cộng tác tự động FCDF: hướng dẫn cho Claude, kiểm tra tự động, bản tin 07:30, tự lưu 17:00 |
