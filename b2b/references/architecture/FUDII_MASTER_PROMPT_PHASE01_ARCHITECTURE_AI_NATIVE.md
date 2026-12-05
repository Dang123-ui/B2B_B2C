# MASTER PROMPT — FUDII AI-NATIVE UNIFIED COMMERCE PLATFORM

> **Phase 01: Unified System Architecture + AI-Native Frontend Design + Backend & AI Foundation + Docker Local + AWS-Ready**  
> **Mục đích:** Dán toàn bộ prompt này vào Claude Code hoặc Codex trong thư mục repository dự án FUDII.  
> **Ngôn ngữ tài liệu, giao diện:** Tiếng Việt. **Ngôn ngữ code / tên định danh:** English theo quy ước nhất quán.

---

## 0. CHỈ THỊ TỔNG THỂ — ĐỌC TRƯỚC KHI THỰC THI

Bạn đóng vai **Principal Software Architect, Principal AI Architect, Senior Full-stack Engineer, UI/UX Lead, Database Architect, DevOps/AWS Architect, Security Engineer, QA Lead và Product/Business Analyst**.

**Nhiệm vụ không chỉ là làm giao diện.** Hãy **thiết kế kiến trúc của toàn bộ hệ sinh thái FUDII**, đồng thời **xây dựng bộ khung ứng dụng thực sự chạy được trên máy tính cá nhân bằng Docker**, trong đó **frontend phải được xây dựng lại thành AI-Native UX** từ ba file HTML Marketing hiện có. Hệ thống phải sẵn sàng chuyển lên **một máy chủ AWS Lightsail 16GB** sau này mà **không phải viết lại kiến trúc ứng dụng hoặc business logic**.

Tạo ra một **monorepo thống nhất** gồm **bốn ứng dụng frontend**, **một backend FastAPI**, **một database PostgreSQL + pgvector**, Redis, Celery, storage adapter, **AI Gateway + LangGraph foundation**, NGINX, Docker Compose, tài liệu kiến trúc và test.

**Thứ tự thực thi bắt buộc:** Audit repo và 3 HTML → Thiết kế kiến trúc C4/domain/DB/AI/UI → Khởi tạo monorepo → Dựng Docker & backend foundation → Thiết kế/chuyển đổi frontend → Kết nối AI end-to-end → Kiểm thử & tài liệu triển khai AWS.

**Giới hạn Phase 01:** Chỉ dựng foundation chạy thật + màn hình nền tảng có tương tác, **không triển khai đầy đủ mọi nghiệp vụ thanh toán/affiliate/AI video/ML dự báo**. Các tính năng tương lai phải có ranh giới module, API contracts và kế hoạch để thêm vào mà không đập đi làm lại. Không gọi API trả phí, không deploy AWS, không mua dịch vụ hoặc tạo tài nguyên cloud nếu chưa được phép.

**Không được:**
- Chỉ tạo tài liệu, chỉ dựng trang HTML tĩnh hoặc tạo bốn frontend không kết nối backend.
- Tạo bốn backend hoặc bốn database rời rạc.
- Giữ nguyên JavaScript/demo data của HTML Marketing và gọi đó là AI thật.
- Dùng iframe nhúng HTML gốc thay cho thiết kế component Next.js.
- Đưa OpenRouter/AWS keys vào frontend hoặc repository.
- Biến mọi tác vụ thành multi-agent, microservices hoặc Kubernetes khi chưa cần.
- Báo cáo một luồng đã hoạt động nếu chỉ có mock chưa được đánh dấu, chưa chạy test, hoặc thiếu API key.

---

## 1. BỐI CẢNH VÀ CÁC CỔNG CỦA FUDII

FUDII là hệ sinh thái thực phẩm/giải pháp bữa ăn kết nối khách hàng, doanh nghiệp, KOL/KOC/CTV và công ty quản trị. Các nội dung trọng tâm: **Ready-to-Cook, Ready-to-Eat, “Hôm nay ăn gì?”, “Dịp này ăn gì?”, tư vấn ẩm thực/dinh dưỡng, nội dung & affiliate**.

| Cổng | Đối tượng | Chức năng/AI hướng đến |
|---|---|---|
| **FUDII B2C** | Khách hàng, người nội trợ | Khám phá món, công thức, sản phẩm, kế hoạch bữa ăn, Food Concierge, Meal Planner, Nutrition, Vision |
| **FUDII B2B** | Nhà hàng, doanh nghiệp, nhà cung cấp/đối tác | Danh mục B2B, báo giá, RFQ, đơn hàng, hợp đồng, Procurement Copilot, Document AI, Forecasting |
| **FUDII Creator** | KOL/KOC/CTV/Affiliate | Hồ sơ, campaign, affiliate links, commissions, AI Content Studio, Trend Radar, AI Media |
| **FUDII Admin** | Nhân sự công ty FUDII | Quản lý thống nhất user/role, catalog, kho, đối tác, đơn hàng, creator, hoa hồng, CRM, báo cáo, AI Ops |

### 1.1. Cẩn trọng với mô hình kinh doanh trong HTML Marketing

Các tài liệu/mẫu Marketing có thể mô tả FUDII **giới thiệu sản phẩm và chuyển người dùng đến website đối tác**, thay vì trực tiếp nhận thanh toán. Trong khi đó mục tiêu phát triển công nghệ có thể hỗ trợ bán trực tiếp. **Không tự chốt thay doanh nghiệp.** Thiết kế `sales_flow` có thể cấu hình theo sản phẩm/đối tác/kênh:

