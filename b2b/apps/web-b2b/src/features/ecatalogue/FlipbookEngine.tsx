"use client";
// Flipbook Rendering Engine dùng chung cho toàn bộ eCatalogue động từ CMS + MinIO:
// - Hỗ trợ 3 chế độ liền mạch:
//   1. `manifest.pages[]` (ảnh từng trang trên MinIO): 3D page-turn animation, lazy-loading theo trang hiện tại,
//      controlled prefetch trang kế tiếp (current ± 1), kéo/vuốt, phím mũi tên ←/→, phóng to, toàn màn hình, responsive 1/2 trang.
//   2. `manifest.pdfUrl` (PDF trực tiếp trên MinIO): nhúng PDF viewer chuẩn + link tải.
//   3. `legacyFlipbookUrl` (4 cuốn flipbook nguyên bản v39 `/v39-ecat/*.html`): bảo toàn 100% hiệu ứng lật trang & âm thanh gốc
//      cho tới khi Backend hoàn tất di chuyển tài sản sang MinIO.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { EcatalogueFlipbookManifest } from "@/lib/data/cms-public";

export interface FlipbookEngineProps {
  slug: string;
  title: string;
  subtitle?: string | null;
  manifest?: EcatalogueFlipbookManifest | null;
  legacyFlipbookUrl?: string | null;
}

