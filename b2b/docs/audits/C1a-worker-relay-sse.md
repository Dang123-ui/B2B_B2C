# C1a · Worker Relay, Outbox, Redis và proxy SSE

**[Issue #25](https://github.com/Dang123-ui/B2B_B2C/issues/25) · Agent C · W1 · 14/12/2026 · IN PROGRESS**

**Kết luận cho người review.** Worker đã chuyển được tín hiệu qua Celery, hai tiến trình relay vẫn xử lý sự kiện khi purge bị chậm, và cả ba cổng NGINX chuyển được nhịp SSE tới client trước khi kết nối đóng. Có thể review phần độc lập trên nhánh #25. **Chưa đủ điều kiện bật luồng xuất bản thật.** Các cổng Core và nguồn SSE trong bài kiểm thử do fixture cung cấp. Khi A1a và A1b tích hợp xong, cần chạy lại với giao dịch xuất bản thật.

| Mốc | Giá trị |
| --- | --- |
| Nhánh riêng | `feature/25-agent-c-c1a-worker-relay-purge-runtime-s` |
| Base main sau W0 | `89de9c5ad8e8639697cb71205d5343c97a1c1398` |
| Code được kiểm chứng | [a2d1ab95620d364b898a3a58d333ac39fc8f37b5 · 7 file](https://github.com/Dang123-ui/B2B_B2C/commit/a2d1ab95620d364b898a3a58d333ac39fc8f37b5) · [Kết quả trên Issue #25](https://github.com/Dang123-ui/B2B_B2C/issues/25#issuecomment-7690013487) |
| Nguồn thiết kế | [A0 §7.3, §8.7 và §12](A-data-api.md) · [B0 §5.3–5.5](B-ui-seo.md) · [C0 của #15, §5–6](C-platform-security-ai.md) |
| Phạm vi | `risk:high` đã có `scope:approved`. Chỉ push nhánh #25 theo yêu cầu owner. Chưa tạo PR, chưa merge. |

## 1. Phần đã thay đổi

| File | Thay đổi và cách kiểm tra |
| --- | --- |
| [celery_app.py](../../backend/app/worker/celery_app.py) | Tách đường gửi task sang hai queue `relay` và `revalidate`. Đặt `worker_prefetch_multiplier=1` cho ứng dụng Celery. Giữ lịch heartbeat hiện có. |
| [tasks.py](../../backend/app/worker/tasks.py) | `register_outbox` nhận hàm xử lý từ A. `OutboxPoller` chạy tuần tự và gộp tín hiệu. Worker chuyên trách từ chối khởi động nếu thiếu hàm tương ứng, nhận lẫn nhiều queue hoặc dùng sai cấu hình process. |
| [nginx.conf](../../infra/nginx.conf) | Áp dụng cùng chính sách SSE và chặn đường nội bộ trên 8080, 8081, 8082. Access log chỉ ghi cổng, mã HTTP và thời gian xử lý. |
| [test_worker_relay.py](../../backend/tests/test_worker_relay.py) | 10 ca pytest cho cấu hình, giới hạn lô, gộp tín hiệu, lỗi, đánh thức và dừng luồng. |
| [compose.yaml của bộ test](../../infra/tests/compose.yaml) | Mạng Docker nội bộ, PostgreSQL 17 và Redis 7.4 dùng tmpfs, hai relay, một worker revalidate, NGINX và dịch vụ thử. Không mở cổng host. |
| [c1a_probe.py](../../infra/tests/c1a_probe.py) | Dùng bảng `probe` và Redis Stream riêng để tạo tình huống gửi trùng, ACK muộn, lỗi đích ghi và purge treo. HTTP server thử kiểm tra đường truyền SSE. |
| [smoke.py](../../infra/tests/smoke.py) | Tạo project Compose tên ngẫu nhiên từ cấu hình dev, bỏ cổng host, kiểm tra ba web, Catalog, worker và khôi phục sang DB mới, rồi dọn project thử. |

Không thay đổi schema, migration, API, client, Next handler, dependency, CI hoặc [Compose mặc định](../../compose.yaml). Stack mặc định vẫn chạy worker cũ. Bài thử độc lập mới bật hai queue chuyên trách.

## 2. Luồng xử lý và ranh giới A/B/C

1. **A ghi dữ liệu.** Theo hợp đồng, Core ghi publication và outbox trong một transaction PostgreSQL. Nếu có đích xóa cache thì Core tạo thêm `cache_revalidations`. A chỉ gửi tín hiệu sau commit. C không ghi trực tiếp bảng nghiệp vụ của A.
2. **C đánh thức worker.** `relay_outbox(limit=10)` và `revalidate_outbox(limit=10)` nhận số nguyên 1–10. Mỗi process chỉ giữ một tín hiệu chờ trong bộ nhớ. Hoàn tất task báo thức chưa xác nhận đã gửi sự kiện. Nếu mất tín hiệu, worker rảnh sẽ quét lại sau 100–250 ms. Có việc thì lấy lô tiếp theo ngay.
3. **Core xác nhận giao.** C gọi một trong hai hàm `relay_once` hoặc `revalidate_once`. Core trả số `claimed`, `delivered`, `failed`. Core chịu trách nhiệm giữ lease, kiểm token của lượt nhận và chỉ ghi ACK stream sau XADD thành công. Purge chạy riêng. Khi hàm ném lỗi, vòng lặp C chờ 1 giây và quét lại. Core quyết định sự kiện nào đủ điều kiện thử lại.
4. **B nhận thông báo.** NGINX chuyển `GET /api/v1/events/public` qua HTTP/1.1, tắt buffering, cache và gzip trên đường SSE, đặt thời gian chờ giữa hai lần đọc là 75 giây. Client giữ `Last-Event-ID`, đọc `: ping` và tôn trọng `Retry-After`. B cần tải lại dữ liệu qua API để biết nội dung còn được phép hiển thị.
5. **Khi dừng.** C ngừng nhận tín hiệu, đánh thức luồng đang chờ và đợi tối đa 5 giây. Quá hạn có log lỗi. Port của A phải tự giới hạn I/O và phục hồi lease bị bỏ dở. Worker không thể buộc hàm đang chặn I/O hoàn tất.

### Bài thử quan trọng nhất — hai lượt gửi, một ACK có hiệu lực

Trong lúc worker purge đang chờ, relay thứ nhất nhận việc và ghi XADD nhưng chưa xác nhận. Bài thử đưa dòng về trạng thái có thể nhận lại để mô phỏng hết lease. Relay thứ hai nhận việc, ghi XADD và xác nhận trước. Khi relay thứ nhất trả kết quả muộn, điều kiện kiểm lượt nhận khiến lệnh cập nhật của nó không sửa được dòng nào.

| Dấu vết trong fixture | Kết quả |
| --- | --- |
| `2:1` | Lượt 2 cập nhật được 1 dòng trong khi purge vẫn chờ. |
| `1:0` | Lượt 1 trả muộn, cập nhật 0 dòng. |
| `XLEN probe:stream = 2` và dòng PG `(2, done)` | Có hai bản tin cùng phiên bản. Consumer phải chịu được bản tin lặp. |

**Giới hạn bằng chứng.** SQL trong fixture tự kiểm tra số lượt và mô phỏng thu hồi lease. Trong ca lỗi lần 10, test chủ động chuyển dòng từ `busy` sang `failed`. Cần kiểm tra lại bộ quét hết lease, việc chặn lần 11 và replay có audit trên bảng thật của A. Chưa có bằng chứng rằng Core đã thực hiện các bước đó.

## 3. Kết quả kiểm thử

| Kiểm tra | Trạng thái | Bằng chứng và giới hạn |
| --- | --- | --- |
| Ruff và pytest backend | PASS | 47 ca đạt, gồm 10 ca mới. Một cảnh báo deprecation OpenTelemetry. |
| Ruff quét gộp từ `backend/` | FAIL · I001 | Lệnh mở rộng `ruff check . ../infra/tests --config pyproject.toml` phân loại import `app.worker` khác khi chạy từ `backend/`. Có 1 lỗi thứ tự import ở `c1a_probe.py`. Hai lượt kiểm riêng ở §4 đạt. Chưa sửa code trong lần bổ sung báo cáo. |
| Compose dev cô lập | PASS | 7 dịch vụ, ba trang chủ trả 200. Celery trả `pong`, heartbeat ghi được và readiness báo DB, Redis, worker đều `ok`. |
| E1 phần worker với port thử | PASS | Hai relay, một purge. Quét được khi không gửi tín hiệu, ACK cũ bị từ chối như §2, purge timeout rồi khôi phục. |
| Lỗi Redis đích ở lượt 10 | PASS trong fixture | Chủ động cho kết nối ghi tới đích Redis thử không khả dụng. Không có ACK mới, vòng lặp tiếp tục. Redis làm broker vẫn hoạt động trong ca này. |
| Proxy SSE qua NGINX | PASS | `nginx -t` đạt. Cả 3 cổng chuyển cursor `7-0`, ping tới client trước khi server gửi frame `8-0`, không nén, giữ `no-store`. Mã 429 và 503 giữ `Retry-After: 7`. |
| Route nội bộ và log | PASS trong mẫu thử | POST tới `/api/revalidate`, `/api/internal/test`, `/internal/v1/test` trả 404 ở cả ba cổng. Đối chiếu 18 access log không thấy URL hay IP client. |
| Đọc Catalog local | PASS smoke | 32 GET với 4 luồng, chậm nhất 61 ms trong lần chạy đã ghi nhận. Mẫu này không đủ để xác nhận p95, p99 hoặc tải 1.000–5.000 người dùng. |
| Khôi phục logic | PASS có giới hạn | `pg_dump -Fc` và `pg_restore` sang `c1a_copy`. Đối chiếu Alembic head, số lượng và checksum danh sách mã sản phẩm. Chưa đối chiếu toàn bộ nội dung, quyền, WAL hoặc PITR. |
| E1 đầy đủ, E2, P1, TLS, PITR, capacity | NOT RUN | Chờ Core, handler thật và môi trường tích hợp. Chưa có kết quả CI từ xa cho commit này. |

**Lỗi đã sửa trong quá trình thử.** Lần đầu, sau khi purge timeout, worker giữ lại `limit=4` của tín hiệu trước. Fixture tiếp tục đi vào nhánh timeout và không báo hồi phục. Đã sửa để mỗi tín hiệu chỉ thay đổi giới hạn một lượt. Lượt kế tiếp mặc định về 10. Ca thử lại đã nhận `probe:purge_recovered`.

## 4. Cách chạy lại trên máy local

Từ thư mục `b2b/` của worktree #25, dùng Python 3.12, môi trường `backend/.venv` đã cài requirements-dev và Docker Compose. Các lệnh dưới đây dành cho môi trường thử riêng.

```powershell
Push-Location backend
try {
    .\.venv\Scripts\ruff.exe check .
    .\.venv\Scripts\ruff.exe format --check .
    .\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider
} finally {
    Pop-Location
}

.\backend\.venv\Scripts\ruff.exe check --config backend/pyproject.toml infra/tests
.\backend\.venv\Scripts\ruff.exe format --check --config backend/pyproject.toml infra/tests
py -3.12 infra/tests/smoke.py
```

Để chạy lại ca lỗi worker và proxy, dùng tên project mới cho mỗi lần. Lệnh dọn chỉ tác động đến project vừa tạo.

```powershell
$project = "c1a-probe-" + [guid]::NewGuid().ToString("N").Substring(0, 12)
$composeArgs = @("--env-file", ".env.example", "-p", $project, "-f", "infra/tests/compose.yaml")
try {
    docker compose @composeArgs up --build --exit-code-from api
    if ($LASTEXITCODE -ne 0) { throw "C1a probe failed" }
} finally {
    docker compose @composeArgs down -v
}
```

Trong phép thử lỗi có chủ đích, log `Outbox port failed` có thể xuất hiện ở cả hai queue. Đọc các dòng `PASS` của container `api` cùng exit code. Không dùng `c1a_probe` để khởi động worker ứng dụng.

## 5. Bàn giao và điều kiện hoàn tất #25

| Bên phụ trách | Việc còn lại | Điều kiện nghiệm thu |
| --- | --- | --- |
| [A1a #23](https://github.com/Dang123-ui/B2B_B2C/issues/23) và A1b | A cung cấp port, sau đó đăng ký `register_outbox(relay_once=..., revalidate_once=...)` trước khi Celery khởi tạo worker. Chỉ đăng ký purge khi có handler. | Chạy E1 trên outbox thật, kể cả ngắt worker sau XADD, mất lease lần 10, replay có quyền và kiểm thứ tự version. |
| C1a #25 | Sau khi có port thật, chạy 2 process `-Q relay -P solo -c 1` và 1 process `-Q revalidate -P solo -c 1` khi bật purge. Đối chiếu giới hạn thời gian của Core với thời gian dừng worker. | Không mất công việc đã commit. Theo dõi tuổi backlog, lỗi và lease hết hạn riêng từng luồng. Chính sách xóa dữ liệu đã giao còn chờ Q7. |
| [B #24](https://github.com/Dang123-ui/B2B_B2C/issues/24) và B1b | B giữ fetch SSE và handler Next nội bộ. Phối hợp A kiểm chữ ký HMAC, nonce, danh sách tag và 503 khi kho phiên lỗi. | Kiểm hai tab, nối lại sau mất stream và thu hồi nội dung khi Redis hoặc revalidate lỗi. |
| C1b và owner | Chạy E2/P1, diễn tập PITR và đo tải trên môi trường được duyệt. Đồng bộ ADR tại [#9](https://github.com/Dang123-ui/B2B_B2C/issues/9) trước triển khai hạ tầng đích. | Chưa cấp phát VPS, chưa triển khai K3s, Helm hay AI W3. Không công bố capacity trước benchmark. |

**Quay lui.** Chưa có migration #25. Nếu cần gỡ phần thử nghiệm, dừng project riêng theo §4. Nếu về sau đã nối Core, ngừng gửi tín hiệu và dừng worker chuyên trách trước khi quay lại phiên bản cũ. Giữ nguyên outbox và lịch sử ACK để đối soát trước khi chạy lại. Không xóa volume ứng dụng.