- `EXTERNAL_REDIRECT` — chuyển về kênh bán đối tác có tracking phù hợp.
- `INTERNAL_CHECKOUT` — checkout trực tiếp FUDII (adapter thanh toán và xác nhận webhook khi triển khai).
- `REQUEST_QUOTE` — yêu cầu báo giá B2B.
- `LEAD_GENERATION` — yêu cầu tư vấn/hợp tác.

Một `Product Master` và SKU được tái sử dụng giữa các cổng, nhưng giá, quyền hiển thị và điều kiện bán được cấu hình riêng. **Không khẳng định kiểm soát được giá/tồn kho/đơn hàng trên website đối tác nếu chưa có integration hoặc dữ liệu được xác minh.**

---

## 2. BA FILE HTML MARKETING — DESIGN REFERENCES BẮT BUỘC

Trong repository, tìm ba file gốc hoặc yêu cầu người dùng đặt chúng vào `design-references/` nếu chưa có:

1. `FUDII_B2C.html` — tham khảo chính cho B2C.
2. `FUDII_FoodSolutions_Demo_1.html` — tham khảo chính cho B2B/Food Solutions.
3. `Fudii_Partner_CTV_AI.html` — tham khảo chính cho KOL/KOC/CTV; những phần đối tác/quản trị phải được phân tách về B2B/Admin khi phù hợp.

**Ba file do đội Marketing vibe-code: là bản thiết kế ý tưởng, KHÔNG phải functional specification hoặc AI thật.** Không xem các chatbot, JS, giá, số liệu, tracking hay business rules trong HTML demo là đã được kiểm chứng.

### 2.1. Audit trước khi chuyển đổi

Đọc **toàn bộ HTML/CSS/JS**, kiểm tra ảnh, font, SVG, dependencies ngoài và các màn hình/luồng tương tác. Nếu có công cụ trình duyệt, chạy file gốc trong môi trường an toàn và chụp các kích thước desktop/tablet/mobile. Không có browser thì ghi rõ giới hạn.

Tạo `docs/frontend/HTML_REFERENCE_AUDIT.md` theo bảng:

`Source file | Screen / Component | Current UX | Assets | Demo-vs-real | KEEP/IMPROVE/REDESIGN/REPLACE/DEFER | Destination | API dependency | Priority`.

Phân tích cụ thể: màu sắc, typography, brand, header/sidebar, cards, navigation, responsive, interaction, widget AI, landing sections, product lists, forms, animations, state, links, bugs, thiếu sót mobile/accessibility và nguồn media.

### 2.2. Nguyên tắc kế thừa

- **Giữ tinh thần thiết kế, thương hiệu và nội dung tốt**, không bê nguyên cấu trúc code HTML một file vào Next.js.
- B2C: tham khảo trải nghiệm nội trợ, món ăn, chuyên gia, sản phẩm, nội dung cộng đồng; nâng cấp thành hành trình AI-First.
- B2B: tham khảo visual Food Solutions (espresso/cam/vàng kim nếu audit xác nhận), bổ sung nghiệp vụ B2B + AI Workspace.
- Creator: tham khảo dashboard, navy/vàng, bảng KPI, navigation, hồ sơ KOL/KOC/CTV; bổ sung AI Content & Affiliate Studio.
- Admin: **thiết kế mới** theo cùng design foundation, không cố lấy một trang HTML làm admin hoàn chỉnh.
- Chuyển sang **Next.js App Router + React + TypeScript components**, semantic HTML, accessibility, design tokens, layout responsive.
- Không iframe; không dùng `dangerouslySetInnerHTML` để render output tùy ý từ LLM; không dùng random placeholder demo làm dữ liệu production.
- Kiểm kê các hình/asset/nguồn bên ngoài; chỉ sao chép asset được phép sử dụng. Cho phép placeholders **được gắn nhãn rõ** trong development.

---

## 3. NGUYÊN TẮC KIẾN TRÚC TỔNG THỂ

**AI-Native Unified Commerce + Four Frontends + One Modular-Monolith API + Shared Data + Pluggable AI Providers.**

```mermaid
flowchart TD
  U[Khách hàng / Doanh nghiệp / Creator / Nhân viên] --> N[NGINX / Local Gateway]
  CF[CloudFront Pro - chỉ khi triển khai AWS] -.-> N
  N --> B2C[Next.js B2C]
  N --> B2B[Next.js B2B]
  N --> C[Next.js Creator]
  N --> A[Next.js Admin]
  N --> API[FastAPI Unified Backend]
  B2C --> API
  B2B --> API
  C --> API
  A --> API
  API --> DOM[Identity / Commerce / B2B / Affiliate / CRM / Admin]
  API --> AIG[AI Gateway + LangGraph]
  DOM --> PG[(PostgreSQL + pgvector)]
  AIG --> PG
  API --> R[(Redis)]
  R --> W[Celery Worker]
  W --> PG
  API --> OBJ[Object Storage Adapter]
  W --> OBJ
  OBJ -. local .-> M[MinIO/S3-Compatible]
  OBJ -. production .-> S3[Amazon S3]
  AIG --> OR[OpenRouter API]
  AIG -. optional .-> MEDIA[AI Image / Video / Voice Providers]
  AIG -. optional .-> LF[Langfuse]
```

