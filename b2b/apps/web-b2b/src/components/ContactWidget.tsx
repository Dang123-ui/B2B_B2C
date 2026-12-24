"use client";
// Widget liên hệ nổi siêu gọn (nằm TRÊN widget AI, có hiệu ứng rung + vòng lan sóng gây chú ý):
// - Sử dụng 1 số liên hệ & Zalo duy nhất (mặc định Đồng Thắng 0353 325 353, chỉnh sửa qua CMS).
// - Hộp mở rộng dạng FLOATING (`position: absolute; right: calc(100% + 12px); bottom: 0`) — không đẩy nút AI bên dưới.
import type { Company } from "@fudii/api-client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  resolveContactHref,
  type ContactChannel,
  type ContactWidgetConfig,
} from "@/features/landing/site-settings-schema";

function buildFallbackChannels(companies: Company[]): ContactChannel[] {
  const dt =
    companies.find((c) => /đồng thắng|dong thang|dt/i.test(`${c.code} ${c.name}`)) ??
    companies.find((c) => c.hotline);
  if (!dt?.hotline) return [];
  const digits = dt.hotline.replace(/[^\d]/g, "");
  if (!digits) return [];
  return [
    {
      id: "fallback-phone",
      type: "phone",
      label: `Gọi ${dt.name}`,
      subtitle: dt.hotline,
      value: digits,
      enabled: true,
      order: 0,
    },
    {
      id: "fallback-zalo",
      type: "zalo",
      label: `Zalo ${dt.name}`,
      subtitle: `Nhắn Zalo ${dt.hotline}`,
      value: `https://zalo.me/${digits}`,
      enabled: true,
      order: 1,
    },
  ];
}

export function ContactWidget({
  config,
  companies = [],
  embedded = false,
}: {
  config: ContactWidgetConfig;
  companies?: Company[];
  embedded?: boolean;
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
      className={embedded ? "relative" : `fixed bottom-24 z-[77] ${isLeft ? "left-5" : "right-5"}`}
    >
      {/* Floating Popover sang bên trái nút — không đẩy layout hay che widget AI bên dưới */}
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={config.panelTitle}
          className="v17-mega absolute bottom-0 right-[calc(100%+12px)] z-[85] w-[min(272px,calc(100vw-92px))] overflow-hidden rounded-2xl border border-[#DCE4F2] bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2 bg-[#0E1A33] px-3.5 py-2.5 text-white">
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold">{config.panelTitle}</p>
              {config.panelSubtitle && (
                <p className="truncate text-[11px] text-[#C9D6F2]">{config.panelSubtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng hộp liên hệ"
              className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-[11px] font-bold text-white transition hover:bg-white/20"
            >
              ✕
            </button>
          </div>

          <ul className="divide-y divide-[#ECE7DE] p-1.5">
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
                    className="flex min-h-[46px] items-center gap-2.5 rounded-xl px-2.5 py-2 transition hover:bg-[#F4F6F9]"
                  >
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[11px] font-extrabold text-white ${
                        isZalo ? "bg-[#0068FF]" : "bg-[#16A34A]"
                      }`}
                      aria-hidden="true"
                    >
                      {isZalo ? (
                        "Zalo"
                      ) : (
                        <svg
                          viewBox="0 0 24 24"
                          className="h-4 w-4"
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
                      <span className="block truncate text-xs font-bold text-[#0B1B33]">
                        {ch.label}
                      </span>
                      {ch.subtitle && (
                        <span className="block truncate text-[11px] text-[#5E6B85]">
                          {ch.subtitle}
                        </span>
                      )}
                    </span>
                    <span aria-hidden="true" className="text-xs font-bold text-[#0A4BD6]">
                      →
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Nút tròn Liên hệ có hiệu ứng rung (v39-phone-ring) + sóng lan (v39-phone-pulse) */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Đóng widget liên hệ" : `${config.buttonLabel} qua điện thoại hoặc Zalo`}
        title={config.panelTitle}
        className={`group relative inline-flex h-[52px] w-[52px] cursor-pointer items-center justify-center rounded-full bg-[#16A34A] text-white shadow-[0_12px_26px_-8px_rgba(22,163,74,0.75)] ring-2 ring-white transition hover:scale-105 hover:bg-[#15803D] ${
          open ? "" : "v39-phone-pulse"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          className={`h-5 w-5 ${open ? "" : "v39-phone-ring"}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          aria-hidden="true"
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
      </button>
    </div>
  );
}
