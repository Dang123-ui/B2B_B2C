import { getIndexEntries, getMe, type IndexEntry } from "@fudii/api-client";
import { Button } from "@fudii/ui/components/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@fudii/ui/components/table";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { MediaLibraryModal } from "../components/MediaLibraryModal";
import {
  describeCmsError,
  getAdminSeoRecord,
  isConflictError,
  saveAdminSeoRecord,
  type SeoRecordInput,
} from "../lib/cms-api";

const B2B_URL = (import.meta.env.VITE_B2B_URL ?? "http://localhost:8080").replace(/\/$/, "");

const SECTIONS: Record<IndexEntry["type"], { label: string; path: string }> = {
  product: { label: "Sản phẩm", path: "/san-pham" },
  category: { label: "Danh mục", path: "/danh-muc" },
  solution: { label: "Giải pháp", path: "/giai-phap" },
  ecatalogue: { label: "eCatalogue", path: "/ecatalogue" },
  recipe: { label: "Công thức", path: "/cong-thuc" },
  article: { label: "Bài viết", path: "/goc-am-thuc" },
};

const EMPTY_FORM: SeoRecordInput = {
  seo_title: "",
  meta_description: "",
  canonical_url: "",
  social_image_url: "",
  og_title: "",
  og_description: "",
  noindex: false,
};

