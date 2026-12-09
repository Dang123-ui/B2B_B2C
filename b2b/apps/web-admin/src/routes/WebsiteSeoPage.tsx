import { getIndexEntries, type IndexEntry } from "@fudii/api-client";
import { Button } from "@fudii/ui/components/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@fudii/ui/components/table";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

const B2B_URL = (import.meta.env.VITE_B2B_URL ?? "http://localhost:8080").replace(/\/$/, "");

const SECTIONS: Record<IndexEntry["type"], { label: string; path: string }> = {
  product: { label: "Sản phẩm", path: "/san-pham" },
  category: { label: "Danh mục", path: "/danh-muc" },
  solution: { label: "Giải pháp", path: "/giai-phap" },
  ecatalogue: { label: "eCatalogue", path: "/ecatalogue" },
  recipe: { label: "Công thức", path: "/cong-thuc" },
  article: { label: "Bài viết", path: "/goc-am-thuc" },
};

/** Danh sách URL đủ điều kiện đưa vào sitemap, đọc từ chính API của Web B2B. */
export function WebsiteSeoPage() {
  const entries = useQuery({ queryKey: ["seo-index-entries"], queryFn: () => getIndexEntries() });
  const [type, setType] = useState<IndexEntry["type"] | "">("");
  const [search, setSearch] = useState("");
  const all = entries.data ?? [];
  const filtered = all.filter(
    (entry) =>
      (!type || entry.type === type) &&
      (!search ||
        entry.slug.toLocaleLowerCase("vi-VN").includes(search.toLocaleLowerCase("vi-VN"))),
  );

  return (
    <>
      <h1 className="text-2xl font-bold">Website & SEO</h1>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
        Kiểm tra các trang nội dung đang đủ điều kiện đưa vào sitemap của Web B2B. Danh sách này
        không xác nhận trang đã được Google hoặc Bing lập chỉ mục.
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

      <section className="mt-6" aria-labelledby="seo-pages-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="seo-pages-heading" className="text-xl font-semibold">
              Trang đủ điều kiện vào sitemap
            </h2>
            <p className="text-sm text-muted-foreground">
              {entries.isPending ? "Đang tải…" : `${filtered.length} / ${all.length} trang`}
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
              placeholder="Ví dụ: cafe"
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
          <div className="mt-4 overflow-x-auto rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Loại</TableHead>
                  <TableHead>Đường dẫn</TableHead>
                  <TableHead>Cập nhật nội dung</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((entry) => {
                  const path = `${SECTIONS[entry.type].path}/${encodeURIComponent(entry.slug)}`;
                  return (
                    <TableRow key={`${entry.type}:${entry.slug}`}>
                      <TableCell>{SECTIONS[entry.type].label}</TableCell>
                      <TableCell>
                        <a
                          href={`${B2B_URL}${path}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-primary hover:underline"
                        >
                          {path}
                        </a>
                      </TableCell>
                      <TableCell>
                        <time dateTime={entry.updated_at}>
                          {new Date(entry.updated_at).toLocaleDateString("vi-VN")}
                        </time>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </>
  );
}
