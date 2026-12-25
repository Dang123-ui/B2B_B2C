"use client";
// Các khối tương tác chuẩn 100% FOOD2BIZ v39 (`s21`, `cta12`, `ScrollReveal` + Slide-over Drawer BIZZI & Chuyên viên):
// - `S21Section`: đúng 3 thẻ v39 (`Hỏi BIZZI` mở ngăn kéo BIZZI có typing dots & tìm nhanh,
//   `Gặp chuyên viên kinh doanh` mở ngăn kéo chọn khu vực Bắc/Trung/Nam + hotline thật,
//   `Tạo tài khoản nhận báo giá` → `/dang-ky` nơi người dùng chọn 1 trong 11 mô hình để vào Dashboard sau khi duyệt).
// - `Cta12Section`: hộp liên hệ `#lien-he` với 2 nhà cung cấp thật (luôn hiện kể cả offline),
//   nút `Trình diễn nhanh · Điền mẫu`, floating labels `f12`, hộp PDF Chính sách PDPA,
//   checkbox `ck20` có dấu tích xanh, nút gửi ánh kim `v39-sheen`.
import type { Company } from "@fudii/api-client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { z } from "zod";
import type { Cta12BlockSchema, S21BlockSchema } from "./landing-schema";

type S21Content = z.infer<typeof S21BlockSchema>["content"];
type Cta12Content = z.infer<typeof Cta12BlockSchema>["content"];

const FALLBACK_SUPPLIERS = [
  {
    code: "PKG",
    name: "Phát Kiến Gia",
    hotline: "0344 340 044",
    website: "https://phatkiengia.com",
    address: "86/5 Thích Quảng Đức, Phường Đức Nhuận, TP. HCM",
  },
  {
    code: "DT",
    name: "Đồng Thắng",
    hotline: "0353 325 353",
    website: "https://dongthangco.com",
    address: "438 Nơ Trang Long, Phường Bình Lợi Trung, TP. HCM",
  },
];

const REGIONS = [
  {
    id: "nam",
    name: "TP. HCM & Miền Nam",
    note: "Phụ trách trực tiếp từ kho TP. HCM — giao nhanh nội thành & các tỉnh lân cận.",
    hotline: "0344 340 044",
    company: "Phát Kiến Gia",
  },
  {
    id: "trung",
    name: "Miền Trung & Tây Nguyên",
    note: "Hỗ trợ chọn danh mục theo mùa du lịch, nhà hàng, khách sạn & cửa hàng đặc sản.",
    hotline: "0353 325 353",
    company: "Đồng Thắng",
  },
  {
    id: "bac",
    name: "Hà Nội & Miền Bắc",
    note: "Tư vấn danh mục siêu thị mini, đại lý phân phối và hệ thống HORECA phía Bắc.",
    hotline: "0344 340 044",
    company: "Phát Kiến Gia · Đồng Thắng",
  },
];

export function ScrollReveal({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"visible" | "pending">("visible");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      setState("visible");
      return;
    }

    setState("pending");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setState("visible");
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} data-reveal-state={state} className={`v17-reveal ${className}`}>
      {children}
    </div>
  );
}

