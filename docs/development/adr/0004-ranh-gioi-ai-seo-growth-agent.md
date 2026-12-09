# ADR 0004 — Ranh giới AI SEO & Growth Agent trong MVP

**Trạng thái:** Đề xuất để Technical Lead review trong Issue [#9](https://github.com/Dang123-ui/B2B_B2C/issues/9).  
**Ngày:** 07/12/2026.  
**Liên quan:** [ADR 0003](0003-kien-truc-mvp-b2b.md), [gap analysis](../../../b2b/docs/architecture/post-task-4-gap-analysis.md), [thiết kế module](../../../b2b/docs/architecture/ai-seo-growth-boundaries.md).

## Bối cảnh

Task #4 đã tạo 3 web, một FastAPI, catalog/content công khai, SEO kỹ thuật và WebMCP. Web Admin chưa có route Website & SEO; backend chưa có workflow biên tập hay LangGraph. Dự án đã chốt dùng LangGraph cho orchestration và xuất bản nội dung trên chính Web B2B, không dựng CMS hoặc backend AI độc lập.

## Quyết định đề xuất

1. Giao diện Website & SEO nằm trong **Web Admin**; quyền và trạng thái workflow do **FastAPI dùng chung** quyết định.
2. **Content module** giữ bản chính nội dung, trạng thái bản nháp/duyệt/xuất bản và version. **SEO module** quản lý audit, brief, run, bằng chứng và chỉ số. **LangGraph** điều phối bước AI qua tool adapter, không sở hữu nội dung đã xuất bản.
3. Celery chạy tác vụ lâu; PostgreSQL lưu dữ liệu nghiệp vụ và checkpoint bền vững khi triển khai human-in-the-loop. Hành động xuất bản/phân phối cần một bước duyệt đúng phiên bản. Web B2B chỉ đọc nội dung đã xuất bản.
4. Tái sử dụng `@fudii/api-client`, FastAPI và API nghiệp vụ hiện có. WebMCP công khai vẫn chỉ đọc/tính toán; không expose công cụ admin hoặc hành động publish.
5. Tích hợp Search Console, Facebook, TikTok, Zalo, Email và lựa chọn AI provider là các quyết định/Issue riêng; không giả định quyền truy cập hay API của website Phát Kiến Gia.

## Hệ quả

- Không thêm service, database, CMS, cloud hoặc vector DB cho MVP hiện tại.
- Việc triển khai runtime LangGraph, migration workflow và connector sẽ chạm vùng rủi ro cao: tạo Issue riêng, gắn `risk:high`, chờ `scope:approved` do Technical Lead gắn trước khi bắt đầu.
- Tài liệu này chỉ chốt ranh giới dự kiến. Không báo LangGraph hoặc AI SEO & Growth Agent là đã chạy cho tới khi có workflow thật, provider được chọn, persistence, kiểm thử và bước duyệt của con người.
