// Typed Admin CMS, MinIO Media & SEO API Client cho Web Admin (dùng lại `apiFetch` & `ApiError` của `@fudii/api-client`).
// - Tuân thủ docs/architecture/cms-api-contract.md & CONTRACTS.md:
//   + Save Draft / Preview / Publish / Unpublish / Revision History / Rollback.
//   + Optimistic Concurrency (`expected_version` + `If-Match`) → nhận diện lỗi 409 / 412 xung đột đồng thời.
//   + Idempotency-Key cho mọi lệnh publish/unpublish/rollback.
//   + MinIO Presigned Upload URL với theo dõi tiến độ thực (XMLHttpRequest) và hỗ trợ hủy (AbortSignal).
// - Tuyệt đối KHÔNG giả lập thành công khi Backend chưa xác nhận 2xx.
import { apiFetch, ApiError, CSRF_HEADER } from "@fudii/api-client";

export interface CmsRevisionMeta {
  revision_id: string;
  version: number;
  status: "draft" | "in_review" | "approved" | "published" | "archived";
  updated_at: string;
  updated_by?: string | null;
  published_at?: string | null;
  note?: string | null;
}

export interface CmsDraftResponse<T = Record<string, unknown>> {
  id: string;
  slug: string;
  version: number;
  status: "draft" | "published" | "unpublished";
  revision_id?: string;
  published_version?: number | null;
  updated_at: string;
  content: T;
}

export interface CmsPublishResponse {
  id: string;
  published_revision_id: string;
  version: number;
  published_at: string;
  propagation_status: "pending" | "revalidated" | "failed";
}

export interface PartnerLogoRecord {
  id: string;
  name: string;
  group: "customer" | "retail_chain";
  imageUrl: string;
  darkBg: boolean;
  rightsApproved: boolean;
  enabled: boolean;
  order: number;
  version?: number;
}

export interface MediaVariant {
  label: string;
  url: string;
  width: number;
  height: number;
  format: string;
}

export interface MediaAsset {
  id: string;
  filename: string;
  url: string;
  mime_type: string;
  size_bytes: number;
  width?: number | null;
  height?: number | null;
  alt_text: string;
  focal_x?: number | null;
  focal_y?: number | null;
  rights_approved: boolean;
  variants?: MediaVariant[];
  created_at: string;
}

export interface PresignedUploadResponse {
  media_id: string;
  upload_url: string;
  public_url: string;
  method?: "PUT" | "POST";
  headers?: Record<string, string>;
  fields?: Record<string, string>;
  expires_at: string;
}

export interface SeoRecordInput {
  seo_title: string | null;
  meta_description: string | null;
  canonical_url?: string | null;
  social_image_url: string | null;
  og_title?: string | null;
  og_description?: string | null;
  noindex: boolean;
  expected_version?: number;
}

export interface SeoRecordResponse extends SeoRecordInput {
  entity_type: string;
  slug: string;
  version: number;
  updated_at: string;
}

export type CmsEntityType =
  | "page"
  | "solution"
  | "recipe"
  | "article"
  | "ecatalogue"
  | "category"
  | "product"
  | "company";

export function createIdempotencyKey(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}

export function isConflictError(err: unknown): boolean {
  return err instanceof ApiError && (err.status === 409 || err.status === 412);
}

export function isPermissionError(err: unknown): boolean {
  return err instanceof ApiError && (err.status === 401 || err.status === 403);
}

export function describeCmsError(err: unknown, actionLabel: string): string {
  if (err instanceof ApiError) {
    if (err.status === 401) return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
    if (err.status === 403)
      return `Tài khoản của bạn chưa có quyền thực hiện "${actionLabel}" (HTTP 403).`;
    if (err.status === 404)
      return `Endpoint Backend cho "${actionLabel}" chưa được triển khai hoặc không tìm thấy (HTTP 404).`;
    if (err.status === 409 || err.status === 412)
      return "Xung đột phiên bản (HTTP 409/412): có người khác vừa lưu thay đổi mới hơn. Hãy tải lại phiên bản mới nhất trước khi lưu đè.";
    if (err.status === 422 || err.status === 400) return `Dữ liệu không hợp lệ: ${err.message}`;
    if (err.status >= 500) return `Máy chủ Backend gặp lỗi (${err.status}): ${err.message}`;
    return err.message;
  }
  if (err instanceof Error) return err.message;
  return `Không thể kết nối Backend để ${actionLabel}.`;
}

