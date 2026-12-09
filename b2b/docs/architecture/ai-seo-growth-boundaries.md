# Ranh giới kiến trúc AI SEO & Growth Agent

> **Bản thiết kế để triển khai theo Issue, chưa phải chức năng đang chạy.** Task #4 chưa thêm LangGraph, provider AI hay workflow xuất bản. Issue #9 thêm màn hình Website & SEO **chỉ đọc danh sách URL đủ điều kiện sitemap từ API thật**; đây chưa phải AI Agent hoặc workflow biên tập. Đối chiếu hiện trạng tại [gap analysis](post-task-4-gap-analysis.md).

## Mục tiêu của MVP

Web Admin có một module “Website & SEO” để đội ngũ phân tích, lập brief, chuẩn bị nội dung và duyệt xuất bản lên **Web B2B FUDII**. LangGraph điều phối các bước có AI và dừng trước thao tác làm thay đổi nội dung công khai hoặc gửi ra kênh ngoài. Web B2B chỉ đọc nội dung đã xuất bản qua API backend dùng chung.

```mermaid
flowchart LR
  A[Admin: Website & SEO] --> B[FastAPI: SEO workflow API]
  B --> C[Celery job]
  C --> D[LangGraph: research → brief → draft → checks]
  D --> E[(PostgreSQL: run/checkpoint + content draft)]
  D --> F[Tool adapters: catalog/content, crawler, GSC khi được kết nối]
  E --> G[Admin: review + approve]
  G --> H[Content service: publish]
  H --> I[FastAPI public content API]
  I --> J[Next.js Web B2B + sitemap]
  G -. duyệt riêng từng kênh .-> K[Facebook/TikTok/Zalo/Email connectors sau này]
```

## Module boundaries

| Thành phần | Sở hữu | Không làm |
|---|---|---|
| `apps/web-admin` — Website & SEO | Hiện có inventory URL công khai; về sau thêm tạo yêu cầu, xem audit/brief/draft, duyệt hoặc từ chối, xem lịch sử và lỗi. Chỉ gọi `@fudii/api-client`. | Không gọi provider AI, Search Console hay social API trực tiếp từ browser. Không tự chuyển `published=true`. |
| `backend/app/modules/seo` (tương lai) | API nghiệp vụ quản lý audit, brief, run, trạng thái duyệt, chỉ số và quyền. Dùng `require_permission` cùng hệ thống; schema lưu metadata, bằng chứng, người duyệt, thời điểm, version. | Không là backend thứ hai; không nhúng logic HTTP của provider vào router; không ghi trực tiếp bảng content của module khác. |
| `backend/app/agents/seo_growth` (tương lai) | Đồ thị LangGraph: các bước có input/output xác định, retry giới hạn, trạng thái dừng cho người duyệt. Tool adapter gọi public service của `catalog`, `content`, `seo` hoặc connector đã được duyệt. | Không có quyền tự xuất bản, xóa dữ liệu, duyệt chính mình hoặc gọi URL/SQL tùy ý. Không trộn checkpoint với dữ liệu nghiệp vụ chính thức. |
| `backend/app/modules/content` | Nguồn sự thật cho bài viết, công thức, hub, trạng thái bản nháp/duyệt/xuất bản, version và quan hệ nội dung. Cần mở rộng schema/API bằng Issue migration rủi ro cao. | Không lấy bản nháp cho API công khai hoặc sitemap. |
| `backend/app/worker` | Celery nhận job có khóa idempotency, retry có giới hạn, timeout và quan sát trạng thái; Beat chỉ chạy lịch đã duyệt. | Không chạy publish/distribution định kỳ tự động khi chưa có quyền duyệt. |
| `backend/app/integrations` | Adapter cho provider AI, Search Console, Facebook, TikTok, Zalo, Email theo từng Issue, cấu hình qua secret riêng. | Không suy ra có API của website PKG/Haravan; không dùng tài khoản/khoá chưa được cấp. |
| `apps/web-b2b` + WebMCP | Server render nội dung `published` qua FastAPI, metadata/sitemap/JSON-LD; WebMCP tiếp tục chỉ đọc/tính toán qua API nghiệp vụ. | Không nhúng editor, graph runtime, API private hoặc action xuất bản vào WebMCP công khai. |