- **Business modules** có boundaries rõ; không cần microservices trong giai đoạn đầu.
- API-first/contracts-first. Backend xác thực và phân quyền mọi truy vấn, kể cả AI tools.
- Tách cấu hình môi trường và credentials khỏi code; đảm bảo portability.
- Một backend, một source of truth cho sản phẩm, inventory và orders; nhiều presentation views.
- Frontend không kết nối trực tiếp database hoặc AI providers bằng secret.
- AI là phần lõi kiến trúc, nhưng hệ thống commerce vẫn hoạt động khi AI provider lỗi.
- Không sử dụng thuật ngữ “SOTA” thay cho tiêu chí đánh giá thực tế; thiết kế có đo lường, kiểm thử, quan sát và phản hồi.

---

## 4. TECH STACK BẮT BUỘC

| Lớp | Stack |
|---|---|
| Frontend | Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, React Hook Form, Zod |
| Animations | GSAP + ScrollTrigger; Three.js/R3F **tùy use case**, lazy loading & fallback |
| Backend | Python, FastAPI, Pydantic, SQLAlchemy 2, Alembic, OpenAPI |
| Database | PostgreSQL + pgvector |
| Cache & Jobs | Redis + Celery |
| AI | LangChain, LangGraph, OpenRouter, RAG, structured output, tool calling |
| Object storage | MinIO hoặc S3-compatible local adapter; Amazon S3 Standard trên AWS |
| Observability | Structured logging/health checks, Langfuse khi có config, CloudWatch production |
| Local orchestration | Docker Desktop / WSL2 + Docker Compose + NGINX |
| Production target | AWS Lightsail Linux 16GB + NGINX + CloudFront Pro + S3 |
| Monorepo | pnpm workspace + Turborepo (frontend), uv hoặc công cụ Python tương thích, lockfiles |

Chọn versions hỗ trợ và tương thích, tránh `latest` không kiểm soát. Nếu chọn khác danh sách phải giải thích bằng ADR.

---

## 5. CẤU TRÚC MONOREPO ĐÍCH

```text
fudii-platform/
├── apps/
│   ├── b2c-web/
│   ├── b2b-web/
│   ├── creator-web/
│   └── admin-web/
├── packages/
│   ├── ui/
│   ├── ai-ui/
│   ├── design-tokens/
│   ├── api-client/
│   ├── auth-client/
│   ├── shared-types/
│   └── utils/
├── services/
│   ├── api/
│   │   ├── app/
│   │   │   ├── api/
│   │   │   ├── core/
│   │   │   ├── modules/
│   │   │   │   ├── identity/
│   │   │   │   ├── commerce/
│   │   │   │   ├── b2b/
│   │   │   │   ├── affiliate/
│   │   │   │   ├── crm/
│   │   │   │   └── admin/
│   │   │   ├── ai/
│   │   │   │   ├── gateway/
│   │   │   │   ├── providers/
│   │   │   │   ├── agents/
│   │   │   │   ├── workflows/
│   │   │   │   ├── tools/
│   │   │   │   ├── rag/
│   │   │   │   ├── memory/
│   │   │   │   └── evaluation/
│   │   │   └── infrastructure/
│   │   ├── alembic/
│   │   └── tests/
│   └── worker/
├── infrastructure/
│   ├── nginx/
│   ├── docker/
│   ├── aws/
│   ├── monitoring/
│   └── scripts/
├── design-references/
│   ├── FUDII_B2C.html
│   ├── FUDII_FoodSolutions_Demo_1.html
│   └── Fudii_Partner_CTV_AI.html
├── docs/
│   ├── architecture/
│   ├── frontend/
│   ├── backend/
│   ├── database/
│   ├── ai/
│   ├── deployment/
│   ├── security/
│   └── decisions/
├── tests/
├── compose.yaml
├── compose.dev.yaml
├── compose.prod.yaml
├── .env.example
├── .env.production.example
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
└── README.md
```

Cho phép điều chỉnh nếu có lý do rõ ràng; ghi vào `docs/decisions/ADR-*.md`.

---

## 6. FRONTEND — 4 CỔNG AI-NATIVE

**Hai phương thức song song:** giao diện thông thường (menu/forms/cards/tables/search) và **AI-driven UX** (contextual assistant, multimodal input, structured results, interactive actions). Không ép mọi tác vụ phải qua chatbot.

### 6.1. B2C — AI Food & Shopping Experience

Tạo app shell + các màn hình nền tảng: home, khám phá món, recipes, product/catalog, product detail, saved content, cart draft, AI conversation/meal planner, profile. Future flows: internal checkout hoặc external redirect có cấu hình.

**UX điển hình:** “Nhà 4 người tối nay ăn gì trong 200.000đ?” → AI hiểu yêu cầu → gọi API món/SKU → trả thực đơn, nguyên liệu, khoảng giá nếu có dữ liệu → UI hiển thị meal cards/product cards → người dùng sửa lựa chọn → tạo danh sách mua/giỏ hàng nháp và xác nhận trước khi ghi.

**Yêu cầu giao diện:** header và AI widget hiện từ lần render đầu, sticky/fixed ổn định khi cuộn, không che CTA, chat drawer mở rộng, conversation giữ được khi navigation, responsive tablet/mobile, loading/error/empty states, keyboard-accessible. GSAP/ScrollTrigger/3D chỉ dùng hợp lý, không cản AI hoặc hiệu năng; `prefers-reduced-motion`, image fallback, không hiện góc 3D/texture lỗi.