// ---- 1. Landing Page & Structured Pages ----
export function getAdminPageDraft<T = Record<string, unknown>>(slug: string) {
  return apiFetch<CmsDraftResponse<T>>(`/admin/pages/${encodeURIComponent(slug)}/draft`);
}

export function saveAdminPageDraft<T = Record<string, unknown>>(
  slug: string,
  payload: { content: T; expected_version?: number; note?: string },
) {
  return apiFetch<CmsDraftResponse<T>>(`/admin/pages/${encodeURIComponent(slug)}/draft`, {
    method: "PUT",
    headers: payload.expected_version !== undefined ? { "If-Match": String(payload.expected_version) } : undefined,
    body: JSON.stringify(payload),
  });
}

export function publishAdminPage(
  slug: string,
  payload: { revision_id?: string; expected_version?: number },
) {
  return apiFetch<CmsPublishResponse>(`/admin/pages/${encodeURIComponent(slug)}/publish`, {
    method: "POST",
    headers: { "Idempotency-Key": createIdempotencyKey(`publish-page-${slug}`) },
    body: JSON.stringify(payload),
  });
}

export function unpublishAdminPage(slug: string, payload: { expected_version?: number }) {
  return apiFetch<{ status: string; version: number }>(
    `/admin/pages/${encodeURIComponent(slug)}/unpublish`,
    {
      method: "POST",
      headers: { "Idempotency-Key": createIdempotencyKey(`unpublish-page-${slug}`) },
      body: JSON.stringify(payload),
    },
  );
}

export function getAdminPageRevisions(slug: string) {
  return apiFetch<CmsRevisionMeta[]>(`/admin/pages/${encodeURIComponent(slug)}/revisions`);
}

export function rollbackAdminPage(
  slug: string,
  payload: { revision_id: string; expected_version?: number },
) {
  return apiFetch<CmsPublishResponse>(`/admin/pages/${encodeURIComponent(slug)}/rollback`, {
    method: "POST",
    headers: { "Idempotency-Key": createIdempotencyKey(`rollback-page-${slug}`) },
    body: JSON.stringify(payload),
  });
}

// ---- 2. Site Settings (Header, Footer, Contact, Social, Default SEO, AI Widget) ----
export function getAdminSiteSettings<T = Record<string, unknown>>() {
  return apiFetch<{ version: number; updated_at: string; settings: T }>("/admin/site-settings");
}

export function saveAdminSiteSettings<T = Record<string, unknown>>(payload: {
  settings: T;
  expected_version?: number;
}) {
  return apiFetch<{ version: number; updated_at: string; settings: T }>("/admin/site-settings", {
    method: "PUT",
    headers: payload.expected_version !== undefined ? { "If-Match": String(payload.expected_version) } : undefined,
    body: JSON.stringify(payload),
  });
}

// ---- 3. Partner Logos CRUD ----
export function listAdminPartnerLogos() {
  return apiFetch<PartnerLogoRecord[]>("/admin/partner-logos");
}