/** Quản trị SEO & GEO Metadata thực tế kết nối Backend API (không còn read-only). */
export function WebsiteSeoPage() {
  const queryClient = useQueryClient();
  const meQuery = useQuery({ queryKey: ["admin-me"], queryFn: getMe, retry: false });
  const entries = useQuery({ queryKey: ["seo-index-entries"], queryFn: () => getIndexEntries() });

  const [type, setType] = useState<IndexEntry["type"] | "">("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<IndexEntry | null>(null);
  const [formOverrides, setFormOverrides] = useState<Partial<SeoRecordInput>>({});
  const [savedVersion, setSavedVersion] = useState<number | undefined>(undefined);
  const [dirty, setDirty] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err" | "conflict"; text: string } | null>(
    null,
  );
  const [mediaOpen, setMediaOpen] = useState(false);

  const canEditSeo =
    !meQuery.data ||
    meQuery.data.role === "admin" ||
    meQuery.data.permissions.includes("seo.edit") ||
    meQuery.data.permissions.includes("content.edit");

  const seoDetailQuery = useQuery({
    queryKey: ["admin-seo-detail", selected?.type, selected?.slug],
    queryFn: () => getAdminSeoRecord(selected!.type, selected!.slug),
    enabled: Boolean(selected),
    retry: false,
  });

  const baseForm: SeoRecordInput = selected
    ? seoDetailQuery.data
      ? {
          seo_title: seoDetailQuery.data.seo_title ?? "",
          meta_description: seoDetailQuery.data.meta_description ?? "",
          canonical_url:
            seoDetailQuery.data.canonical_url ?? `${SECTIONS[selected.type].path}/${selected.slug}`,
          social_image_url: seoDetailQuery.data.social_image_url ?? "",
          og_title: seoDetailQuery.data.og_title ?? "",
          og_description: seoDetailQuery.data.og_description ?? "",
          noindex: seoDetailQuery.data.noindex ?? false,
        }
      : {
          ...EMPTY_FORM,
          canonical_url: `${SECTIONS[selected.type].path}/${selected.slug}`,
        }
    : EMPTY_FORM;

  const form: SeoRecordInput = { ...baseForm, ...formOverrides };
  const version = savedVersion ?? seoDetailQuery.data?.version;
  const setForm = (updater: (prev: SeoRecordInput) => SeoRecordInput) => {
    setFormOverrides((prev) => updater({ ...baseForm, ...prev }));
  };

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!selected) throw new Error("Chưa chọn trang cần cập nhật SEO.");
      return saveAdminSeoRecord(selected.type, selected.slug, {
        seo_title: form.seo_title?.trim() || null,
        meta_description: form.meta_description?.trim() || null,
        canonical_url: form.canonical_url?.trim() || null,
        social_image_url: form.social_image_url?.trim() || null,
        og_title: form.og_title?.trim() || null,
        og_description: form.og_description?.trim() || null,
        noindex: Boolean(form.noindex),
        expected_version: version,
      });
    },
    onSuccess: async (saved) => {
      setSavedVersion(saved.version);
      setFormOverrides({});
      setDirty(false);
      setFeedback({
        kind: "ok",
        text: `Đã lưu SEO metadata vào Backend (v${saved.version}) cho ${SECTIONS[selected!.type].path}/${selected!.slug}. Sitemap & cache sẽ đồng bộ theo sự kiện publish.`,
      });
      await queryClient.invalidateQueries({ queryKey: ["seo-index-entries"] });
      await queryClient.invalidateQueries({
        queryKey: ["admin-seo-detail", selected?.type, selected?.slug],
      });
    },
    onError: (err) => {
      setFeedback({
        kind: isConflictError(err) ? "conflict" : "err",
        text: describeCmsError(err, "lưu SEO metadata"),
      });
    },
  });

  const handleSelectRow = (entry: IndexEntry) => {
    if (dirty && !window.confirm("Bạn có thay đổi SEO chưa lưu. Chuyển sang URL khác?")) {
      return;
    }
    setFeedback(null);
    setFormOverrides({});
    setSavedVersion(undefined);
    setDirty(false);
    setSelected(entry);
  };

  const handleSave = () => {
    setFeedback(null);
    if (form.seo_title && form.seo_title.trim().length > 120) {
      setFeedback({ kind: "err", text: "SEO Title không nên vượt quá 120 ký tự." });
      return;
    }
    if (form.meta_description && form.meta_description.trim().length > 320) {
      setFeedback({ kind: "err", text: "Meta Description không nên vượt quá 320 ký tự." });
      return;
    }
    if (
      form.canonical_url &&
      !/^(\/|https:\/\/)/.test(form.canonical_url.trim())
    ) {
      setFeedback({
        kind: "err",
        text: "Canonical URL phải bắt đầu bằng / hoặc https://.",
      });
      return;
    }
    saveMutation.mutate();
  };

  const all = entries.data ?? [];
  const filtered = all.filter(
    (entry) =>
      (!type || entry.type === type) &&
      (!search ||
        entry.slug.toLocaleLowerCase("vi-VN").includes(search.toLocaleLowerCase("vi-VN"))),
  );

  const titleLen = (form.seo_title ?? "").trim().length;
  const descLen = (form.meta_description ?? "").trim().length;

  return (
    <>
      <h1 className="text-2xl font-bold">Website &amp; SEO Metadata Editor</h1>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
        Quản trị tiêu đề SEO, Meta Description, Canonical, Open Graph, Social Image (MinIO) và chỉ
        thị Index/Noindex đồng bộ trực tiếp với Sitemap <code>/index-entries</code> của Web B2B.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(SECTIONS) as IndexEntry["type"][]).map((key) => (
          <section key={key} className="rounded-lg border bg-card p-4">
            <h2 className="text-sm font-medium text-muted-foreground">{SECTIONS[key].label}</h2>
            <p className="mt-1 text-2xl font-bold">
              {entries.isPending
                ? "…"
                : entries.isError
                  ? "—"
                  : all.filter((item) => item.type === key).length}
            </p>
          </section>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Left: URL Inventory Table */}
        <section aria-labelledby="seo-pages-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="seo-pages-heading" className="text-xl font-semibold">
                Trang công khai trong Sitemap
              </h2>
              <p className="text-sm text-muted-foreground">
                {entries.isPending ? "Đang tải…" : `${filtered.length} / ${all.length} URL`}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => entries.refetch()}
              disabled={entries.isFetching}
            >
              {entries.isFetching ? "Đang cập nhật…" : "Cập nhật danh sách"}
            </Button>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <div>
              <label htmlFor="seo-type" className="block text-sm font-medium">
                Loại trang
              </label>
              <select
                id="seo-type"
                value={type}
                onChange={(event) => setType(event.target.value as IndexEntry["type"] | "")}
                className="mt-1 rounded-md border bg-card px-3 py-2 text-sm"
              >
                <option value="">Tất cả</option>
                {(Object.keys(SECTIONS) as IndexEntry["type"][]).map((key) => (
                  <option key={key} value={key}>
                    {SECTIONS[key].label}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-52 flex-1">
              <label htmlFor="seo-search" className="block text-sm font-medium">
                Tìm theo đường dẫn
              </label>
              <input
                id="seo-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Ví dụ: cafe, spam…"
                className="mt-1 w-full rounded-md border bg-card px-3 py-2 text-sm"
              />
            </div>
          </div>

          {entries.isError && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              Không tải được danh sách: {entries.error.message}
            </p>
          )}
          {!entries.isPending && !entries.isError && filtered.length === 0 && (
            <p className="mt-4 rounded-lg border bg-card p-4 text-sm text-muted-foreground">
              Không có trang phù hợp với bộ lọc.
            </p>
          )}
          {filtered.length > 0 && (
            <div className="mt-4 max-h-[580px] overflow-auto rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Loại</TableHead>
                    <TableHead>Đường dẫn</TableHead>
                    <TableHead>Cập nhật</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((entry) => {
                    const path = `${SECTIONS[entry.type].path}/${encodeURIComponent(entry.slug)}`;
                    const isActive =
                      selected?.type === entry.type && selected?.slug === entry.slug;
                    return (
                      <TableRow
                        key={`${entry.type}:${entry.slug}`}
                        className={isActive ? "bg-primary/5" : undefined}
                      >
                        <TableCell className="whitespace-nowrap">
                          {SECTIONS[entry.type].label}
                        </TableCell>
                        <TableCell className="max-w-[260px] truncate">
                          <a
                            href={`${B2B_URL}${path}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-primary hover:underline"
                          >
                            {path}
                          </a>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <time dateTime={entry.updated_at}>
                            {new Date(entry.updated_at).toLocaleDateString("vi-VN")}
                          </time>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            size="sm"
                            variant={isActive ? "default" : "outline"}
                            onClick={() => handleSelectRow(entry)}
                          >
                            {isActive ? "Đang sửa" : "Chỉnh SEO"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </section>

        {/* Right: Real SEO Metadata Editor */}
        <section
          aria-labelledby="seo-editor-heading"
          className="rounded-xl border bg-card p-5 shadow-xs"
        >
          <h2 id="seo-editor-heading" className="text-lg font-bold">
            Chỉnh sửa SEO / Open Graph
          </h2>

          {!selected ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Chọn nút <strong>Chỉnh SEO</strong> ở bảng bên trái để biên tập{" "}
              <code>seo_title</code>, <code>meta_description</code>, <code>canonical</code>,{" "}
              <code>social_image_url</code> và <code>noindex</code> cho từng trang.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="rounded-lg bg-muted/40 px-3 py-2 text-xs">
                <span className="font-semibold text-foreground">
                  {SECTIONS[selected.type].label}:
                </span>{" "}
                <code>
                  {SECTIONS[selected.type].path}/{selected.slug}
                </code>
                {version !== undefined && (
                  <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 font-bold text-primary">
                    v{version}
                  </span>
                )}
              </div>

              {!canEditSeo && (
                <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  Tài khoản hiện tại chỉ có quyền xem (thiếu quyền <code>seo.edit</code>).
                </p>
              )}

              {seoDetailQuery.isPending && (
                <p className="text-xs text-muted-foreground">Đang tải SEO metadata từ Backend…</p>
              )}

              {seoDetailQuery.isError && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  {describeCmsError(seoDetailQuery.error, "đọc SEO metadata hiện tại")}
                </p>
              )}

              {feedback && (
                <div
                  role={feedback.kind === "ok" ? "status" : "alert"}
                  className={`rounded-lg border p-3 text-xs font-medium ${
                    feedback.kind === "ok"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-red-200 bg-red-50 text-red-900"
                  }`}
                >
                  <p>{feedback.text}</p>
                  {feedback.kind === "conflict" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="mt-2"
                      onClick={() => seoDetailQuery.refetch()}
                    >
                      Tải lại phiên bản mới nhất
                    </Button>
                  )}
                </div>
              )}

              <label className="block">
                <span className="flex items-center justify-between text-xs font-semibold">
                  <span>SEO Title</span>
                  <span className={titleLen > 60 ? "text-amber-700" : "text-muted-foreground"}>
                    {titleLen}/60 khuyến nghị
                  </span>
                </span>
                <input
                  value={form.seo_title ?? ""}
                  disabled={!canEditSeo || saveMutation.isPending}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, seo_title: e.target.value }));
                    setDirty(true);
                  }}
                  placeholder="Tiêu đề hiển thị trên Google Search…"
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
                />
              </label>

              <label className="block">
                <span className="flex items-center justify-between text-xs font-semibold">
                  <span>Meta Description</span>
                  <span className={descLen > 160 ? "text-amber-700" : "text-muted-foreground"}>
                    {descLen}/160 ký tự
                  </span>
                </span>
                <textarea
                  rows={3}
                  value={form.meta_description ?? ""}
                  disabled={!canEditSeo || saveMutation.isPending}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, meta_description: e.target.value }));
                    setDirty(true);
                  }}
                  placeholder="Mô tả tóm tắt giá trị trang, rõ ràng cho Google & AI Search…"
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold">Canonical URL</span>
                <input
                  value={form.canonical_url ?? ""}
                  disabled={!canEditSeo || saveMutation.isPending}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, canonical_url: e.target.value }));
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm font-mono"
                />
              </label>

              <div>
                <span className="text-xs font-semibold">Social / Open Graph Image (1200×630)</span>
                <div className="mt-1 flex gap-2">
                  <input
                    value={form.social_image_url ?? ""}
                    disabled={!canEditSeo || saveMutation.isPending}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, social_image_url: e.target.value }));
                      setDirty(true);
                    }}
                    placeholder="https://media.../og-image.webp"
                    className="flex-1 rounded-md border bg-background px-3 py-2 text-sm"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!canEditSeo}
                    onClick={() => setMediaOpen(true)}
                  >
                    Chọn MinIO
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold">OG Title (tùy chọn)</span>
                  <input
                    value={form.og_title ?? ""}
                    disabled={!canEditSeo || saveMutation.isPending}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, og_title: e.target.value }));
                      setDirty(true);
                    }}
                    placeholder="Mặc định theo SEO Title"
                    className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold">OG Description (tùy chọn)</span>
                  <input
                    value={form.og_description ?? ""}
                    disabled={!canEditSeo || saveMutation.isPending}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, og_description: e.target.value }));
                      setDirty(true);
                    }}
                    placeholder="Mặc định theo Meta Description"
                    className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <label className="flex items-start gap-2 rounded-lg border p-3 text-xs">
                <input
                  type="checkbox"
                  checked={Boolean(form.noindex)}
                  disabled={!canEditSeo || saveMutation.isPending}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, noindex: e.target.checked }));
                    setDirty(true);
                  }}
                  className="mt-0.5"
                />
                <span>
                  <strong>Đặt noindex (ẩn khỏi Google &amp; loại khỏi Sitemap)</strong>
                  <span className="mt-0.5 block text-muted-foreground">
                    Lưu ý chuẩn kỹ thuật: không chặn URL này trong <code>robots.txt</code> để bot
                    vẫn đọc được thẻ <code>noindex</code> và gỡ khỏi chỉ mục.
                  </span>
                </span>
              </label>

              {/* Live Google SERP Preview */}
              <div className="rounded-lg border bg-white p-3.5 text-left">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Xem trước hiển thị tìm kiếm
                </p>
                <p className="mt-1 truncate text-xs text-emerald-800">
                  {B2B_URL}
                  {form.canonical_url || `${SECTIONS[selected.type].path}/${selected.slug}`}
                </p>
                <p className="mt-0.5 text-base font-semibold text-[#1a0dab]">
                  {form.seo_title?.trim() || `${SECTIONS[selected.type].label} — ${selected.slug}`}
                </p>
                <p className="mt-0.5 line-clamp-2 text-xs text-[#4d5156]">
                  {form.meta_description?.trim() ||
                    "Chưa nhập Meta Description — hệ thống sẽ dùng mô tả mặc định của trang."}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <span className="text-xs text-muted-foreground">
                  {dirty ? "Có thay đổi chưa lưu" : "Đã đồng bộ"}
                </span>
                <Button
                  type="button"
                  disabled={!canEditSeo || saveMutation.isPending}
                  onClick={handleSave}
                >
                  {saveMutation.isPending ? "Đang lưu vào Backend…" : "Lưu SEO Metadata"}
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>

      <MediaLibraryModal
        open={mediaOpen}
        title="Chọn Social / OG Image từ MinIO"
        folder="seo"
        accept="image/webp,image/png,image/jpeg,image/avif"
        onClose={() => setMediaOpen(false)}
        onSelect={(sel) => {
          setForm((p) => ({ ...p, social_image_url: sel.url }));
          setDirty(true);
        }}
      />
    </>
  );
}
