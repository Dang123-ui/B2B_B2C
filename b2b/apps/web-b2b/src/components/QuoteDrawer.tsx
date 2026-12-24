"use client";
// Ngăn kéo "Danh sách báo giá" trượt bên phải (chuẩn 100% `drawer()` trong FOOD2BIZ v39):
// - Mở ngay khi bấm nút `Báo giá` trên Header (không rời trang).
// - Cho phép tăng/giảm số thùng, thêm nhanh mã nổi bật, sao chép mã yêu cầu & gửi Zalo Đồng Thắng (0353 325 353),
//   mở website phân phối chính thức, hoặc đi tiếp sang trang `/bao-gia` để điền đầy đủ thông tin cửa hàng.
// - Tuân thủ ADR-02: 0 giá bán công khai, 0 thanh toán/checkout; lưu danh sách tạm trong sessionStorage (không lưu PII).
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { V39_FALLBACK_DEALS } from "@/features/landing/landing-schema";

export interface QuoteDrawerItem {
  code: string;
  slug: string;
  name: string;
  pack: string;
  supplier: string;
  imageUrl?: string | null;
  qty: number;
}

const STORAGE_KEY = "f2b_quote_list_v1";
const EMPTY_ITEMS: QuoteDrawerItem[] = [];
const listeners = new Set<() => void>();
let cachedItems: QuoteDrawerItem[] | null = null;

function readStore(): QuoteDrawerItem[] {
  if (typeof window === "undefined") return EMPTY_ITEMS;
  if (cachedItems !== null) return cachedItems;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedItems = EMPTY_ITEMS;
      return cachedItems;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedItems = Array.isArray(parsed) ? (parsed as QuoteDrawerItem[]) : EMPTY_ITEMS;
    return cachedItems;
  } catch {
    cachedItems = EMPTY_ITEMS;
    return cachedItems;
  }
}

function writeStore(next: QuoteDrawerItem[]) {
  cachedItems = next;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  listeners.forEach((l) => l());
}