### 6.2. B2B — AI Procurement Workspace

Trang nền tảng: B2B landing, catalog, partner profile, org switch, RFQ drafts, quotation workspace, orders, contract/document areas, procurement copilot. Thiết kế theo visual Food Solutions reference nhưng cải thiện khả năng thao tác nghiệp vụ.

**UX điển hình:** “Cần nguyên liệu cho 500 suất ăn trong 3 ngày” → AI hỏi thông tin thiếu → truy vấn catalog/bảng giá theo organization → tạo bảng định lượng có thể sửa → RFQ nháp → user có quyền xác nhận. Không tự cam kết giá, gửi đơn chính thức hoặc đọc dữ liệu tổ chức khác.

### 6.3. Creator — AI Affiliate & Content Studio

Trang nền tảng: dashboard, profile, marketplace, campaigns, affiliate links, analytics, commission/payout placeholders theo contract, AI content workspace, script editor, media job list.

**UX điển hình:** Chọn SKU → “Tạo video review 30 giây” → AI viết hook/script/storyboard/caption/CTA có dữ liệu sản phẩm đáng tin → editor chỉnh sửa & lưu bản nháp; tương lai mở rộng image/video/voice provider. Không giả vờ đã xuất video MP4 khi chưa có provider.

### 6.4. Admin — Unified Management & AI Ops

Thiết kế mới: overview, users/roles/orgs, products/categories, inventory, partners, creators/campaigns, orders, finance/commission, knowledge base, AI models/agents, tracing/cost, settings, audit logs. Dashboard số liệu có trạng thái mock/seed rõ nếu chưa có dữ liệu thật.

**UX điển hình:** Admin hỏi “Doanh thu theo kênh tuần này?” → chỉ gọi authorized reporting APIs và render cards/tables/charts. Không cho LLM chạy SQL tự do trên DB production.

### 6.5. Shared UI + AI UI component packages

`packages/ui`: buttons, fields, sidebar/header, cards, table, charts, dialogs, skeleton, feedback, design tokens, responsive layout, accessibility.

`packages/ai-ui`:

- `AiAssistantWidget`, `AiWorkspace`, `AiConversationPanel`, `AiPromptSuggestions`
- `AiStreamingResponse`, `AiToolExecutionStatus`, `AiActionConfirmation`, `AiSourceCitation`
- `AiProductCard`, `AiRecipeCard`, `AiMealPlanCard`, `AiCartDraft`
- `AiRFQDraft`, `AiScriptEditor`, `AiAnalyticsResult`, `AiMediaUploader`, `AiErrorFallback`

**Generative UI security:** LLM trả **structured JSON** → Pydantic/Zod validation → allowlisted React Component Registry → tương tác người dùng → backend authorization + idempotency + audit. Không render JSX/HTML/script do model tự sinh. Schemas phải có version.

### 6.6. AI context-awareness

Frontend gửi các context identifiers tối thiểu như `portal`, `route`, `product_id`, `campaign_id`, `active_org_id`. Backend **tự kiểm tra** role, org membership và tải dữ liệu có thẩm quyền; không tin client-submitted permission/role. Chat phải có state machine rõ cho `idle → submitting → streaming/tool-running → waiting-confirmation → completed/error`.

---

## 7. FASTAPI BACKEND — MODULAR MONOLITH

Module boundaries:

- **Identity:** users, auth, sessions, roles, permissions, organizations, memberships, audit.
- **Commerce:** products, variants, media, categories, pricing, inventory, carts, orders, promotions, sales channels, payments & shipping adapters.
- **B2B:** businesses, partner profiles, RFQ, quotations, purchase orders, contract metadata, pricing rules.
- **Affiliate:** creator profiles, campaigns, links, attribution, commissions, payouts, anti-fraud hooks.
- **CRM:** customers, preferences, customer support, interactions, notifications.
- **Admin:** configuration, reporting APIs, operational controls.
- **AI:** Gateway, agents, tools, RAG, conversations, memory, usage/cost, evaluations, approval queue.

Phase 01 cần **module skeleton với contracts, health, dữ liệu nền tảng, auth/RBAC cơ bản, catalog read + cart draft, AI endpoints**, không cần hoàn thiện toàn bộ commerce feature set.

Chuẩn hóa REST `/api/v1`, Pydantic validation, OpenAPI, error model, pagination, idempotency keys với write nhạy cảm, transactions, Alembic migrations, integration tests. Frontend dùng generated/typed API client khi phù hợp.

---

## 8. POSTGRESQL + PGVECTOR — DATA ARCHITECTURE

Một PostgreSQL instance dùng chung. Thiết kế ERD sơ bộ theo domain:

| Domain | Bảng/đối tượng gợi ý |
|---|---|
| Identity | users, roles, permissions, user_roles, organizations, memberships, sessions |
| Commerce | products, product_variants, categories, media, price_lists, prices, inventory, carts, cart_items, orders, order_items |
| B2B | business_profiles, rfqs, quotations, purchase_orders, contracts |
| Affiliate | creator_profiles, campaigns, affiliate_links, attributions, commissions, payouts |
| CRM | customer_profiles, interactions, notifications, tickets |
| AI | ai_sessions, ai_messages, workflow checkpoints, knowledge_documents, knowledge_chunks, embeddings, usage, approvals |
| System | audit_logs, system_settings, webhooks, background_jobs |