Đường dẫn tương lai là **đề xuất ranh giới**, không tạo thư mục rỗng trong task tài liệu này. Để tránh dependency vòng, `agents` chỉ gọi public service của module nghiệp vụ; module nghiệp vụ không import graph.

## Trạng thái và human-in-the-loop

```text
requested → collecting_evidence → brief_ready → draft_ready → awaiting_review
             └── failed              ↑                ↓
                                    revision ← rejected
                                                     approved → publishing → published
                                                                              ↓
                                                                          measuring
```

- Một run gắn với người yêu cầu, nội dung đích, phiên bản dữ liệu và nguồn/bằng chứng. Hết hạn, lỗi, hủy và retry phải hiện rõ; không biến lỗi thành “đã đăng”.
- Bước `awaiting_review` dùng cơ chế `interrupt()` và checkpointer bền vững; [LangGraph yêu cầu checkpointer để resume interrupt](https://reference.langchain.com/python/langgraph/types/interrupt). PostgreSQL hiện có thể là kho checkpoint qua [PostgresSaver](https://reference.langchain.com/python/langgraph.checkpoint.postgres/PostgresSaver), nhưng việc chọn gói/phiên bản và migration sẽ nằm trong Issue triển khai.
- Người duyệt xem thay đổi, nguồn, cảnh báo và bản preview đúng nội dung sẽ xuất bản. Backend kiểm quyền, ghi audit log và chặn duyệt nếu draft đã đổi kể từ lúc preview.
- Hành động publish, gửi đa kênh, yêu cầu index hoặc chi tiền phải là **lệnh riêng sau khi con người duyệt đúng phiên bản**; retry không được đăng trùng. Phân phối Facebook/TikTok/Zalo/Email cần quyền duyệt riêng cho từng kênh.
- Provider AI/cloud chưa chốt: chỉ chọn interface và contract lúc có use case. Không tạo câu trả lời giả hoặc trả kết quả “thành công” khi provider chưa cấu hình.

## Lộ trình chức năng, không gộp thành một Issue lớn

1. **Nền tảng biên tập trực tiếp trong FUDII:** bản nháp, quyền, phiên bản, preview, duyệt, publish, lịch sử; Web B2B đọc chỉ `published`. Đây là phụ thuộc cho AI Content Creation và Content Refresh.
2. **AI orchestration:** LangGraph + checkpointer + job Celery + provider port + một workflow dọc có bằng chứng (ví dụ brief từ dữ liệu nội bộ), dừng tại `awaiting_review`. Chưa có provider thật thì không gọi là chạy thật.
3. **Technical SEO audit + regression:** ưu tiên Lighthouse CI/Unlighthouse và đầu ra có bằng chứng; chỉ thêm adapter cần thiết, không viết crawler mới. Không dùng điểm audit như cam kết thứ hạng.
4. **Research/strategy:** keyword, intent, topical map, competitor, content gap, cannibalization và refresh phải có nguồn dữ liệu hợp lệ. Search Console/analytics chỉ khi được cấp quyền; dữ liệu ngoài là input không đáng tin.
5. **Publishing/measurement/distribution:** xuất bản qua content service lên Web B2B, xác minh sitemap/index, đo Search Console và AI Search khi site công khai; chuyển đổi nội dung sang social/email bằng connector riêng sau duyệt.

## Điều kiện nghiệm thu kỹ thuật khi triển khai

- Unit/integration test chứng minh quyền Admin, cô lập dữ liệu, transition hợp lệ, người duyệt khác với phiên bản draft, resume sau restart, không publish trùng khi retry.
- Test provider lỗi/không cấu hình, timeout, hủy job và quota; kết quả là trạng thái lỗi rõ ràng.
- Test Web B2B/sitemap không lộ draft hoặc dữ liệu riêng; một nội dung đã publish có URL, canonical, metadata và internal link hợp lệ.
- Test end-to-end một workflow có dữ liệu thật và bằng chứng. Không chấp nhận thư mục trống, route demo hoặc API trả dữ liệu cứng.

## Giới hạn và quyết định còn thiếu

Chưa chọn AI provider, nguồn keyword/competitor đáng tin, quyền Search Console/analytics, quyền xuất bản, chính sách nội dung AI, retention của dữ liệu run/checkpoint và người có quyền duyệt. Các quyết định này phải được ghi trong Issue/ADR trước khi triển khai. Không bổ sung WordPress, Shopify, Ghost, vector DB, microservice hoặc cloud provider cố định cho MVP.
