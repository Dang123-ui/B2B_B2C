"use client";
// Các khối tương tác v17 (`ch10` & `cta12` & `ScrollReveal`):
// - `Ch10Section`: thẻ AI vs Chuyên gia Sales có hiệu ứng spotlight theo con trỏ chuột (`--mx`, `--my`)
//   và hiển thị trực tiếp thông tin 2 công ty nhập khẩu thật từ API (`companies`), không bịa số lượng chuyên gia giả.
// - `Cta12Section`: hộp tư vấn nền navy lưới kỹ thuật, floating labels (`v17-f12`), checkbox PDPA, validate thật.
import type { Company } from "@fudii/api-client";
import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import type { z } from "zod";
import type { Ch10BlockSchema, Cta12BlockSchema } from "./landing-schema";

type Ch10Content = z.infer<typeof Ch10BlockSchema>["content"];
type Cta12Content = z.infer<typeof Cta12BlockSchema>["content"];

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

function SpotlightCard({
  children,
  className,
  isDark = false,
}: {
  children: ReactNode;
  className: string;
  isDark?: boolean;
}) {
  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <div onMouseMove={handleMove} className={`v17-o10 ${isDark ? "is-dark" : ""} ${className}`}>
      {children}
    </div>
  );
}

/** 10. `ch10` — Tư vấn AI vs Chuyên gia Sales (kết nối dữ liệu thật `companies`) */
export function Ch10Section({
  content,
  companies,
}: {
  content: Ch10Content;
  companies: Company[];
}) {
  return (
    <section
      id="tu-van"
      data-cms-section="ch10"
      aria-labelledby="ch10-heading"
      className="bg-[#FAF8F5] py-16"
    >
      <div className="v17-wrap">
        <div className="mb-8">
          <span className="v17-eyebrow">{content.eyebrow}</span>
          <h2
            id="ch10-heading"
            className="mt-2 text-[clamp(28px,3.2vw,42px)] font-extrabold leading-tight tracking-tight text-[#0B1B33]"
          >
            {content.titlePrefix}{" "}
            <em className="v17-serif-em text-[#0A4BD6]">{content.titleAccent}</em>
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Left: AI Card */}
          <SpotlightCard
            isDark
            className="flex flex-col gap-3 rounded-[24px] bg-gradient-to-br from-[#0A1F4D] to-[#0E2F78] p-7 text-[#C9D6F2] shadow-lg sm:p-9"
          >
            <div className="relative z-10 flex items-center justify-between gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-white">
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"
                  />
                </svg>
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#DCE6FB]">
                <i className="v17-dot-live inline-block" />
                {content.aiCard.badge}
              </span>
            </div>

            <h3 className="relative z-10 mt-2 text-[clamp(24px,2.4vw,32px)] font-bold leading-tight text-white">
              {content.aiCard.title}
            </h3>
            <p className="relative z-10 max-w-md text-sm leading-relaxed text-[#C9D6F2]">
              {content.aiCard.description}
            </p>

            <div
              aria-hidden="true"
              className="relative z-10 my-2 flex flex-col gap-2 rounded-2xl border border-white/10 bg-white/[0.06] p-4"
            >
              {content.aiCard.sampleBubbles.map((b, i) => (
                <span
                  key={b.text}
                  style={{ animationDelay: `${0.2 + i * 0.5}s` }}
                  className={`v17-o10-bub max-w-[88%] px-3.5 py-2 text-xs leading-relaxed ${
                    b.kind === "me"
                      ? "self-end rounded-xl rounded-br-sm bg-white font-semibold text-[#0A1F4D]"
                      : b.kind === "plan"
                        ? "self-start rounded-xl rounded-bl-sm bg-[#FDF1E1] font-bold text-[#7A4A06]"
                        : "self-start rounded-xl rounded-bl-sm bg-white/10 text-[#E6EDFB]"
                  }`}
                >
                  {b.text}
                </span>
              ))}
            </div>

            <Link
              href={content.aiCard.ctaHref}
              className="relative z-10 mt-auto inline-flex min-h-[44px] items-center gap-2 pt-2 text-sm font-bold text-white hover:underline"
            >
              {content.aiCard.ctaLabel} →
            </Link>
          </SpotlightCard>

          {/* Right: Human Sales Card backed by real companies */}
          <SpotlightCard className="flex flex-col gap-3 rounded-[24px] border border-[#DCE4F2] bg-white p-7 text-[#2E3A55] shadow-sm sm:p-9">
            <div className="relative z-10 flex items-center justify-between gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#EAF0FD] text-[#0A4BD6]">
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17 20v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2m14-10a4 4 0 11-8 0 4 4 0 018 0zm5 10v-2a4 4 0 00-3-3.87"
                  />
                </svg>
              </span>
              <span className="inline-flex items-center rounded-full bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#2E3A55]">
                {content.humanCard.badge}
              </span>
            </div>

            <h3 className="relative z-10 mt-2 text-[clamp(24px,2.4vw,32px)] font-bold leading-tight text-[#0B1B33]">
              {content.humanCard.title}
            </h3>
            <p className="relative z-10 max-w-md text-sm leading-relaxed text-[#2E3A55]">
              {content.humanCard.description}
            </p>

            {/* 3-Region Bars */}
            <div className="relative z-10 my-2 grid gap-3 sm:grid-cols-3">
              {content.humanCard.regions.map((rg) => (
                <div key={rg.name} className="rounded-xl border border-[#ECE7DE] bg-[#FAF8F5] p-3">
                  <b className="block text-sm font-bold text-[#0B1B33]">{rg.name}</b>
                  <span className="my-2 block h-1.5 w-full overflow-hidden rounded-full bg-[#DCE4F2]">
                    <i
                      className="block h-full rounded-full bg-[#0A4BD6]"
                      style={{ width: `${Math.round(rg.ratio * 100)}%` }}
                    />
                  </span>
                  <small className="block text-[11px] leading-snug text-[#5E6B85]">
                    {rg.detail}
                  </small>
                </div>
              ))}
            </div>

            {/* Real Importer Direct Badges */}
            {companies.length > 0 && (
              <div className="relative z-10 flex flex-wrap items-center gap-2 pt-1">
                {companies.map((c) => (
                  <span
                    key={c.code}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE4F2] bg-[#F4F6F9] px-3 py-1 text-xs font-semibold text-[#0B1B33]"
                  >
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-[#0A35A6] text-[10px] font-extrabold text-white">
                      {c.code.slice(0, 3)}
                    </span>
                    <span>{c.name}</span>
                    {c.hotline && <span className="font-mono text-[#0A4BD6]">· {c.hotline}</span>}
                  </span>
                ))}
              </div>
            )}

            <Link
              href={content.humanCard.ctaHref}
              className="relative z-10 mt-auto inline-flex min-h-[44px] items-center gap-2 pt-2 text-sm font-bold text-[#0A4BD6] hover:underline"
            >
              {content.humanCard.ctaLabel} →
            </Link>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
}

/** 14. `cta12` — Form đăng ký tư vấn & liên hệ trực tiếp */
export function Cta12Section({
  content,
  companies,
}: {
  content: Cta12Content;
  companies: Company[];
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneOrNeed, setPhoneOrNeed] = useState("");
  const [pdpAccepted, setPdpAccepted] = useState(false);
  const [marketingAccepted, setMarketingAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phoneOrNeed.trim()) {
      setError("Vui lòng nhập họ tên và số điện thoại hoặc nhu cầu tư vấn.");
      return;
    }
    if (!pdpAccepted) {
      setError("Vui lòng đánh dấu đồng ý điều khoản cung cấp thông tin tư vấn.");
      return;
    }
    setError(null);
    setSubmitted(true);
  };

  return (
    <section
      id="dat-hang"
      data-cms-section="cta12"
      aria-labelledby="cta12-heading"
      className="bg-[#FAF8F5] py-14"
    >
      <div className="v17-wrap">
        <div className="v17-cta12-box grid items-center gap-8 rounded-[28px] p-7 text-[#C9D6F2] sm:p-10 lg:grid-cols-[1fr_440px] lg:gap-12 lg:p-14">
          <div className="relative z-10">
            <span className="inline-block text-xs font-extrabold uppercase tracking-[0.12em] text-[#9DBBFF]">
              {content.eyebrow}
            </span>
            <h2
              id="cta12-heading"
              className="mt-2.5 text-[clamp(26px,3.2vw,42px)] font-extrabold leading-[1.12] tracking-tight text-white"
            >
              {content.titlePrefix}{" "}
              <em className="v17-serif-em text-[#9DBBFF]">{content.titleAccent}</em>
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#C9D6F2]">
              {content.subtitle}
            </p>

            <ul className="mt-6 space-y-2">
              {companies.map((c) => {
                const phoneDigits = c.hotline?.replace(/[^\d]/g, "") ?? "";
                return (
                  <li
                    key={c.code}
                    className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-[#9DBBFF]/20 py-3 text-sm"
                  >
                    <b className="min-w-[160px] flex-1 text-white">{c.name}</b>
                    {c.hotline && (
                      <a
                        href={`tel:${phoneDigits}`}
                        className="font-mono font-semibold text-[#C9D6F2] underline decoration-[#9DBBFF]/40 underline-offset-4 hover:text-white"
                      >
                        {c.hotline}
                      </a>
                    )}
                    {phoneDigits && (
                      <a
                        href={`https://zalo.me/${phoneDigits}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#7FB0FF] underline decoration-[#7FB0FF]/40 underline-offset-4 hover:text-white"
                      >
                        Zalo
                      </a>
                    )}
                    {c.website && (
                      <a
                        href={c.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#FFC43D] underline decoration-[#FFC43D]/40 underline-offset-4 hover:text-white"
                      >
                        {c.website.replace(/^https?:\/\//, "")}
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="relative z-10 flex flex-col gap-3 rounded-2xl border border-[#9DBBFF]/20 bg-white/[0.07] p-6 backdrop-blur-md"
          >
            <label className="v17-f12">
              <input
                name="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoComplete="name"
                placeholder=" "
              />
              <span>{content.nameLabel}</span>
            </label>

            <label className="v17-f12">
              <input
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder=" "
              />
              <span>{content.emailLabel}</span>
            </label>

            <label className="v17-f12">
              <input
                name="phone"
                value={phoneOrNeed}
                onChange={(e) => setPhoneOrNeed(e.target.value)}
                required
                placeholder=" "
              />
              <span>{content.phoneLabel}</span>
            </label>

            <label className="mt-1 flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#DCE6F5]">
              <input
                type="checkbox"
                checked={pdpAccepted}
                onChange={(e) => setPdpAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#22C55E]"
              />
              <span>{content.pdpConsentText}</span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#DCE6F5]">
              <input
                type="checkbox"
                checked={marketingAccepted}
                onChange={(e) => setMarketingAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#22C55E]"
              />
              <span>{content.marketingConsentText}</span>
            </label>

            {error && (
              <p role="alert" className="text-xs font-semibold text-[#FECDCA]">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="mt-1 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white text-sm font-extrabold text-[#0A1F4D] shadow-md transition hover:bg-[#FFC43D]"
            >
              {content.submitLabel} →
            </button>

            {submitted && (
              <div
                role="status"
                className="v17-cta12-ok rounded-xl border border-[#86EFAC]/40 bg-[#22C55E]/15 p-3.5 text-xs leading-relaxed text-[#DCFCE7]"
              >
                <p className="font-bold">{content.successTitle}</p>
                <p className="mt-1">{content.successDetail}</p>
              </div>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