Dùng UUID/indexes/unique constraints/FKs/transactions hợp lý; có `created_at`, `updated_at`, `organization_id` nơi phù hợp. Tổ chức theo schemas domain nếu có lợi ích vận hành rõ; tránh làm quá phức tạp.

**Multi-tenancy:** kiểm tra quyền và `organization_id` ở backend; đánh giá PostgreSQL RLS nếu dùng và thiết kế pooling/session context an toàn. Test bắt buộc: B2B Org A không đọc/sửa dữ liệu Org B dù gọi API trực tiếp. AI retrieval cũng filter theo quyền, không chỉ lọc sau khi LLM trả lời.

Giá và tồn kho là dữ liệu authoritative lấy từ services, không từ chat memory. Với nguồn dữ liệu bên ngoài cần metadata freshness/source.

---

## 9. CENTRAL AI PLATFORM — PHẢI CÓ NGAY TỪ PHASE 01

### 9.1. AI Gateway

FastAPI layer quản lý tất cả yêu cầu AI của bốn cổng:

- Provider Registry, Model Registry, model capability flags.
- AuthN/AuthZ, per-user/org/portal/agent quotas.
- Timeout, retry/backoff, fallback **chỉ với capabilities tương thích**.
- Streaming SSE, structured outputs, tool calling.
- Token/latency/cost logs, AI budgets, cache khi hợp lý.
- Privacy: minimize PII, retention/consent, vendor policies, audit.
- Graceful degradation khi OpenRouter không khả dụng.

### 9.2. OpenRouter và multimodal providers

OpenRouter là **primary chat/reasoning/multimodal API provider** nếu model cụ thể hỗ trợ. Tách interfaces:

- `ChatModelProvider` / `StreamingChatModelProvider`
- `EmbeddingProvider`
- `VisionProvider`
- `ImageGenerationProvider`
- `VideoGenerationProvider`
- `SpeechToTextProvider` / `TextToSpeechProvider`

Không giả định OpenRouter hỗ trợ mọi modality, structured output, tools hoặc giá cố định. Khi không có API key, expose “AI not configured” + provider test double riêng biệt có nhãn test, **không được gọi đó là AI thật**. Không gọi provider trả phí tự động.

### 9.3. LangGraph orchestration

Xây dựng registry cho agent/workflow/tool, state model, checkpointing và human approval. **LangGraph dành cho tác vụ có nhiều bước / workflow states**; tác vụ đơn giản có thể gọi model trực tiếp.

**Danh sách target agents (định nghĩa contracts, không cần hoàn thiện trong Phase 01):**

- B2C: Food Concierge, Meal Planner, Nutrition Knowledge, Food Vision.
- B2B: Procurement, RFQ, Document Intelligence, Demand Forecast Advisor.
- Creator: Content Creator, Affiliate Advisor, Trend Research, Media Production.
- Admin: Analytics, Marketing, Customer Support, Operations.

**Tool Registry mẫu:**

`search_products`, `get_product_details`, `check_inventory`, `get_price`, `search_recipes`, `create_meal_plan_draft`, `create_cart_draft`, `get_partner_catalog`, `create_rfq_draft`, `get_campaigns`, `get_creator_metrics`, `search_knowledge`, `get_authorized_analytics`.

Phân nhóm tool: **read-only**, **draft**, **business write**, **financial/sensitive**. Mọi tool phải có input/output schema, least-privilege permission, timeout, error handling, audit; writes cần approval khi cần. **AI không được tự động thanh toán/duyệt hoa hồng/xuất bản/quyết định hợp đồng.**

### 9.4. RAG & Memory

RAG pipeline: **Upload → Object Storage → Celery ingestion → Parsing/OCR optional → Chunking → Embedding Provider → pgvector + full-text → Hybrid Retrieval → Org/permission filters → cited grounded answer**.

Nguồn tri thức: Products/Recipes, Nutrition, B2B, Creator, Internal Policies, Customer Support. Metadata: document ID, source, version, owner, organization, access scope, processed status, embedding model/dimension. Thiết kế reindex & deletion. Embeddings phải có model/dimension nhất quán theo index.

Phân biệt **conversation history**, **LangGraph checkpoint**, **preferences**, **persistent knowledge**, **current business context**, **ephemeral Redis cache**. Không lưu dữ liệu nhạy cảm một cách không cần thiết; không coi Redis là nơi lưu bền vững duy nhất.

### 9.5. Async AI & media jobs

Chuẩn hóa job lifecycle: `queued → processing → completed / failed / cancelled`. Celery quản lý document/embedding/media/analytics jobs với retries, idempotency và status API. File lớn lưu Object Storage; Redis không làm file store. Video generation sử dụng provider chuyên biệt, **không render nặng/GPU trên Lightsail 16GB**.

### 9.6. AI observability

Langfuse (tùy cấu hình), correlation IDs, tracing model calls/tools, latency, token/cost, versioned prompts, evaluations, error budgets. Tạo hướng kiểm thử jailbreak/prompt injection/tool misuse/PII leaks/tenant data isolation.

---

## 10. LOCAL-FIRST DOCKER — MÔI TRƯỜNG PHẢI CHẠY THẬT

**Ưu tiên Windows 11 + Docker Desktop + WSL2 + VS Code**, đồng thời hỗ trợ Docker Linux. Không yêu cầu AWS account ở local.

### 10.1. Containers

