# Architecture Gap Analysis sau Task #4

> Khảo sát `main` tại commit `1bcbb2a` ngày 07/12/2026; đối chiếu [Issue #4](https://github.com/Dang123-ui/B2B_B2C/issues/4), [PR #6](https://github.com/Dang123-ui/B2B_B2C/pull/6) và yêu cầu kiến trúc MVP sau Task #4. Đây là đánh giá mã nguồn, không phải xác nhận hệ thống production đang hoạt động. Issue triển khai tài liệu: [#9](https://github.com/Dang123-ui/B2B_B2C/issues/9).

## Cách đọc

- **Implemented:** có đường chạy hoặc kiểm thử thật trong repo.
- **Partial:** có một phần chạy thật, phần còn lại thiếu dữ liệu, workflow hoặc kiểm chứng.
- **Missing:** chưa có mã triển khai.
- **Incorrect:** mã hoặc nội dung hiện tại trái với quyết định đã chốt.

Không dùng trạng thái Implemented cho menu “sắp có”, tab rỗng, cấu hình biến môi trường hay dữ liệu minh họa.

## Bảng đối chiếu

| Yêu cầu | Trạng thái | Bằng chứng và giới hạn | Hướng xử lý |
|---|---|---|---|
| Monorepo pnpm, 3 web độc lập | **Implemented** | `pnpm-workspace.yaml`, `apps/web-b2b`, `apps/web-admin`, `apps/web-creator`; Admin/Creator là hai Vite app, không còn tab chuyển vai trò trong một SPA. | Giữ nguyên. |
| Next.js B2B, React/Vite Admin và Creator, TypeScript | **Implemented** | `apps/*/package.json`, `apps/*/src`, `tsconfig.base.json`. | Giữ nguyên, không thêm web thứ tư. |
| Một FastAPI modular monolith, PostgreSQL, Redis, Celery Worker/Beat, Docker Compose, NGINX | **Implemented** | `backend/app/main.py`, `backend/app/modules`, `compose.yaml`, `infra/nginx.conf`, `backend/app/worker`. Celery hiện có `ping` và `heartbeat`; chưa có job nghiệp vụ. | Giữ khung; job nghiệp vụ làm theo Issue riêng. |
| CI/CD GitHub Actions | **Partial** | `.github/workflows/b2b-ci.yml` chạy lint, test, build, migration, Compose config và Lighthouse; chưa có CD/deploy production. | Giữ CI; CD chỉ thiết kế sau khi có môi trường và phê duyệt. |
| 11 mẫu tài khoản và bỏ `TaiKhoan_dieu-hanh.html` | **Partial** | `business_types.py` định nghĩa 11 loại; `BusinessDashboard.tsx` chọn tab theo loại, hiển thị hồ sơ và quyền thật, liên kết tới giải pháp phù hợp. Đơn hàng/chứng từ vẫn chưa có API. File điều hành đã bị gỡ trong PR #6. | Không nhân bản 11 app; cần dữ liệu nghiệp vụ thật cho các tab còn lại. |
| Đăng ký, duyệt, đăng nhập, điều hướng và quyền dùng chung | **Implemented** | `modules/auth`, `modules/users`, `modules/organizations`, `packages/auth-client`, `/admin/accounts`. Backend kiểm quyền; doanh nghiệp chỉ xem organization của mình. | Giữ nguyên; thay đổi quyền cần risk gate. |
| Catalogue, nội dung công khai và link mua Phát Kiến Gia | **Partial** | `modules/catalog`, `modules/content`, trang Next.js công khai hoạt động với dữ liệu tham khảo. `allowed_purchase_url()` chỉ trả HTTPS thuộc `COMMERCE_HOSTS`; không có checkout. Production phải xác nhận quyền công bố dữ liệu và link thật. | Giữ điều hướng sang website PKG; không giả định API đồng bộ. |
| Giá sỉ, báo giá, đơn hàng, hoa hồng | **Missing** | Không có model/API nghiệp vụ. Tab dashboard và Creator ghi rõ “đang xây dựng”. | Issue riêng sau khi chốt dữ liệu và quy tắc kinh doanh. |
| Facebook, TikTok, Zalo, Email | **Partial** | `integrations/registry.py` chỉ kiểm biến môi trường; `GET /admin/integrations` chỉ hiện trạng thái cấu hình, chưa gọi dịch vụ. | Mỗi kênh là Issue tích hợp có quyền, dữ liệu, retry và kiểm thử riêng. |
| Server-rendered public content, Metadata API, canonical, sitemap, robots, JSON-LD, internal links | **Implemented** | `apps/web-b2b/src/app`, `lib/seo`, `sitemap.ts`, `robots.ts`, `components/Breadcrumbs.tsx`; báo cáo Lighthouse ngày 05/12. | Giữ và kiểm hồi quy khi sửa trang. |
| GEO/AEO, topic clusters, knowledge hub | **Partial** | `content/hubs`, trang giải pháp/công thức/bài viết, liên kết nội bộ và `llms.txt` đã có. Chưa có đo lường AI Search thật, tác giả chuyên gia được xác minh, Search Console hay quy trình nội dung. | Triển khai từng phần sau khi có site công khai và dữ liệu thật. Không cam kết được AI trích dẫn. |
| WebMCP-native, dùng lại API nghiệp vụ | **Partial** | 11 tool trong `lib/webmcp/tools.ts` chỉ đọc/tính toán và gọi `@fudii/api-client`; test unit có. Inspector/Evals trên trình duyệt hỗ trợ WebMCP chưa chạy. | Không thêm backend WebMCP; mở Issue kiểm thử end-to-end. |
| Website & SEO ở Web Admin | **Partial** | `/website-seo` đọc `getIndexEntries()` từ hai API sitemap thật, hiển thị số trang theo nhóm, lọc và mở URL công khai. Chưa có audit, API cập nhật SEO hoặc workflow biên tập; các cột `seo_*` trong model chưa phải màn hình quản trị. | Giữ inventory đọc thật; workflow biên tập, audit và quyền nội dung là việc riêng. |
| Giao diện nghiệp vụ 3 web theo HTML tham khảo | **Partial** | B2B có hero, điều hướng và dashboard responsive theo 11 cấu hình; Admin có danh mục sản phẩm đọc từ API, duyệt tài khoản, tích hợp và Website & SEO; Creator có tổng quan và tài nguyên sản phẩm/công thức/bài viết. Sidebar/topbar/bottom nav theo `Management.html`, kiểm tra 390/768/1440px. Chưa có số liệu giao dịch, hoa hồng, AI hoặc độ tương đồng từng chi tiết với HTML. | Tiếp tục hoàn thiện khi có API và dữ liệu doanh nghiệp; không dùng số liệu mô phỏng. |
| AI SEO & Growth Agent qua LangGraph và human-in-the-loop | **Missing** | Không có `langgraph` trong `backend/requirements.txt`, graph, checkpointer, tool adapter, API hoặc job AI. Không chọn AI provider. | Ranh giới và thứ tự triển khai ở [ai-seo-growth-boundaries.md](ai-seo-growth-boundaries.md); runtime cần Issue rủi ro cao được duyệt. |
| CMS độc lập, Haravan trực tiếp, Ecomobi, ngân hàng/thanh toán, Kubernetes/microservice | **Implemented** (loại trừ) | Không có các thành phần này trong cây mã; `README.md` và `CLAUDE.md` quy định không dùng cho MVP. | Tiếp tục loại khỏi phạm vi. |
| Nội dung hiển thị “giá sỉ sau đăng nhập” | **Implemented** (đã sửa trong #9) | Trang danh sách/chi tiết sản phẩm và `llms.txt` không còn hứa giá sỉ; backend vẫn chưa có giá. | Giữ đúng thông điệp cho tới khi có contract giá thật. |

## Cây triển khai thực tế

```text
b2b/
├── apps/
│   ├── web-b2b/              Next.js: công khai, đăng ký/đăng nhập, dashboard
│   ├── web-admin/            React + Vite: tổng quan, duyệt tài khoản, danh mục, tích hợp, Website & SEO
│   └── web-creator/          React + Vite: tổng quan và tài nguyên bán hàng
├── packages/
│   ├── ui/                   component và token dùng chung
│   ├── api-client/           lời gọi FastAPI dùng chung
│   └── auth-client/          form và chặn route dùng chung
├── backend/
│   ├── app/core/             cấu hình, DB, Redis, phiên, middleware
│   ├── app/modules/          auth, users, organizations, catalog, content
│   ├── app/integrations/     registry trạng thái, chưa có connector thật
│   ├── app/worker/           Celery + Beat; ping và heartbeat
│   ├── app/seed/             dữ liệu tham khảo, không có giá
│   └── alembic/             migration hiện tại
├── infra/                   NGINX, Dockerfile web, backup/restore
├── docs/architecture/       hợp đồng và quyết định kiến trúc
├── references/              HTML gốc, chỉ tham khảo
└── compose.yaml
```

Không tạo cây `ai/`, `seo/`, `connectors/` trong code trước khi có use case, quyền, contract và kiểm thử cụ thể.

## Đánh giá công cụ đề xuất

Kiểm tra repository upstream ngày 07/12/2026 (license, trạng thái archived và lần cập nhật qua GitHub); phiên bản **đang tích hợp** lấy từ `pnpm-lock.yaml`, `requirements.txt` và [dependencies.md](dependencies.md). Repository còn cập nhật không đồng nghĩa đã được thẩm định để đưa vào production.

| Công cụ / nguồn | Phiên bản trong FUDII | License / bảo trì | Vai trò và quyết định |
|---|---|---|---|
| [schema-dts](https://github.com/google/schema-dts) | 2.1.0 | Apache-2.0; chưa archive, cập nhật 11/2026 | **Đã dùng** để type JSON-LD. Tương thích TypeScript hiện tại; không cần thay. |
| [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci) | 0.16.1 | Apache-2.0; chưa archive, cập nhật 12/2026 | **Đã dùng** trong CI cho SEO, a11y, CLS. Không thay bằng crawler riêng. |
| [Unlighthouse](https://github.com/harlan-zw/unlighthouse) | 0.20.0 | MIT; chưa archive, cập nhật 12/2026 | **Đã dùng** để crawl nhiều URL ở dev/audit; không thay Lighthouse CI. |
| [use-webmcp-tool](https://github.com/GoogleChromeLabs/use-webmcp-tool) | 0.4.0 | Apache-2.0; chưa archive, cập nhật 11/2026 | **Đã dùng**; React 19 đáp ứng yêu cầu React 18+; API trình duyệt còn thử nghiệm nên feature detection bắt buộc. |
| [webmcp-tools](https://github.com/GoogleChromeLabs/webmcp-tools) | Chưa tích hợp runtime | Apache-2.0; chưa archive, cập nhật 12/2026 | Inspector/Evals cho kiểm thử. Chỉ dùng ở dev khi có trình duyệt tương thích; không đưa vào app runtime. |
| [WebMCP specification](https://github.com/webmachinelearning/webmcp) | Không phải dependency | Repo hoạt động 12/2026; GitHub không xác định SPDX license | Tham chiếu tiêu chuẩn; không sao chép mã hoặc xem đây là thư viện cài đặt. |
| [Claude SEO](https://github.com/AgriciDaniel/claude-seo) | Chưa cài cho cả dự án | MIT, v2.7.1; phát hành 12/2026 | Skill audit tùy môi trường; đã đánh giá trong `SKILL_REGISTRY.md`. Không nhúng plugin vào app hoặc CI khi chưa xét hook và quyền truy cập. |
| [SEO Machine](https://github.com/TheCraigHewitt/seomachine) | Chưa dùng | MIT; chưa archive, cập nhật 10/2026 | Workflow xuất bản mặc định qua WordPress/Yoast, trái yêu cầu xuất bản trực tiếp lên FUDII; chỉ tham khảo ý tưởng quy trình. |
| [SEO Operator](https://github.com/marketingskills/seo) | Chưa dùng | MIT; chưa archive, cập nhật 11/2026 | Bộ skill SEO, không phải backend runtime; một số phần kết nối dịch vụ ngoài. Đánh giá từng skill trong Issue riêng trước khi cài. |
| [LangGraph](https://github.com/langchain-ai/langgraph) | **Chưa tích hợp** | MIT, bản upstream 1.2.25 tại 01/12/2026; Python ≥3.11, phù hợp Python 3.12 của backend | Lựa chọn orchestration đã chốt; chỉ thêm dependency cùng luồng graph, checkpointer và test có giá trị thật sau risk gate. Chưa chọn AI provider. |

Google xác nhận nội dung dễ crawl và đủ điều kiện index vẫn là nền tảng cho AI Search; metadata hoặc `llms.txt` không bảo đảm được trích dẫn. Xem [hướng dẫn AI Search chính thức](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).

## Kiểm tra trên nhánh #9 (07/12/2026)

| Kiểm tra | Kết quả | Bằng chứng và giới hạn |
|---|---|---|
| Frontend ESLint, TypeScript | **PASS** | `pnpm run lint`, `pnpm run typecheck` exit 0 trên 3 web và package. |
| Frontend unit test | **PASS** | `pnpm run test`: 3 test api-client + 10 test Web B2B. Không có test browser tự động trong CI cho các trang mới. |
| Frontend build | **PASS** | `pnpm run build`: 3 web build xong; Vite cảnh báo bundle Admin/Creator trên 500 kB (không phải lỗi build). |
| Backend Ruff + pytest | **PASS** | `ruff check .`, `ruff format --check .`, `pytest -q`: 37 pass. Không sửa backend trong #9. |
| Format của 3 file TSX sửa trong #9 | **PASS** | `pnpm exec prettier --check` đúng các file `AdminLayout.tsx`, `main.tsx`, `WebsiteSeoPage.tsx`. |
| Format toàn repo trên Windows | **FAIL (có sẵn)** | `pnpm run format:check` báo hơn 100 file cũ và `.playwright-mcp/*.yml` do line ending/định dạng trong working copy; không chạy `--write .` để tránh đổi hàng loạt file ngoài phạm vi. Cần xác minh riêng trên CI Linux khi có PR. |
| Docker build + smoke | **PASS sau đổi cổng host** | Lần đầu `docker compose up --build -d --wait` bị chặn vì container `creatorsell-api` đang giữ `127.0.0.1:8000`. Không dừng container khác; dùng Compose override tạm ngoài repo cho API `127.0.0.1:18000:8000`. Sau đó 7 dịch vụ healthy; health, 3 web, sitemap và route Admin `/website-seo` đều HTTP 200. Hai API index-entries trả 143 + 38 = **181 URL**. |
| Browser responsive smoke (cục bộ) | **PASS** | Chrome CDP đăng nhập tài khoản thử vào B2B dashboard, Admin sản phẩm và Creator tài nguyên; cùng trang chủ B2B đo ở viewport 390, 768 và 1440 px. `document.documentElement.scrollWidth <= innerWidth` ở cả 12 trường hợp; screenshot đã xem để sửa tiêu đề dashboard bị ép hẹp. Đây là kiểm tra thủ công, chưa phải visual regression CI. |
| Browser WebMCP Inspector / AI Evals / đo Search Console | **NOT RUN** | Chưa có browser hỗ trợ, AI provider hoặc site production đã index. |
| FCDF precheck | **PASS** | Nhánh #9 đúng quy ước, 10 file trong phạm vi, không xung đột với `origin/main`, không phát hiện secret; risk `normal`. |

Không sửa test để đổi kết quả. Chưa tạo PR theo yêu cầu người review.

## Quyết định và giới hạn của đợt rà soát

1. Giữ code đã triển khai đúng trong Task #4. Chỉ sửa sai lệch có bằng chứng; không chuyển kiến trúc sang microservice, không thêm dịch vụ thứ tư.
2. Phần AI SEO & Growth Agent được chốt **ở ranh giới và contract** trước. “LangGraph đã tích hợp” chỉ được báo khi có dependency, graph chạy thật, persistence, kiểm soát quyền và test; tài liệu hiện tại chưa đạt điều đó.
3. Hệ thống chưa có provider AI/cloud, quyền xuất bản, dữ liệu Search Console và quyền kênh xã hội. Những phụ thuộc này là điều kiện để làm chức năng thật, không thể thay bằng API giả.
4. Các giới hạn của PR #6 vẫn còn: dashboard nghiệp vụ trống, Web Admin/Creator nhiều mục “sắp có”, WebMCP Inspector/Evals chưa chạy, SEO lab chưa phải hiệu quả search thực tế.

## Việc tiếp theo và phụ thuộc

| Phần việc cần tách | Phụ thuộc tối thiểu | Lý do chưa triển khai trong #9 |
|---|---|---|
| Workflow biên tập, version, preview, duyệt và publish trực tiếp lên Web B2B | Quyết định người duyệt, quyền nội dung, schema/migration | Chạm auth và migration; không thể thay bằng form giả. |
| LangGraph runtime với một luồng end-to-end, checkpointer và Celery | Provider AI, quyền dữ liệu, workflow biên tập | Chưa có provider và contract dữ liệu; rủi ro kiến trúc/runtime cao. |
| Technical SEO audit, Search Console, keyword/competitor, AI Search monitoring | Site công khai, quyền Search Console, nguồn dữ liệu hợp lệ | Chưa có quyền và dữ liệu đo; Lighthouse/Unlighthouse hiện đã đủ cho audit local. |
| Phân phối Facebook, TikTok, Zalo, Email | Workflow xuất bản được duyệt, credential và chính sách từng kênh | Chưa có connector và quyền tài khoản dịch vụ. |
| WebMCP Inspector/Evals và kiểm chứng trình duyệt | Browser hỗ trợ WebMCP, môi trường eval | Unit test hiện có chưa chứng minh agent chọn và gọi tool đúng trong browser. |

Chỉ tạo Issue triển khai khi có phạm vi và người phụ trách; các phần `auth`, migration, tích hợp ngoài, Docker/CI hoặc orchestration runtime là rủi ro cao: Issue cần `risk:high` và Technical Lead gắn `scope:approved` trước khi bắt đầu.
