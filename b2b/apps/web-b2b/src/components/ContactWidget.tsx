"use client";
// Widget liên hệ nổi (Phone + Zalo) 100% điều khiển qua CMS (`SiteSettingsConfig.contactWidget`):
// - Hỗ trợ bật/tắt, đổi vị trí (bottom-right / bottom-left), thêm/sửa/xóa/sắp xếp kênh Phone & Zalo.
// - Khi bấm vào kênh Phone → tự điều hướng `tel:<số>`; khi bấm vào kênh Zalo → tự mở `https://zalo.me/...`.
// - Có thể đồng bộ tự động từ dữ liệu thật `companies` (API 0.2.0) nếu CMS để danh sách kênh trống.
import type { Company } from "@fudii/api-client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  resolveContactHref,
  type ContactChannel,
  type ContactWidgetConfig,
} from "@/features/landing/site-settings-schema";

function buildFallbackChannels(companies: Company[]): ContactChannel[] {
  const out: ContactChannel[] = [];
  companies.forEach((c, idx) => {
    if (!c.hotline) return;
    const digits = c.hotline.replace(/[^\d]/g, "");
    if (!digits) return;
    out.push(
      {
        id: `phone-${c.code.toLowerCase()}`,
        type: "phone",
        label: `Gọi ${c.name}`,
        subtitle: c.hotline,
        value: digits,
        enabled: true,
        order: idx * 2,
      },
      {
        id: `zalo-${c.code.toLowerCase()}`,
        type: "zalo",
        label: `Zalo ${c.name}`,
        subtitle: `Mở Zalo ${c.hotline}`,
        value: `https://zalo.me/${digits}`,
        enabled: true,
        order: idx * 2 + 1,
      },
    );
  });
  return out;
}

export function ContactWidget({
  config,
  companies = [],
}: {
  config: ContactWidgetConfig;
  companies?: Company[];
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  const activeChannels = useMemo(() => {
    const source = config.channels.length > 0 ? config.channels : buildFallbackChannels(companies);
    return source.filter((c) => c.enabled).sort((a, b) => a.order - b.order);
  }, [companies, config.channels]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  if (!config.enabled || activeChannels.length === 0) return null;

  const isLeft = config.position === "bottom-left";

  return (
    <div
      ref={containerRef}
      data-cms-widget="contact-floating"
      className={`fixed bottom-5 z-[65] flex flex-col gap-3 ${
        isLeft ? "left-4 items-start sm:left-6" : "right-4 items-end sm:right-6"
      }`}
    >
      {/* Expandable Contact Panel */}
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={config.panelTitle}
          className="v17-mega w-[min(320px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-[#DCE4F2] bg-white shadow-2xl"
        >
          <div className="flex items-start justify-between gap-2 bg-gradient-to-r from-[#0A1F4D] to-[#0A35A6] px-4 py-3.5 text-white">
            <div>
              <p className="text-sm font-extrabold">{config.panelTitle}</p>
              {config.panelSubtitle && (
                <p className="mt-0.5 text-xs leading-snug text-[#C9D6F2]">{config.panelSubtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng hộp liên hệ"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-white transition hover:bg-white/20"
            >
              ✕
            </button>
          </div>

          <ul className="divide-y divide-[#ECE7DE] p-2">
            {activeChannels.map((ch) => {
              const href = resolveContactHref(ch);
              const isZalo = ch.type === "zalo";
              return (
                <li key={ch.id}>
                  <a
                    href={href}
                    target={isZalo ? "_blank" : undefined}
                    rel={isZalo ? "noopener noreferrer" : undefined}
                    data-contact-type={ch.type}
                    className="flex min-h-[52px] items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-[#F4F6F9]"
                  >
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xs font-extrabold text-white shadow-sm ${
                        isZalo ? "bg-[#0068FF]" : "bg-[#16A34A]"
                      }`}
                      aria-hidden="true"
                    >
                      {isZalo ? (
                        "Zalo"
                      ) : (
                        <svg
                          viewBox="0 0 24 24"
                          className="h-5 w-5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M22 16.92v3a2 2 0 01-2.18 2 19.86 19.86 0 01-8.63-3.07 19.5 19.5 0 01-6-6A19.86 19.86 0 012.12 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.12.96.36 1.9.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0122 16.92z"
                          />
                        </svg>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-[#0B1B33]">
                        {ch.label}
                      </span>
                      {ch.subtitle && (
                        <span className="block truncate text-xs text-[#5E6B85]">{ch.subtitle}</span>
                      )}
                    </span>
                    <span aria-hidden="true" className="text-sm font-bold text-[#0A4BD6]">
                      →
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Đóng widget liên hệ" : `${config.buttonLabel} qua điện thoại hoặc Zalo`}
        className="group inline-flex min-h-[52px] items-center gap-2.5 rounded-full bg-gradient-to-r from-[#0A35A6] to-[#0A4BD6] px-5 text-sm font-extrabold text-white shadow-[0_14px_30px_-10px_rgba(10,53,166,0.65)] transition hover:-translate-y-0.5 hover:from-[#062A85] hover:to-[#0A35A6]"
      >
        <span className="relative grid h-8 w-8 place-items-center rounded-full bg-white/15">
          {!open && (
            <span
              aria-hidden="true"
              className="v17-dot-gold absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#F7A800]"
            />
          )}
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
          >
            {open ? (
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M22 16.92v3a2 2 0 01-2.18 2 19.86 19.86 0 01-8.63-3.07 19.5 19.5 0 01-6-6A19.86 19.86 0 012.12 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.12.96.36 1.9.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0122 16.92z"
              />
            )}
          </svg>
        </span>
        <span>{config.buttonLabel}</span>
      </button>
    </div>
  );
}