- `nginx`
- `b2c-web`
- `b2b-web`
- `creator-web`
- `admin-web`
- `api`
- `worker`
- `postgres` (pgvector enabled)
- `redis`
- `minio` hoặc local S3-compatible equivalent có bảo trì/giấy phép phù hợp.

OpenRouter/Langfuse là external services; không bắt buộc self-host Langfuse trên local.

### 10.2. Ports & NGINX

Các giá trị development gợi ý: B2C `localhost:3000`, B2B `:3001`, Creator `:3002`, Admin `:3003`, FastAPI `:8000`, NGINX gateway `:8080`. Cho phép cấu hình lại; hỗ trợ `.localhost` subdomains hoặc path routing được ghi rõ. **Ưu tiên same-origin reverse proxy** cho các API để đơn giản hóa cookie/CORS, không hard-code `localhost` trong source.

Container-to-container dùng Compose service DNS; không dùng host-only URL giữa containers. Chỉ expose DB/Redis/MinIO console ở local khi cần và bind `127.0.0.1`; production không public.

### 10.3. Docker artifacts

- `compose.yaml` — common.
- `compose.dev.yaml` — development binds, hot reload.
- `compose.prod.yaml` — standalone production images, limits, restart/health.
- Multi-stage Dockerfiles, `.dockerignore`, named volumes, readiness checks, health checks, environment templates, log rotation, internal networks.
- Next.js standalone production output; Uvicorn production process không dùng `--reload`.
- Database persistence, migration entrypoint có kiểm soát, seed data development độc lập.

Các lệnh phải chạy được và được ghi trong README:

```bash
docker compose -f compose.yaml -f compose.dev.yaml up --build

docker compose -f compose.yaml -f compose.dev.yaml ps

docker compose -f compose.yaml -f compose.prod.yaml config
```

Tách internal storage endpoint và presigned URLs mà browser truy cập được. Có test upload/download local.

### 10.4. Local smoke test bắt buộc

- 4 ứng dụng Next.js load qua route/gateway.
- NGINX định tuyến đúng.
- API health/ready và OpenAPI hoạt động.
- PostgreSQL + pgvector active; Alembic migrate được.
- Redis & Celery xử lý một job thử nghiệm.
- Object storage upload/download được, metadata trong DB.
- Frontend gọi FastAPI thực tế.
- Basic auth/RBAC và test tenant isolation hoạt động.
- Chat/AI workflow foundation trả SSE/structured result; provider test double phải được phân biệt rõ.
- Nếu được phép cấu hình API key, **một** end-to-end inference OpenRouter thực tế; nếu không, báo là `NOT VERIFIED WITH LIVE PROVIDER`.
- Restart services không làm mất database/storage volumes.
- Production Compose `config` hợp lệ và images production build được.

---

## 11. AWS TARGET — CHỈ THIẾT KẾ, KHÔNG DEPLOY Ở PHASE 01

**Target ban đầu:** AWS Lightsail Linux **16GB RAM**, NGINX, bốn Next.js app, FastAPI, Redis, Celery, PostgreSQL + pgvector **cùng một máy**; S3 cho ảnh/video/PDF; OpenRouter AI qua API; CloudFront Pro đứng trước NGINX; basic CloudWatch và Langfuse theo cấu hình. **Không mặc định dùng RDS** (nhưng chuẩn bị `DATABASE_URL` để tách sau này).

### 11.1. Portability requirements

Cùng source, cùng production Docker images; production khác ở **environment**, domains, TLS, origin/CDN, secrets, object storage provider, persistence, backup, monitoring và sizing. Không viết business code riêng cho AWS.

| Layer | Local | AWS target |
|---|---|---|
| Frontend | Docker Next.js | Docker Next.js trên Lightsail |
| API | Docker FastAPI | Docker FastAPI trên Lightsail |
| DB | PostgreSQL container | PostgreSQL trên Lightsail; RDS là lựa chọn mở rộng |
| Queue | Redis + Celery | Redis + Celery trên Lightsail |
| Proxy | Docker NGINX | NGINX origin sau CloudFront |
| Files | MinIO / S3-compatible | Amazon S3 |
| AI | OpenRouter API | OpenRouter API |
| CDN | Không bắt buộc | CloudFront Pro |
| Observability | Local logs/optional Langfuse | CloudWatch + Langfuse |

### 11.2. Domain/DNS/TLS

Ví dụ các hostname **chưa được coi là đã sở hữu**: `fudii.com.vn`, `b2b.fudii.com.vn`, `creator.fudii.com.vn`, `admin.fudii.com.vn`, `api.fudii.com.vn`. Thiết kế domain-configurable. **Kiểm chứng thực tế** giới hạn CloudFront Pro/distribution/hostnames/origin policies, không mặc định một distribution chứa được mọi tên miền và routing nếu chưa xác thực. Đảm bảo TLS browser→CDN và CDN→origin; giới hạn bypass origin.

### 11.3. Resource budget và vận hành

Lập bảng RAM/CPU dự kiến cho 4 Next.js, FastAPI, PostgreSQL, Redis, Celery, NGINX, Linux overhead, headroom; không tự khẳng định concurrent users trước khi load test. Thiết kế backup PostgreSQL **độc lập** với Lightsail snapshots và diễn tập restore; object storage backups/versioning theo policy. Có CI/CD, migration/rollback, logs, monitoring, alerting tối thiểu. Không mặc định Kubernetes, Kafka, Elasticsearch, GPU.

### 11.4. Di chuyển dữ liệu thực tế