function S21Icon({ kind }: { kind: S21Content["cards"][number]["kind"] }) {
  if (kind === "bizzi") {
    return (
      <svg
        className="h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z" />
        <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
      </svg>
    );
  }
  if (kind === "human") {
    return (
      <svg
        className="h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
      </svg>
    );
  }
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

/** 8. `s21` — Đồng hành cùng anh/chị: Hỏi BIZZI · Gặp chuyên viên · Tạo tài khoản nhận báo giá */
export function S21Section({ content, companies }: { content: S21Content; companies: Company[] }) {
  const router = useRouter();
  const [drawer, setDrawer] = useState<"bizzi" | "human" | null>(null);
  const [bizziInput, setBizziInput] = useState("");
  const [selectedRegion, setSelectedRegion] = useState(REGIONS[0].id);

  useEffect(() => {
    const openHuman = () => setDrawer("human");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawer(null);
    };
    window.addEventListener("f2b:open-human", openHuman);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("f2b:open-human", openHuman);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const handleBizziSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = bizziInput.trim();
    setDrawer(null);
    router.push(q ? `/san-pham?q=${encodeURIComponent(q)}` : "/san-pham");
  };

  const suppliers = companies.length > 0 ? companies : FALLBACK_SUPPLIERS;
  const activeRegion = REGIONS.find((r) => r.id === selectedRegion) ?? REGIONS[0];

  return (
    <section id="tu-van" data-cms-section="s21" aria-labelledby="s21h" className="bg-white py-11">
      <div className="v17-wrap">
        <div className="mb-6">
          <span className="v17-eyebrow">{content.eyebrow}</span>
          <h2
            id="s21h"
            className="v39-fd mt-2 text-[clamp(26px,3vw,38px)] font-extrabold leading-tight tracking-[-0.025em] text-[#0E1A33]"
          >
            {content.title}
          </h2>
        </div>

        <div className="grid gap-3.5 md:grid-cols-3">
          {content.cards.map((card) => {
            if (card.kind === "bizzi") {
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      window.dispatchEvent(new CustomEvent("f2b:open-bizzi"));
                    }
                  }}
                  className="group flex cursor-pointer flex-col gap-2 rounded-[18px] border border-[#E3E8F2] bg-white p-[22px] text-left text-[#0E1A33] transition hover:-translate-y-0.5 hover:border-[#0A35A6] hover:shadow-md"
                >
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#EEF3FF] text-[#0A35A6]">
                    <S21Icon kind="bizzi" />
                  </span>
                  <b className="v39-fd mt-1 text-lg font-extrabold">{card.title}</b>
                  <span className="text-[14.5px] leading-relaxed text-[#4A5672]">
                    {card.description}
                  </span>
                  <em className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-bold not-italic text-[#0A35A6]">
                    {card.ctaLabel} →
                  </em>
                </button>
              );
            }

            if (card.kind === "human") {
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setDrawer("human")}
                  className="group flex cursor-pointer flex-col gap-2 rounded-[18px] border border-[#E3E8F2] bg-white p-[22px] text-left text-[#0E1A33] transition hover:-translate-y-0.5 hover:border-[#0A35A6] hover:shadow-md"
                >
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#EEF3FF] text-[#0A35A6]">
                    <S21Icon kind="human" />
                  </span>
                  <b className="v39-fd mt-1 text-lg font-extrabold">{card.title}</b>
                  <span className="text-[14.5px] leading-relaxed text-[#4A5672]">
                    {card.description}
                  </span>
                  <em className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-bold not-italic text-[#0A35A6]">
                    {card.ctaLabel} →
                  </em>
                </button>
              );
            }

            return (
              <Link
                key={card.id}
                href={card.href}
                className="group flex flex-col gap-2 rounded-[18px] border border-[#E3E8F2] bg-white p-[22px] text-left text-[#0E1A33] transition hover:-translate-y-0.5 hover:border-[#0A35A6] hover:shadow-md"
              >
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#EEF3FF] text-[#0A35A6]">
                  <S21Icon kind="account" />
                </span>
                <b className="v39-fd mt-1 text-lg font-extrabold">{card.title}</b>
                <span className="text-[14.5px] leading-relaxed text-[#4A5672]">
                  {card.description}
                </span>
                <em className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-bold not-italic text-[#0A35A6]">
                  {card.ctaLabel} →
                </em>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Slide-Over Drawer for BIZZI or Chuyên viên */}
      {drawer && (
        <div className="fixed inset-0 z-[85] flex justify-end">
          <button
            type="button"
            aria-label="Đóng bảng hỗ trợ"
            onClick={() => setDrawer(null)}
            className="absolute inset-0 bg-[#0E1A33]/45 backdrop-blur-[2px]"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={drawer === "bizzi" ? "Trợ lý BIZZI" : "Gặp chuyên viên kinh doanh"}
            className="relative z-10 flex h-full w-[min(440px,94vw)] flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E3E8F2] px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#EEF3FF] text-[#0A35A6]">
                  <S21Icon kind={drawer} />
                </span>
                <div>
                  <b className="v39-fd block text-base font-extrabold text-[#0E1A33]">
                    {drawer === "bizzi" ? "BIZZI · Trợ lý tìm hàng" : "Chuyên viên kinh doanh"}
                  </b>
                  <small className="flex items-center gap-1.5 text-xs font-semibold text-[#1F9D55]">
                    <span className="h-2 w-2 rounded-full bg-[#1F9D55]" />
                    {drawer === "bizzi" ? "Sẵn sàng gợi ý danh mục" : "Hỗ trợ trong giờ hành chính"}
                  </small>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawer(null)}
                aria-label="Đóng"
                className="grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-[#F1F4FA] text-base text-[#0E1A33]"
              >
                ✕
              </button>
            </div>

            {drawer === "bizzi" ? (
              <div className="flex flex-1 flex-col overflow-y-auto p-5">
                <div className="rounded-[4px_18px_18px_18px] bg-[#EEF3FF] p-4 text-sm leading-relaxed text-[#0E1A33]">
                  Xin chào anh/chị! Nhập tên món ăn, thương hiệu (Tulip, SPAM, Monini, Malee…) hoặc
                  chọn gợi ý bên dưới để tra cứu nhanh 130 mã thực phẩm trên FOOD2BIZ.
                  <span className="v39-ty27 mt-2 flex gap-1" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                </div>

                <p className="mb-2 mt-5 text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#556074]">
                  Hỏi nhanh một chạm
                </p>
                <div className="grid gap-2">
                  {content.bizziQuickPrompts.map((prompt) => (
                    <Link
                      key={prompt}
                      href={`/san-pham?q=${encodeURIComponent(prompt.split(" ").slice(0, 4).join(" "))}`}
                      onClick={() => setDrawer(null)}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#0A35A6]/25 bg-white px-3.5 py-2.5 text-left text-xs font-bold text-[#0A35A6] transition hover:border-[#0A35A6] hover:bg-[#EEF3FF]"
                    >
                      <span>{prompt}</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  ))}
                </div>

                <form onSubmit={handleBizziSubmit} className="mt-auto flex gap-2 pt-5">
                  <input
                    type="text"
                    value={bizziInput}
                    onChange={(e) => setBizziInput(e.target.value)}
                    placeholder="Nhập tên sản phẩm hoặc thương hiệu..."
                    className="h-12 flex-1 rounded-full border border-[#DDE3EE] px-4 text-sm text-[#0E1A33] focus:border-[#0A35A6] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Tìm cùng BIZZI"
                    className="grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full bg-[#0A35A6] text-white hover:bg-[#082B8A]"
                  >
                    →
                  </button>
                </form>
              </div>
            ) : (
              <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
                <p className="text-sm text-[#4A5672]">
                  Chọn khu vực kinh doanh của anh/chị để kết nối đúng chuyên viên phụ trách:
                </p>
                <div className="flex flex-wrap gap-2">
                  {REGIONS.map((rg) => (
                    <button
                      key={rg.id}
                      type="button"
                      onClick={() => setSelectedRegion(rg.id)}
                      className={`cursor-pointer rounded-full border px-3.5 py-2 text-xs font-bold transition ${
                        selectedRegion === rg.id
                          ? "border-[#0A35A6] bg-[#0A35A6] text-white"
                          : "border-[#DCE4F2] bg-white text-[#0E1A33] hover:border-[#0A35A6]"
                      }`}
                    >
                      {rg.name}
                    </button>
                  ))}
                </div>

                <div className="rounded-2xl border border-[#DCE4F2] bg-[#F6F8FC] p-4">
                  <b className="v39-fd block text-base font-extrabold text-[#0E1A33]">
                    {activeRegion.name}
                  </b>
                  <p className="mt-1 text-xs leading-relaxed text-[#4A5672]">{activeRegion.note}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a
                      href={`tel:${activeRegion.hotline.replace(/\s+/g, "")}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0A35A6] px-4 py-2 text-xs font-bold text-white"
                    >
                      Gọi {activeRegion.hotline}
                    </a>
                    <a
                      href={`https://zalo.me/${activeRegion.hotline.replace(/[^\d]/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#0068FF] bg-white px-4 py-2 text-xs font-bold text-[#0068FF]"
                    >
                      Nhắn Zalo
                    </a>
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-[#E3E8F2] pt-4">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#556074]">
                    Liên hệ trực tiếp nhà cung cấp
                  </p>
                  {suppliers.map((c) => (
                    <div
                      key={c.code}
                      className="flex items-center justify-between rounded-xl border border-[#E3E8F2] p-3 text-xs"
                    >
                      <div>
                        <b className="block text-sm text-[#0E1A33]">{c.name}</b>
                        {c.hotline && <span className="font-mono text-[#0A35A6]">{c.hotline}</span>}
                      </div>
                      {c.hotline && (
                        <a
                          href={`tel:${c.hotline.replace(/\s+/g, "")}`}
                          className="rounded-full bg-[#EEF3FF] px-3 py-1.5 font-bold text-[#0A35A6]"
                        >
                          Gọi ngay
                        </a>
                      )}
                    </div>
                  ))}
                </div>

                <Link
                  href="/#lien-he"
                  onClick={() => setDrawer(null)}
                  className="mt-auto rounded-full bg-[#F7A800] py-3 text-center text-sm font-extrabold text-[#0E1A33]"
                >
                  Để lại thông tin để chuyên viên gọi lại →
                </Link>
              </div>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}

/** 13. `cta12` — Form liên hệ tư vấn chuẩn 100% FOOD2BIZ v39 */
export function Cta12Section({
  content,
  companies,
}: {
  content: Cta12Content;
  companies: Company[];
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [pdpConsent, setPdpConsent] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const suppliers = companies.length > 0 ? companies : FALLBACK_SUPPLIERS;

  const handleQuickFill = () => {
    setName("Trần Minh An");
    setEmail("an.minimart@gmail.com");
    setPhone("0908127127 · cần tư vấn kệ nhập khẩu");
    setPdpConsent(true);
    setError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim() || !phone.trim()) {
      setError("Vui lòng nhập đầy đủ họ tên, email công việc và số điện thoại/nhu cầu.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Email công việc chưa đúng định dạng.");
      return;
    }
    if (!pdpConsent) {
      setError("Vui lòng đánh dấu đồng ý Chính Sách Bảo Vệ Dữ Liệu Cá Nhân để gửi thông tin.");
      return;
    }
    setSubmitted(true);
  };

  return (
    <section
      id="lien-he"
      data-cms-section="cta12"
      aria-labelledby="h-cta"
      className="bg-white pb-20 pt-10"
    >
      <div className="v17-wrap">
        <div className="v17-cta12-box rounded-[28px] p-6 text-white sm:p-10 lg:p-14">
          <div className="relative z-10 grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
            {/* Left: Direct Supplier List */}
            <div>
              <span className="inline-block text-xs font-extrabold uppercase tracking-[0.12em] text-[#9DBBFF]">
                {content.eyebrow}
              </span>
              <h2
                id="h-cta"
                className="v39-fd mt-2 text-[clamp(28px,3.2vw,44px)] font-extrabold leading-[1.12] tracking-[-0.025em] text-white"
              >
                {content.titlePrefix}{" "}
                <em className="not-italic text-[#F7A800]">{content.titleAccent}</em>
              </h2>
              <p className="mt-3 max-w-[46ch] text-sm text-[#C9D6F2]">{content.subtitle}</p>

              <ul className="mt-5 flex flex-col gap-2">
                {suppliers.map((c) => (
                  <li
                    key={c.code}
                    className="flex flex-wrap items-baseline gap-x-4 gap-y-1.5 border-t border-[#9DBBFF]/20 py-3 text-[14.5px]"
                  >
                    <b className="min-w-[160px] flex-1 font-bold text-white">{c.name}</b>
                    {c.hotline && (
                      <a
                        href={`tel:${c.hotline.replace(/\s+/g, "")}`}
                        className="border-b border-[#9DBBFF]/35 font-mono text-[#C9D6F2] transition hover:border-white hover:text-white"
                      >
                        {c.hotline}
                      </a>
                    )}
                    {c.website && (
                      <a
                        href={c.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="border-b border-[#9DBBFF]/35 text-[#C9D6F2] transition hover:border-white hover:text-white"
                      >
                        {c.website.replace(/^https?:\/\//, "")}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* Right: Floating-label Form with Quick Fill */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex flex-col gap-3 rounded-2xl border border-[#9DBBFF]/20 bg-white/[0.06] p-5 backdrop-blur-md sm:p-6"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#C9D6F2]">
                <span>Trình diễn nhanh</span>
                <button
                  type="button"
                  onClick={handleQuickFill}
                  className="cursor-pointer rounded-full border border-white/25 bg-white/10 px-3 py-1 font-bold text-white transition hover:bg-white/20"
                >
                  Điền mẫu
                </button>
              </div>

              <label className="v17-f12">
                <input
                  name="n"
                  required
                  autoComplete="name"
                  placeholder=" "
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <span>{content.nameLabel}</span>
              </label>

              <label className="v17-f12">
                <input
                  name="em"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder=" "
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <span>{content.emailLabel}</span>
              </label>

              <label className="v17-f12">
                <input
                  name="ph"
                  required
                  placeholder=" "
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                <span>{content.phoneLabel}</span>
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-xs">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#F7A800]/20 font-mono text-[11px] font-extrabold text-[#F7A800]">
                  PDF
                </span>
                <div className="min-w-0 flex-1">
                  <b className="block text-white">{content.pdpTitle}</b>
                  <small className="text-[#C9D6F2]">{content.pdpSubtitle}</small>
                </div>
                <Link
                  href="/lien-he"
                  className="shrink-0 rounded-lg border border-white/25 px-2.5 py-1 font-bold text-white hover:bg-white/10"
                >
                  Xem
                </Link>
              </div>

              <label className="relative flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#E6EDFB]">
                <input
                  type="checkbox"
                  checked={pdpConsent}
                  onChange={(e) => setPdpConsent(e.target.checked)}
                  className="peer sr-only"
                />
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-[6px] border border-white/70 transition peer-checked:border-[#22C55E] peer-checked:bg-[#22C55E] peer-focus-visible:ring-2 peer-focus-visible:ring-[#7FB0FF]">
                  <svg
                    className={`h-3.5 w-3.5 text-white transition ${pdpConsent ? "opacity-100" : "opacity-0"}`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={3}
                    aria-hidden="true"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
                <span>{content.pdpConsentText}</span>
              </label>

              <label className="relative flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#C9D6F2]">
                <input
                  type="checkbox"
                  checked={marketingConsent}
                  onChange={(e) => setMarketingConsent(e.target.checked)}
                  className="peer sr-only"
                />
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-[6px] border border-white/55 transition peer-checked:border-[#22C55E] peer-checked:bg-[#22C55E] peer-focus-visible:ring-2 peer-focus-visible:ring-[#7FB0FF]">
                  <svg
                    className={`h-3.5 w-3.5 text-white transition ${marketingConsent ? "opacity-100" : "opacity-0"}`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={3}
                    aria-hidden="true"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
                <span>{content.marketingConsentText}</span>
              </label>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-500/20 px-3 py-2 text-xs font-semibold text-red-100"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="v39-sheen mt-1 inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-extrabold text-[#0A1F4D] transition hover:bg-[#F7A800] hover:text-[#0E1A33]"
              >
                {content.submitLabel} →
              </button>

              {submitted && (
                <div
                  role="status"
                  className="v17-cta12-ok rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-3.5 text-xs text-emerald-50"
                >
                  <b className="block text-sm text-white">{content.successTitle}</b>
                  <p className="mt-1 leading-relaxed">{content.successDescription}</p>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