export function createAdminPartnerLogo(input: Omit<PartnerLogoRecord, "id" | "order" | "version">) {
  return apiFetch<PartnerLogoRecord>("/admin/partner-logos", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateAdminPartnerLogo(id: string, input: Partial<PartnerLogoRecord>) {
  return apiFetch<PartnerLogoRecord>(`/admin/partner-logos/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function deleteAdminPartnerLogo(id: string) {
  return apiFetch<null>(`/admin/partner-logos/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function reorderAdminPartnerLogos(ids: string[]) {
  return apiFetch<{ status: string }>("/admin/partner-logos/reorder", {
    method: "PATCH",
    body: JSON.stringify({ ids }),
  });
}

// ---- 4. Domain Content (Solutions, Recipes, Articles [Tin thị trường + Góc Ẩm Thực], eCatalogue, Categories, Products, Suppliers) ----
export function saveContentDraft<T = Record<string, unknown>>(
  entityType: CmsEntityType,
  slug: string,
  payload: { data: T; expected_version?: number; note?: string },
) {
  return apiFetch<CmsDraftResponse<T>>(
    `/admin/content/${encodeURIComponent(entityType)}/${encodeURIComponent(slug)}/revisions`,
    {
      method: "POST",
      headers:
        payload.expected_version !== undefined
          ? { "If-Match": String(payload.expected_version) }
          : undefined,
      body: JSON.stringify(payload),
    },
  );
}

export function publishContentEntity(
  entityType: CmsEntityType,
  slug: string,
  payload: { revision_id?: string; expected_version?: number },
) {
  return apiFetch<CmsPublishResponse>(
    `/admin/content/${encodeURIComponent(entityType)}/${encodeURIComponent(slug)}/publish`,
    {
      method: "POST",
      headers: { "Idempotency-Key": createIdempotencyKey(`publish-${entityType}-${slug}`) },
      body: JSON.stringify(payload),
    },
  );
}

export function unpublishContentEntity(
  entityType: CmsEntityType,
  slug: string,
  payload: { expected_version?: number },
) {
  return apiFetch<{ status: string; version: number }>(
    `/admin/content/${encodeURIComponent(entityType)}/${encodeURIComponent(slug)}/unpublish`,
    {
      method: "POST",
      headers: { "Idempotency-Key": createIdempotencyKey(`unpublish-${entityType}-${slug}`) },
      body: JSON.stringify(payload),
    },
  );
}

export function getContentRevisions(entityType: CmsEntityType, slug: string) {
  return apiFetch<CmsRevisionMeta[]>(
    `/admin/content/${encodeURIComponent(entityType)}/${encodeURIComponent(slug)}/revisions`,
  );
}

export function rollbackContentEntity(
  entityType: CmsEntityType,
  slug: string,
  payload: { revision_id: string; expected_version?: number },
) {
  return apiFetch<CmsPublishResponse>(
    `/admin/content/${encodeURIComponent(entityType)}/${encodeURIComponent(slug)}/rollback`,
    {
      method: "POST",
      headers: { "Idempotency-Key": createIdempotencyKey(`rollback-${entityType}-${slug}`) },
      body: JSON.stringify(payload),
    },
  );
}

export function deleteContentEntity(entityType: CmsEntityType, slug: string) {
  return apiFetch<null>(
    `/admin/content/${encodeURIComponent(entityType)}/${encodeURIComponent(slug)}`,
    { method: "DELETE" },
  );
}

// ---- 5. MinIO Media Library & Presigned Direct Upload ----
export const ALLOWED_MEDIA_MIME_TYPES = new Set([
  "image/webp",
  "image/png",
  "image/jpeg",
  "image/avif",
  "application/pdf",
  "video/mp4",
]);

export const MAX_MEDIA_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export function validateMediaFile(file: File): string | null {
  if (!ALLOWED_MEDIA_MIME_TYPES.has(file.type)) {
    return `Định dạng "${file.type || file.name}" chưa được hỗ trợ. Chỉ chấp nhận WebP, PNG, JPEG, AVIF, PDF hoặc MP4.`;
  }
  if (file.size <= 0 || file.size > MAX_MEDIA_SIZE_BYTES) {
    return `Dung lượng file vượt quá giới hạn 25 MB (${(file.size / 1024 / 1024).toFixed(1)} MB).`;
  }
  return null;
}

export function listAdminMedia(params: { q?: string; mime?: string; limit?: number } = {}) {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.mime) sp.set("mime", params.mime);
  if (params.limit) sp.set("limit", String(params.limit));
  const qs = sp.toString();
  return apiFetch<{ items: MediaAsset[]; total: number }>(`/admin/media${qs ? `?${qs}` : ""}`);
}

export function requestPresignedMediaUpload(input: {
  filename: string;
  mime_type: string;
  size_bytes: number;
  alt_text: string;
  folder?: string;
}) {
  return apiFetch<PresignedUploadResponse>("/admin/media/presign", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function completePresignedMediaUpload(
  mediaId: string,
  input: {
    alt_text: string;
    width?: number;
    height?: number;
    focal_x?: number;
    focal_y?: number;
    rights_approved?: boolean;
  },
) {
  return apiFetch<MediaAsset>(`/admin/media/${encodeURIComponent(mediaId)}/complete`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateAdminMedia(
  mediaId: string,
  input: { alt_text?: string; focal_x?: number; focal_y?: number; rights_approved?: boolean },
) {
  return apiFetch<MediaAsset>(`/admin/media/${encodeURIComponent(mediaId)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteAdminMedia(mediaId: string) {
  return apiFetch<null>(`/admin/media/${encodeURIComponent(mediaId)}`, {
    method: "DELETE",
  });
}

/**
 * Tải trực tiếp file lên MinIO bằng Presigned URL (không đi qua Backend/Next.js),
 * hỗ trợ thanh tiến độ thực (%) và hủy giữa chừng bằng AbortSignal.
 */
export async function uploadFileToMinio(options: {
  file: File;
  altText: string;
  folder?: string;
  width?: number;
  height?: number;
  signal?: AbortSignal;
  onProgress?: (percent: number) => void;
}): Promise<MediaAsset> {
  const validationError = validateMediaFile(options.file);
  if (validationError) throw new Error(validationError);

  const presign = await requestPresignedMediaUpload({
    filename: options.file.name,
    mime_type: options.file.type,
    size_bytes: options.file.size,
    alt_text: options.altText,
    folder: options.folder,
  });

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const onAbort = () => {
      xhr.abort();
      reject(new DOMException("Đã hủy tải lên.", "AbortError"));
    };
    if (options.signal?.aborted) {
      onAbort();
      return;
    }
    options.signal?.addEventListener("abort", onAbort, { once: true });

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && evt.total > 0) {
        options.onProgress?.(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
      }
    };
    xhr.onload = () => {
      options.signal?.removeEventListener("abort", onAbort);
      if (xhr.status >= 200 && xhr.status < 300) {
        options.onProgress?.(100);
        resolve();
      } else {
        reject(new ApiError(xhr.status, `MinIO từ chối tải lên (HTTP ${xhr.status}).`));
      }
    };
    xhr.onerror = () => {
      options.signal?.removeEventListener("abort", onAbort);
      reject(new Error("Lỗi mạng khi tải file lên MinIO Storage."));
    };

    xhr.open(presign.method ?? "PUT", presign.upload_url, true);
    xhr.setRequestHeader("Content-Type", options.file.type);
    if (presign.headers) {
      for (const [k, v] of Object.entries(presign.headers)) {
        if (k.toLowerCase() !== "content-type" && k.toLowerCase() !== CSRF_HEADER) {
          xhr.setRequestHeader(k, v);
        }
      }
    }
    xhr.send(options.file);
  });

  return completePresignedMediaUpload(presign.media_id, {
    alt_text: options.altText,
    width: options.width,
    height: options.height,
    rights_approved: true,
  });
}

// ---- 6. SEO Metadata Editor ----
export function getAdminSeoRecord(entityType: string, slug: string) {
  return apiFetch<SeoRecordResponse>(
    `/admin/seo/${encodeURIComponent(entityType)}/${encodeURIComponent(slug)}`,
  );
}

export function saveAdminSeoRecord(entityType: string, slug: string, input: SeoRecordInput) {
  return apiFetch<SeoRecordResponse>(
    `/admin/seo/${encodeURIComponent(entityType)}/${encodeURIComponent(slug)}`,
    {
      method: "PUT",
      headers:
        input.expected_version !== undefined
          ? { "If-Match": String(input.expected_version) }
          : undefined,
      body: JSON.stringify(input),
    },
  );
}