function subscribeStore(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function QuoteDrawer({
  open,
  onClose,
  onCountChange,
}: {
  open: boolean;
  onClose: () => void;
  onCountChange?: (count: number) => void;
}) {
  const items = useSyncExternalStore(subscribeStore, readStore, () => EMPTY_ITEMS);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

  useEffect(() => {
    onCountChange?.(items.length);
  }, [items.length, onCountChange]);

  useEffect(() => {
    const onAddQuote = (ev: Event) => {
      const detail = (ev as CustomEvent<Omit<QuoteDrawerItem, "qty"> & { qty?: number }>).detail;
      if (!detail?.code) return;
      const prev = readStore();
      const existing = prev.find((i) => i.code === detail.code);
      const next = existing
        ? prev.map((i) => (i.code === detail.code ? { ...i, qty: i.qty + (detail.qty ?? 1) } : i))
        : [...prev, { ...detail, qty: detail.qty ?? 1 }];
      writeStore(next);
    };
    window.addEventListener("f2b:add-quote", onAddQuote);
    return () => window.removeEventListener("f2b:add-quote", onAddQuote);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  const totalCartons = useMemo(() => items.reduce((sum, it) => sum + it.qty, 0), [items]);

  const quoteCode = useMemo(() => {
    if (items.length === 0) return "F2B-0000";
    const checksum = items.reduce((acc, it) => acc + it.code.length * 17 + it.qty * 31, 1024);
    return `F2B-${String(checksum % 10000).padStart(4, "0")}`;
  }, [items]);

  const updateQty = (code: string, nextQty: number) => {
    const prev = readStore();
    if (nextQty <= 0) {
      writeStore(prev.filter((it) => it.code !== code));
      return;
    }
    writeStore(prev.map((it) => (it.code === code ? { ...it, qty: Math.min(999, nextQty) } : it)));
  };

  const quickAddDeal = (deal: (typeof V39_FALLBACK_DEALS)[number]) => {
    const prev = readStore();
    const existing = prev.find((i) => i.code === deal.code);
    const next = existing
      ? prev.map((i) => (i.code === deal.code ? { ...i, qty: i.qty + 1 } : i))
      : [
          ...prev,
          {
            code: deal.code,
            slug: deal.slug,
            name: deal.name,
            pack: deal.pack,
            supplier: deal.supplier,
            imageUrl: deal.imageUrl,
            qty: 1,
          },
        ];
    writeStore(next);
  };

  const handleSendZalo = async () => {
    const lines = [
      `YÊU CẦU BÁO GIÁ FOOD2BIZ — Mã: ${quoteCode}`,
      ...items.map(
        (it, idx) =>
          `${idx + 1}. ${it.name} [${it.code}] – ${it.qty} thùng (${it.pack}) – ${it.supplier}`,
      ),
      "Nhờ anh/chị báo giá giúp cửa hàng tôi.",
    ].join("\n");
    try {
      await navigator.clipboard?.writeText(lines);
      setCopiedNotice("Đã sao chép danh sách — dán vào Zalo Đồng Thắng (0353 325 353) để gửi.");
    } catch {
      setCopiedNotice("Đang mở Zalo Đồng Thắng (0353 325 353)...");
    }
    window.open("https://zalo.me/0353325353", "_blank", "noopener,noreferrer");
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[95] flex justify-end bg-[#0E1A33]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Danh sách báo giá"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-[460px] flex-col bg-white text-[#0E1A33] shadow-2xl">
        {/* Header (.dr-h) */}
        <div className="flex items-center justify-between border-b border-[#E3E8F2] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#EEF3FF] text-[#0A35A6]">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.9}
                aria-hidden="true"
              >
                <path d="M14 3v4a1 1 0 0 0 1 1h4" />
                <path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z" />
                <path d="M9 13h6M9 17h4" />
              </svg>
            </span>
            <div>
              <b className="v39-fd block text-base font-extrabold text-[#0E1A33]">
                Danh sách báo giá
              </b>
              <small className="block text-xs text-[#5B6474]">
                Không hiển thị giá công khai · báo giá riêng theo cửa hàng
              </small>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng danh sách báo giá"
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-[#F1F4FA] text-sm font-bold text-[#0E1A33] transition hover:bg-[#E3E8F2]"
          >
            ✕
          </button>
        </div>

        {/* Body (.dr-b) */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm font-semibold text-[#344054]">
                Chưa có sản phẩm trong danh sách.
              </p>
              <p className="mt-1 text-xs text-[#5B6474]">
                Chọn nhanh một vài mã bán chạy bên dưới hoặc mở danh mục sản phẩm để thêm.
              </p>
              <Link
                href="/san-pham"
                onClick={onClose}
                className="mt-4 inline-flex h-10 items-center rounded-full bg-[#0A35A6] px-5 text-xs font-bold text-white transition hover:bg-[#082B8A]"
              >
                Xem mã bán chạy →
              </Link>

              <div className="mt-6 border-t border-[#ECEFF5] pt-5 text-left">
                <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5B6474]">
                  Thêm nhanh mã nổi bật
                </p>
                <ul className="space-y-2">
                  {V39_FALLBACK_DEALS.slice(0, 4).map((deal) => (
                    <li
                      key={deal.code}
                      className="flex items-center gap-3 rounded-xl border border-[#E3E8F2] p-2.5"
                    >
                      {deal.imageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={deal.imageUrl}
                          alt={deal.name}
                          className="h-11 w-11 shrink-0 rounded-lg border border-[#E3E8F2] bg-white object-contain p-1"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-[#0E1A33]">{deal.name}</p>
                        <p className="truncate text-[11px] text-[#5B6474]">
                          {deal.pack} · {deal.supplier}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => quickAddDeal(deal)}
                        className="shrink-0 cursor-pointer rounded-full bg-[#EEF3FF] px-3 py-1.5 text-xs font-bold text-[#0A35A6] transition hover:bg-[#0A35A6] hover:text-white"
                      >
                        + Thêm
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              {items.map((item) => (
                <div
                  key={item.code}
                  className="flex items-center gap-3 border-b border-[#ECEFF5] py-3"
                >
                  <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-[10px] border border-[#E3E8F2] bg-white p-1">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="text-[11px] font-extrabold text-[#0A35A6]">F2B</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/san-pham/${item.slug}`}
                      onClick={onClose}
                      className="line-clamp-2 text-[13.5px] font-bold leading-snug text-[#0E1A33] hover:text-[#0A35A6]"
                    >
                      {item.name}
                    </Link>
                    <small className="mt-0.5 block truncate text-xs text-[#5B6474]">
                      {item.pack} · {item.supplier}
                    </small>
                  </div>
                  <div className="flex shrink-0 items-center gap-1 rounded-lg border border-[#DCE4F2] bg-[#F8FAFD] p-0.5">
                    <button
                      type="button"
                      onClick={() => updateQty(item.code, item.qty - 1)}
                      aria-label={`Giảm số thùng ${item.name}`}
                      className="grid h-7 w-7 cursor-pointer place-items-center rounded text-sm font-bold text-[#0E1A33] hover:bg-white"
                    >
                      −
                    </button>
                    <span className="w-8 text-center text-xs font-extrabold text-[#0E1A33]">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.code, item.qty + 1)}
                      aria-label={`Tăng số thùng ${item.name}`}
                      className="grid h-7 w-7 cursor-pointer place-items-center rounded text-sm font-bold text-[#0E1A33] hover:bg-white"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer (.dr-f) */}
        <div className="space-y-2.5 border-t border-[#E3E8F2] bg-[#F8FAFD] p-4">
          {copiedNotice && (
            <p
              role="status"
              className="rounded-xl border border-[#A6F4C5] bg-[#ECFDF3] px-3 py-2 text-xs font-semibold text-[#027A48]"
            >
              {copiedNotice}
            </p>
          )}

          {items.length > 0 && (
            <>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#344054]">
                  <strong>{items.length}</strong> mã · <strong>{totalCartons}</strong> thùng dự kiến
                </span>
                <span
                  title="Mã yêu cầu báo giá"
                  className="rounded-md bg-[#EEF3FF] px-2.5 py-1 font-mono text-xs font-extrabold text-[#0A35A6]"
                >
                  {quoteCode}
                </span>
              </div>

              <button
                type="button"
                onClick={handleSendZalo}
                className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0068FF] px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#0052CC]"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                Gửi danh sách qua Zalo Đồng Thắng (0353 325 353)
              </button>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href="https://phatkiengia.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center rounded-full border border-[#C7D3E8] bg-white px-3 text-xs font-bold text-[#0E1A33] transition hover:border-[#0A35A6] hover:text-[#0A35A6]"
                >
                  Đặt trên phatkiengia.com
                </a>
                <a
                  href="https://dongthangco.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center rounded-full border border-[#C7D3E8] bg-white px-3 text-xs font-bold text-[#0E1A33] transition hover:border-[#0A35A6] hover:text-[#0A35A6]"
                >
                  Đặt trên dongthangco.com
                </a>
              </div>
            </>
          )}

          <Link
            href="/bao-gia"
            onClick={onClose}
            className="flex h-10 w-full items-center justify-center rounded-full bg-[#0E1A33] px-4 text-xs font-extrabold text-white transition hover:bg-[#0A35A6]"
          >
            Gửi yêu cầu có thông tin cửa hàng →
          </Link>
        </div>
      </div>
    </div>
  );
}
