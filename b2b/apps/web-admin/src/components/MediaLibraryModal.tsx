import { Button } from "@fudii/ui/components/button";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  deleteAdminMedia,
  describeCmsError,
  listAdminMedia,
  updateAdminMedia,
  uploadFileToMinio,
  validateMediaFile,
  type MediaAsset,
} from "../lib/cms-api";

export interface MediaSelection {
  url: string;
  alt: string;
  width?: number | null;
  height?: number | null;
  assetId?: string;
}

function readImageDimensions(file: File): Promise<{ width?: number; height?: number }> {
  if (!file.type.startsWith("image/")) return Promise.resolve({});
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const dims = { width: img.naturalWidth, height: img.naturalHeight };
      URL.revokeObjectURL(objectUrl);
      resolve(dims);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({});
    };
    img.src = objectUrl;
  });
}

export function MediaLibraryPanel({
  folder = "cms",
  accept = "image/webp,image/png,image/jpeg,image/avif,application/pdf,video/mp4",
  onSelect,
  compact = false,
}: {
  folder?: string;
  accept?: string;
  onSelect?: (selection: MediaSelection) => void;
  compact?: boolean;
}) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [altText, setAltText] = useState("");
  const [progress, setProgress] = useState<number>(0);
  const [uploading, setUploading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(
    null,
  );
  const abortRef = useRef<AbortController | null>(null);

  const mediaQuery = useQuery({
    queryKey: ["admin-media", search],
    queryFn: () => listAdminMedia({ q: search || undefined, limit: 40 }),
    retry: false,
  });

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFilePick = (file: File | null) => {
    setStatusMessage(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setSelectedFile(null);
    if (!file) return;

    const err = validateMediaFile(file);
    if (err) {
      setStatusMessage({ kind: "err", text: err });
      return;
    }
    setSelectedFile(file);
    if (!altText.trim()) {
      setAltText(file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
    }
    if (file.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    if (!altText.trim()) {
      setStatusMessage({ kind: "err", text: "Vui lòng nhập mô tả Alt Text trước khi tải lên." });
      return;
    }

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setUploading(true);
    setProgress(1);
    setStatusMessage(null);

    try {
      const dims = await readImageDimensions(selectedFile);
      const asset = await uploadFileToMinio({
        file: selectedFile,
        altText: altText.trim(),
        folder,
        width: dims.width,
        height: dims.height,
        signal: ctrl.signal,
        onProgress: setProgress,
      });
      await queryClient.invalidateQueries({ queryKey: ["admin-media"] });
      setStatusMessage({
        kind: "ok",
        text: `Đã tải "${asset.filename}" lên MinIO thành công.`,
      });
      setSelectedFile(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setAltText("");
      setProgress(0);
      if (onSelect) {
        onSelect({
          url: asset.url,
          alt: asset.alt_text,
          width: asset.width,
          height: asset.height,
          assetId: asset.id,
        });
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setStatusMessage({ kind: "err", text: "Đã hủy quá trình tải file lên MinIO." });
      } else {
        setStatusMessage({
          kind: "err",
          text: describeCmsError(err, "tải media lên MinIO"),
        });
      }
      setProgress(0);
    } finally {
      abortRef.current = null;
      setUploading(false);
    }
  };

  const handleDelete = async (asset: MediaAsset) => {
    setStatusMessage(null);
    try {
      await deleteAdminMedia(asset.id);
      await queryClient.invalidateQueries({ queryKey: ["admin-media"] });
      setStatusMessage({ kind: "ok", text: `Đã xóa "${asset.filename}" khỏi MinIO.` });
    } catch (err) {
      setStatusMessage({ kind: "err", text: describeCmsError(err, "xóa media") });
    }
  };

  const handleSaveAlt = async (asset: MediaAsset, nextAlt: string) => {
    setStatusMessage(null);
    try {
      await updateAdminMedia(asset.id, { alt_text: nextAlt });
      await queryClient.invalidateQueries({ queryKey: ["admin-media"] });
      setStatusMessage({ kind: "ok", text: `Đã cập nhật Alt Text cho "${asset.filename}".` });
    } catch (err) {
      setStatusMessage({ kind: "err", text: describeCmsError(err, "cập nhật alt text") });
    }
  };

  const items = mediaQuery.data?.items ?? [];

  return (
    <div className="space-y-4">
      {statusMessage && (
        <div
          role={statusMessage.kind === "err" ? "alert" : "status"}
          className={`rounded-xl border px-4 py-2.5 text-sm font-medium ${
            statusMessage.kind === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-900"
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Presigned Upload Box */}
      <div className="rounded-xl border border-[#DCE4F2] bg-[#F8FAFE] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#0E1A33]">
              Tải Media lên MinIO (Presigned Direct Upload)
            </h3>
            <p className="text-xs text-[#55618C]">
              Hỗ trợ WebP, PNG, JPEG, AVIF, PDF (eCatalogue), MP4 — tối đa 25 MB. File đi thẳng lên
              MinIO, không qua server Next.js.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center rounded-lg bg-[#0A35A6] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#082B8A]">
            Chọn tệp từ máy
            <input
              type="file"
              accept={accept}
              className="sr-only"
              disabled={uploading}
              onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        {selectedFile && (
          <div className="mt-3 grid gap-3 rounded-lg border border-[#DCE4F2] bg-white p-3 sm:grid-cols-[120px_1fr]">
            <div className="flex h-24 items-center justify-center overflow-hidden rounded-lg bg-[#F1F4FA]">
              {previewUrl ? (
                <img src={previewUrl} alt="Xem trước" className="h-full w-full object-contain" />
              ) : (
                <span className="px-2 text-center text-[11px] font-bold text-[#55618C]">
                  {selectedFile.type || selectedFile.name}
                </span>
              )}
            </div>
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#0E1A33]">
                {selectedFile.name} ({(selectedFile.size / 1024).toFixed(0)} KB)
              </p>
              <label className="block">
                <span className="text-xs font-semibold text-[#55618C]">Alt Text (SEO bắt buộc)</span>
                <input
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  disabled={uploading}
                  placeholder="Mô tả rõ hình ảnh cho SEO và trình đọc màn hình…"
                  className="mt-1 w-full rounded-lg border border-[#DCE4F2] px-3 py-1.5 text-sm"
                />
              </label>
              {uploading && (
                <div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E3E7F2]">
                    <div
                      className="h-full bg-[#1452F0] transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#0A35A6]">
                    Đang tải lên MinIO… {progress}%
                  </p>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" onClick={handleUpload} disabled={uploading}>
                  {uploading ? `Đang tải (${progress}%)…` : "Tải lên MinIO"}
                </Button>
                {uploading ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => abortRef.current?.abort()}
                  >
                    Hủy tải lên
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleFilePick(null)}
                  >
                    Bỏ chọn
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Media Browser */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo tên file hoặc alt text trong MinIO…"
          className="min-w-60 flex-1 rounded-lg border border-[#DCE4F2] bg-white px-3 py-2 text-sm"
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => mediaQuery.refetch()}
          disabled={mediaQuery.isFetching}
        >
          {mediaQuery.isFetching ? "Đang tải…" : "Làm mới"}
        </Button>
      </div>

      {mediaQuery.isPending && <p className="text-sm text-[#55618C]">Đang tải thư viện Media…</p>}

      {mediaQuery.isError && (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <strong>Không tải được danh sách Media từ Backend:</strong>{" "}
          {describeCmsError(mediaQuery.error, "tải thư viện media")}. Khi Backend Agent kích hoạt{" "}
          <code>GET/POST /api/v1/admin/media</code> và MinIO presigned URL, danh sách tài sản sẽ
          hiển thị trực tiếp tại đây.
        </div>
      )}

      {!mediaQuery.isPending && !mediaQuery.isError && items.length === 0 && (
        <p className="rounded-xl border border-[#E3E7F2] bg-white p-4 text-sm text-[#55618C]">
          Chưa có media nào trong thư viện MinIO.
        </p>
      )}

      {items.length > 0 && (
        <div
          className={`grid gap-3 ${compact ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4"}`}
        >
          {items.map((asset) => {
            const bestThumb =
              asset.variants?.find((v) => v.width <= 600)?.url ?? asset.url;
            return (
              <div
                key={asset.id}
                className="flex flex-col justify-between rounded-xl border border-[#E3E7F2] bg-white p-3"
              >
                <div>
                  <div className="flex h-32 items-center justify-center overflow-hidden rounded-lg bg-[#F5F7FB]">
                    {asset.mime_type.startsWith("image/") ? (
                      <img
                        src={bestThumb}
                        alt={asset.alt_text || asset.filename}
                        loading="lazy"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="px-2 text-center text-xs font-bold text-[#0A35A6]">
                        {asset.mime_type}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 truncate text-xs font-bold text-[#0E1A33]" title={asset.filename}>
                    {asset.filename}
                  </p>
                  <p className="text-[11px] text-[#55618C]">
                    {asset.width && asset.height ? `${asset.width}×${asset.height} · ` : ""}
                    {(asset.size_bytes / 1024).toFixed(0)} KB
                    {asset.variants?.length ? ` · ${asset.variants.length} biến thể` : ""}
                  </p>
                  <input
                    defaultValue={asset.alt_text}
                    onBlur={(e) => {
                      if (e.target.value !== asset.alt_text) {
                        void handleSaveAlt(asset, e.target.value);
                      }
                    }}
                    aria-label={`Alt text của ${asset.filename}`}
                    className="mt-1.5 w-full rounded border border-[#E3E7F2] px-2 py-1 text-[11px]"
                    placeholder="Alt text…"
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {onSelect && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() =>
                        onSelect({
                          url: asset.url,
                          alt: asset.alt_text,
                          width: asset.width,
                          height: asset.height,
                          assetId: asset.id,
                        })
                      }
                    >
                      Chọn dùng
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleDelete(asset)}
                  >
                    Xóa
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function MediaLibraryModal({
  open,
  title = "Chọn hoặc tải Media từ MinIO",
  folder = "cms",
  accept,
  onClose,
  onSelect,
}: {
  open: boolean;
  title?: string;
  folder?: string;
  accept?: string;
  onClose: () => void;
  onSelect: (selection: MediaSelection) => void;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1A33]/60 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#DCE4F2] bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-[#E3E7F2] pb-3">
          <h2 className="text-lg font-bold text-[#0E1A33]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thư viện Media"
            className="rounded-lg bg-[#F1F4FA] px-3 py-1.5 text-xs font-bold text-[#0E1A33] hover:bg-[#DCE4F2]"
          >
            Đóng ✕
          </button>
        </div>
        <MediaLibraryPanel
          folder={folder}
          accept={accept}
          compact
          onSelect={(sel) => {
            onSelect(sel);
            onClose();
          }}
        />
      </div>
    </div>
  );
}