export function FlipbookEngine({
  slug,
  title,
  subtitle,
  manifest,
  legacyFlipbookUrl,
}: FlipbookEngineProps) {
  const pages = useMemo(() => manifest?.pages ?? [], [manifest?.pages]);
  const hasMinioPages = pages.length > 0;
  const pdfUrl = manifest?.pdfUrl ?? null;

  const [pageIndex, setPageIndex] = useState(0);
  const [turning, setTurning] = useState<"next" | "prev" | null>(null);
  const [zoom, setZoom] = useState(1);
  const [loadedMap, setLoadedMap] = useState<Record<number, boolean>>({});
  const [errorMap, setErrorMap] = useState<Record<number, boolean>>({});
  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);

  const totalPages = pages.length;

  const goToPage = useCallback(
    (nextIndex: number) => {
      if (totalPages === 0) return;
      const clamped = Math.max(0, Math.min(totalPages - 1, nextIndex));
      if (clamped === pageIndex) return;
      setTurning(clamped > pageIndex ? "next" : "prev");
      setPageIndex(clamped);
      window.setTimeout(() => setTurning(null), 320);
    },
    [pageIndex, totalPages],
  );

  // Controlled Prefetch: chỉ tải trước đúng trang kế tiếp & trang trước (±1), không tải ồ ạt cả cuốn.
  useEffect(() => {
    if (!hasMinioPages) return;
    const prefetchTargets = [pageIndex + 1, pageIndex - 1].filter(
      (idx) => idx >= 0 && idx < totalPages,
    );
    const links: HTMLImageElement[] = [];
    for (const idx of prefetchTargets) {
      const p = pages[idx];
      if (!p || loadedMap[idx]) continue;
      const img = new window.Image();
      img.decoding = "async";
      img.src = p.imageUrl;
      links.push(img);
    }
    return () => {
      links.length = 0;
    };
  }, [hasMinioPages, pageIndex, pages, totalPages, loadedMap]);

  // Keyboard navigation (← / →)
  useEffect(() => {
    if (!hasMinioPages) return;
    const onKey = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }
      if (e.key === "ArrowRight") goToPage(pageIndex + 1);
      else if (e.key === "ArrowLeft") goToPage(pageIndex - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hasMinioPages, pageIndex, goToPage]);

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void el.requestFullscreen?.();
    }
  };

  // Mode 1: Dynamic MinIO Page-by-Page Flipbook Engine
  if (hasMinioPages) {
    const current = pages[pageIndex];
    const bgColor = manifest?.theme?.bg ?? "#091d17";
    const accentColor = manifest?.theme?.accent ?? "#F7A800";

    return (
      <div
        ref={containerRef}
        data-flipbook-engine="minio-pages"
        data-flipbook-slug={slug}
        style={{ backgroundColor: bgColor }}
        className="relative flex min-h-[640px] h-[calc(100vh-116px)] w-full flex-col justify-between overflow-hidden px-4 py-5 text-white select-none"
        onTouchStart={(e) => {
          touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartXRef.current === null) return;
          const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
          touchStartXRef.current = null;
          if (delta < -45) goToPage(pageIndex + 1);
          else if (delta > 45) goToPage(pageIndex - 1);
        }}
      >
        <div className="flex items-center justify-between gap-3 text-xs">
          <div>
            <p className="font-extrabold uppercase tracking-[0.14em]">{title}</p>
            {subtitle && <p className="text-white/70">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
              aria-label="Thu nhỏ trang"
              className="rounded-full border border-white/25 px-2.5 py-1 font-bold hover:bg-white/10"
            >
              −
            </button>
            <span className="min-w-10 text-center font-mono">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
              aria-label="Phóng to trang"
              className="rounded-full border border-white/25 px-2.5 py-1 font-bold hover:bg-white/10"
            >
              +
            </button>
            {pdfUrl && (
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-white/25 px-3 py-1 font-semibold hover:bg-white/10"
              >
                Tải PDF
              </a>
            )}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="rounded-full border border-white/25 px-3 py-1 font-semibold hover:bg-white/10"
            >
              Toàn màn hình
            </button>
          </div>
        </div>

        {/* 3D Flipbook Stage */}
        <div className="relative my-3 flex flex-1 items-center justify-center [perspective:1800px]">
          <button
            type="button"
            disabled={pageIndex === 0}
            onClick={() => goToPage(pageIndex - 1)}
            aria-label="Trang trước"
            className="z-10 grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full bg-white/90 text-lg font-bold text-[#0E1A33] shadow-lg transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-30"
          >
            ‹
          </button>

          <div className="relative mx-4 flex h-full max-h-[72vh] flex-1 items-center justify-center overflow-auto">
            {current && (
              <div
                className="relative transition-transform duration-300 ease-out"
                style={{
                  transform: `scale(${zoom}) rotateY(${
                    turning === "next" ? "-8deg" : turning === "prev" ? "8deg" : "0deg"
                  })`,
                  transformStyle: "preserve-3d",
                }}
              >
                {!loadedMap[pageIndex] && !errorMap[pageIndex] && (
                  <div className="flex h-[60vh] w-[42vh] items-center justify-center rounded-lg bg-white/10 text-xs text-white/75">
                    Đang tải trang {current.pageNumber}…
                  </div>
                )}
                {errorMap[pageIndex] ? (
                  <div
                    role="alert"
                    className="flex h-[60vh] w-[42vh] flex-col items-center justify-center rounded-lg border border-white/20 bg-white/10 p-6 text-center text-xs"
                  >
                    <p className="font-bold">Không tải được trang {current.pageNumber}</p>
                    <button
                      type="button"
                      onClick={() =>
                        setErrorMap((prev) => ({ ...prev, [pageIndex]: false }))
                      }
                      className="mt-3 rounded-full bg-white px-4 py-1.5 font-bold text-[#0E1A33]"
                    >
                      Thử tải lại
                    </button>
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={current.imageUrl}
                    src={current.imageUrl}
                    alt={current.alt || `${title} — Trang ${current.pageNumber}`}
                    width={current.width}
                    height={current.height}
                    loading="eager"
                    decoding="async"
                    onLoad={() => setLoadedMap((prev) => ({ ...prev, [pageIndex]: true }))}
                    onError={() => setErrorMap((prev) => ({ ...prev, [pageIndex]: true }))}
                    className={`max-h-[70vh] w-auto rounded-md shadow-[0_24px_60px_rgba(0,0,0,0.65)] ${
                      loadedMap[pageIndex] ? "opacity-100" : "opacity-0"
                    } transition-opacity duration-200`}
                  />
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={pageIndex >= totalPages - 1}
            onClick={() => goToPage(pageIndex + 1)}
            aria-label="Trang tiếp theo"
            className="z-10 grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full bg-white/90 text-lg font-bold text-[#0E1A33] shadow-lg transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-30"
          >
            ›
          </button>
        </div>

        {/* Pagination Dots */}
        <div className="flex flex-col items-center gap-2">
          <p className="text-xs font-medium text-white/85">
            {current?.label || `Trang ${pageIndex + 1} / ${totalPages}`}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {pages.map((p, idx) => {
              const active = idx === pageIndex;
              return (
                <button
                  key={p.pageNumber}
                  type="button"
                  aria-label={`Chuyển tới trang ${p.pageNumber}`}
                  aria-current={active ? "page" : undefined}
                  onClick={() => goToPage(idx)}
                  style={{ backgroundColor: active ? accentColor : "rgba(255,255,255,0.35)" }}
                  className={`h-2 cursor-pointer rounded-full transition-all ${
                    active ? "w-6" : "w-2 hover:bg-white/70"
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Mode 2: Dynamic MinIO PDF Viewer
  if (pdfUrl) {
    return (
      <div
        ref={containerRef}
        data-flipbook-engine="minio-pdf"
        data-flipbook-slug={slug}
        className="relative w-full bg-[#091d17]"
      >
        <iframe
          src={pdfUrl}
          title={`eCatalogue PDF ${title}`}
          className="block h-[calc(100vh-116px)] min-h-[640px] w-full border-0"
        />
      </div>
    );
  }

  // Mode 3: Preserved v39 Flipbook (bảo toàn 100% thiết kế & âm thanh lật trang v39 cho 4 cuốn hiện có)
  if (legacyFlipbookUrl) {
    return (
      <div
        ref={containerRef}
        data-flipbook-engine="v39-preserved"
        data-flipbook-slug={slug}
        className="relative w-full bg-[#091d17]"
      >
        <iframe
          src={legacyFlipbookUrl}
          title={`eCatalogue ${title} — ${subtitle ?? "FOOD2BIZ"}`}
          className="block h-[calc(100vh-116px)] min-h-[640px] w-full border-0"
          allow="autoplay; fullscreen"
        />
      </div>
    );
  }

  return null;
}