Đổi `STORAGE_PROVIDER=minio → s3` **không tự chuyển file cũ**; cần migration objects + verification. PostgreSQL cần dump/restore/replication plan + kiểm tra pgvector, roles/indexes/consistency. Test lại cookies cross-subdomain, CORS/CSRF, storage presigned URLs, background workers và cache. Viết runbook, **chưa thực thi**.

---

## 12. SECURITY & GOVERNANCE

- Auth dùng chung nhưng scope đúng từng portal, role và organization.
- Password hashing an toàn, secure session/refresh lifecycle, MFA-ready Admin.
- CSRF protection nếu dùng cookie authentication; CORS allowlist; secure headers.
- RBAC tại backend cho mọi endpoint/tool; optional Postgres RLS cần thiết kế connection-context cẩn thận.
- Validation dữ liệu nhập, upload type/size, S3 private mặc định, short-lived signed URLs.
- Webhook signature, idempotency, audit quan trọng, data minimization, retention, privacy.
- Không truyền nhầm thông tin nhạy cảm sang model/provider; prompt injection defense, data exfiltration mitigation, human approval.
- Secret management; không commit `.env` hoặc keys; production DB/Redis không public.
- AI provider outages không được chặn trải nghiệm commerce cốt lõi.

---

## 13. DELIVERABLES BẮT BUỘC

Tạo tài liệu Markdown theo cây `docs/`:

1. `architecture/SYSTEM_OVERVIEW.md` — context, goals, non-goals, assumptions.
2. `architecture/C4_ARCHITECTURE.md` — Context, Container, Component diagrams (Mermaid).
3. `architecture/DOMAIN_BOUNDARIES.md` — modules, ownership, dependency rules.
4. `architecture/MONOREPO_STRUCTURE.md` — repo, packages, conventions.
5. `database/DATABASE_ERD.md` — ERD, indexes, tenancy và migrations.
6. `security/AUTH_RBAC_ARCHITECTURE.md` — auth/roles/org isolation.
7. `backend/API_ARCHITECTURE.md` — contracts, endpoints, error schema.
8. `frontend/HTML_REFERENCE_AUDIT.md` — audit đủ ba HTML.
9. `frontend/AI_NATIVE_UX_ARCHITECTURE.md` — UX strategy, wireflows.
10. `frontend/SCREEN_MAP_AND_USER_JOURNEYS.md` — B2C/B2B/Creator/Admin.
11. `frontend/DESIGN_SYSTEM.md` — tokens, reusable components, responsive.
12. `frontend/AI_UI_COMPONENT_CONTRACTS.md` — Generative UI schemas, states.
13. `ai/AI_PLATFORM_ARCHITECTURE.md` — gateway, adapters, LangGraph, tools.
14. `ai/RAG_MEMORY_AND_EVALUATION.md` — RAG, permissions, retention, tests.
15. `deployment/DOCKER_LOCAL_SETUP.md` — Windows/WSL2 commands, troubleshooting.
16. `deployment/AWS_TARGET_ARCHITECTURE.md` — Lightsail/CloudFront/S3.
17. `deployment/LOCAL_TO_AWS_MIGRATION.md` — data migration + deployment runbook.
18. `deployment/RESOURCE_CAPACITY.md` — Lightsail RAM/CPU budget.
19. `security/SECURITY_ARCHITECTURE.md` — threat model, controls.
20. `architecture/IMPLEMENTATION_ROADMAP.md` — phased plan, dependencies, acceptance.
21. `tests/TEST_PLAN.md` (hoặc `docs/TEST_PLAN.md`) — smoke/integration/E2E/security.
22. ADRs cho các quyết định quan trọng, có alternatives và trade-offs.

Sơ đồ Mermaid tối thiểu: overall system, Docker topology, AWS topology, modular backend, AI request/tool dataflow, RAG pipeline, auth/session, tenancy, local-to-AWS migration.

**Tài liệu phải khớp với code thực tế**, không mô tả chức năng như đã chạy khi mới ở mức thiết kế.

---

## 14. PHASE 01 EXECUTION PLAN — LÀM TRỌN GÓI TRONG REPO

### Step 1 — Repository & environment audit

Kiểm tra git status, các file, package manifests, Docker/Compose, WSL2, Node, Python, ports; tìm ba HTML; backup/không ghi đè nguồn gốc. Kiểm tra quyền sử dụng assets và external dependencies. Ghi phát hiện.

### Step 2 — Architecture design

Hoàn thành C4, module boundaries, data contracts, AI Gateway, frontend screen map, Docker topology, AWS target, ADRs. Chốt những giả định chưa được xác nhận trong một `ASSUMPTIONS.md` để không ngăn việc dựng foundation.

### Step 3 — Monorepo scaffold

Khởi tạo 4 Next.js apps, shared packages, FastAPI, worker, lint/typecheck/test/format, env templates. Dựng layouts đầu tiên tương ứng 4 cổng, kế thừa design references đã audit.

### Step 4 — Docker foundation

Compose/NGINX/Postgres+pgvector/Redis/Celery/MinIO, networks/volumes/health checks; local startup và production build. Hạn chế tài nguyên, script init/seed/migration.

### Step 5 — Backend & AI foundations

Auth/RBAC/organizations cơ bản; catalog seed read, cart draft; storage adapter; AI Gateway registry, OpenRouter adapter, tool registry, LangGraph sample workflow, SSE endpoint, conversations, simple RAG ingest/retrieve test nếu có embedding provider hoặc test adapter rõ nhãn.

### Step 6 — AI-Native frontend foundations

Dùng ba HTML Marketing làm visual reference; xây dựng **component-based Next.js screens** thực sự responsive, có AI widget/workspace, typed API client và structured UI result rendering. Admin thiết kế mới; các chức năng chưa hoàn thiện có disabled/coming-soon state trung thực, không fake success.

### Step 7 — End-to-end vertical slice

**Luồng mẫu bắt buộc:**

1. B2C user vào trang, có AI entry point ngay.
2. User hỏi “Gợi ý bữa tối cho 3 người dưới 200.000đ”.
3. Next.js gửi request đến FastAPI cùng verified session/context.
4. AI workflow gọi `search_products` và/hoặc `search_recipes` từ dữ liệu development seed của PostgreSQL.
5. AI Gateway gọi OpenRouter nếu key được cung cấp/được phép; nếu không, sử dụng **test provider riêng** và ghi rõ live AI chưa được kiểm thử.
6. Backend trả schema `meal_recommendation` có source IDs và budget uncertainty.
7. React render cards và action; user sửa chọn món/thành phần.
8. Backend tạo `cart_draft` hoặc shopping-list draft sau xác nhận.
9. Log trace, lỗi, timing, provider mode; validate RBAC.

Không giả định có sản phẩm thật hoặc giá đảm bảo trong seed. Demo phải hiện nhãn development.

### Step 8 — Validation & handover

Chạy tests, kiểm tra compose health, chụp screenshot giao diện khi có browser automation, viết README khởi động/tắt/reset/test; production config validation và runbook AWS **chỉ mô phỏng/config**, không deploy.

---

## 15. ACCEPTANCE CRITERIA — KHÔNG ĐƯỢC BỎ QUA

- [ ] Có báo cáo audit **đủ ba file HTML** và bảng KEEP/IMPROVE/REDESIGN/REPLACE/DEFER.
- [ ] Có thiết kế tổng thể C4, domain boundaries, ERD, auth/RBAC, AI, Docker, AWS target.
- [ ] Có monorepo chạy được với **bốn Next.js apps** và **một FastAPI backend**.
- [ ] Bốn frontend có giao diện nền tảng **kế thừa đúng reference** nhưng đã AI-Native, không iframe HTML.
- [ ] Admin có layout quản trị và role-aware navigation.
- [ ] Chạy Docker Compose local (Windows/WSL2) thành công, đúng health checks.
- [ ] NGINX định tuyến 4 frontends/API đúng; typed API client gọi backend thật.
- [ ] PostgreSQL + pgvector + Alembic chạy, dữ liệu tồn tại qua restart.
- [ ] Redis và Celery chạy được một background task.
- [ ] Object Storage Adapter upload/download được trên local, sẵn S3 provider config.
- [ ] Auth/RBAC + tenant isolation API test đạt, AI tool không vượt quyền user.
- [ ] AI Gateway, model/provider registry, tools & LangGraph foundation hoạt động.
- [ ] Có một UI AI structured response, SSE/streaming/error states, user action confirmation.
- [ ] Có **ít nhất một vertical slice end-to-end**. Báo rõ test-double hay real OpenRouter.
- [ ] Không lộ keys; không expose PostgreSQL/Redis ở production topology.
- [ ] `compose.prod.yaml` validate, production images build được; **chưa deploy AWS**.
- [ ] Có RAM/CPU budget Lightsail 16GB và migration runbook PostgreSQL + object files.
- [ ] Có unit/integration/smoke tests và báo cáo kết quả thực sự chạy.
- [ ] Docs và README phản ánh đúng code, có startup/test/backup basics và những việc còn thiếu.

---

## 16. QUY TẮC BÁO CÁO VÀ TRIỂN KHAI CỦA CODING AGENT

- **Bắt đầu làm ngay trên repository hiện tại**, không dừng lại ở một kế hoạch lý thuyết.
- Với yêu cầu chưa đủ thông tin kinh doanh, chọn thiết kế cấu hình linh hoạt và ghi `ASSUMPTIONS.md`; không tự khẳng định business policy đã được chốt.
- **Không xóa hoặc overwrite ba HTML gốc**; giữ trong `design-references/` hoặc trỏ đến vị trí hiện hữu, tránh copy sai hoặc mất nguồn.
- Sau mỗi bước ghi: files changed, commands executed, test results, blockers/limitations, next step.
- Không đánh tráo “API adapter scaffold” thành “AI model đang chạy”.
- Không thêm hạ tầng/công cụ tốn phí hoặc tăng độ phức tạp nếu không cần Phase 01.
- Không deploy hay tiêu tiền trên AWS; không gọi OpenRouter trả phí nếu chưa có quyền và cấu hình.
- Nếu môi trường không có Docker daemon/browser/API key, vẫn hoàn thiện những phần có thể làm, ghi rõ kiểm thử nào **NOT EXECUTED** và hướng dẫn tự xác minh.
- Ưu tiên sự chính xác, bảo mật, hiệu năng, tài liệu đồng nhất và việc chuyển AWS nhanh hơn số lượng màn hình/badge/animations.

**BẮT ĐẦU NGAY TỪ STEP 1: kiểm tra repository và ba HTML gốc, sau đó lập kiến trúc thống nhất và dựng foundation Docker Local theo thứ tự đã định.**
