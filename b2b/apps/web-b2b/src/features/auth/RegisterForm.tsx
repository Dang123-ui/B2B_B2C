"use client";

import { ApiError, register as registerAccount } from "@fudii/api-client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

const ACCOUNT_TYPES = [
  {
    value: "business",
    title: "Doanh nghiệp / Cửa hàng",
    desc: "Siêu thị mini, tạp hóa, nhà hàng, café, khách sạn, bếp ăn, đại lý, nhà máy (11 mô hình).",
    badge: "B2B",
  },
  {
    value: "kol",
    title: "KOL ẩm thực & F&B",
    desc: "Sáng tạo nội dung, review thực phẩm nhập khẩu & hợp tác cùng nhãn hàng.",
    badge: "Creator",
  },
  {
    value: "koc",
    title: "KOC trải nghiệm",
    desc: "Chia sẻ công thức, món ngon gia đình & kết nối nguồn hàng chính ngạch.",
    badge: "Creator",
  },
  {
    value: "ctv",
    title: "Cộng tác viên (CTV)",
    desc: "Giới thiệu điểm bán & phát triển mạng lưới khách hàng kinh doanh thực phẩm.",
    badge: "CTV",
  },
] as const;

const schema = z
  .object({
    account_type: z.enum(["business", "kol", "koc", "ctv"]),
    full_name: z.string().trim().min(1, "Nhập họ tên người liên hệ").max(200),
    email: z.email("Email không hợp lệ"),
    phone: z.string().trim().max(30).optional(),
    password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự").max(128),
    business_type: z.string().optional(),
    organization_name: z.string().trim().max(255).optional(),
    tax_code: z.string().trim().max(20).optional(),
  })
  .refine((v) => v.account_type !== "business" || !!v.business_type, {
    path: ["business_type"],
    message: "Chọn mô hình kinh doanh",
  })
  .refine((v) => v.account_type !== "business" || !!v.organization_name, {
    path: ["organization_name"],
    message: "Nhập tên doanh nghiệp / cửa hàng",
  });
type Values = z.infer<typeof schema>;

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-bold text-[#0E1A33]">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-[11.5px] text-[#5B6474]">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs font-semibold text-[#D92D20]">
          {error}
        </p>
      )}
    </div>
  );
}

function RoleIcon({ type }: { type: Values["account_type"] }) {
  if (type === "business") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.9}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4M9 9h.01M9 13h.01M9 17h.01"
        />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"
      />
    </svg>
  );
}

const INPUT_CLASS =
  "h-11 w-full rounded-xl border border-[#C7D3E8] bg-white px-3.5 text-sm text-[#0E1A33] outline-none transition placeholder:text-[#98A2B3] focus:border-[#0A35A6] focus:ring-2 focus:ring-[#0A35A6]/15";

export function RegisterForm({
  businessTypes,
  initialBusinessType,
}: {
  businessTypes: { code: string; name: string }[];
  initialBusinessType?: string;
}) {
  const [step, setStep] = useState<0 | 1 | 2>(initialBusinessType ? 1 : 0);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, control, setValue, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      account_type: "business",
      business_type: initialBusinessType ?? "",
    },
  });

  const accountType = useWatch({ control, name: "account_type" });
  const isBusiness = accountType === "business";
  const selectedRole = ACCOUNT_TYPES.find((t) => t.value === accountType) ?? ACCOUNT_TYPES[0];
  const e = formState.errors;

  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    try {
      const res = await registerAccount({
        ...v,
        business_type: isBusiness ? v.business_type : undefined,
        organization_name: isBusiness ? v.organization_name : undefined,
        tax_code: isBusiness ? v.tax_code : undefined,
      });
      setDone(res.message);
      setStep(2);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không kết nối được máy chủ, thử lại sau.");
    }
  });

  const STEPS = [
    { idx: 0, label: "1. Chọn vai trò" },
    { idx: 1, label: "2. Thông tin hồ sơ" },
    { idx: 2, label: "3. Gửi thẩm định" },
  ] as const;

  return (
    <div className="space-y-4">
      {/* Reference .rg-steps progress bar */}
      <ol
        aria-label="Các bước đăng ký"
        className="grid grid-cols-3 gap-2 rounded-2xl border border-[#DCE4F2] bg-white p-3.5 shadow-sm"
      >
        {STEPS.map((st) => {
          const active = st.idx <= step;
          const current = st.idx === step;
          return (
            <li
              key={st.idx}
              className={`flex flex-col gap-2 text-xs font-bold sm:text-[13px] ${
                current ? "text-[#0E1A33]" : active ? "text-[#0A35A6]" : "text-[#8A93A3]"
              }`}
            >
              <span
                className={`block h-1.5 rounded-full transition-colors ${
                  active ? "bg-[#0A35A6]" : "bg-[#E3E8F2]"
                }`}
              />
              <span>{st.label}</span>
            </li>
          );
        })}
      </ol>

      {/* Reference .rg-b main card */}
      <div className="rounded-[20px] border border-[#DCE4F2] bg-white p-6 shadow-[0_20px_50px_-24px_rgba(10,31,77,0.28)] sm:p-8">
        {done ? (
          <div role="status" className="py-6 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#DCFCE7] text-2xl font-extrabold text-[#166534]">
              ✓
            </span>
            <h2 className="v39-fd mt-4 text-2xl font-extrabold text-[#0E1A33]">
              Đã tiếp nhận hồ sơ đăng ký
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#4A5672]">{done}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/dang-nhap"
                className="inline-flex h-11 items-center rounded-full bg-[#0A35A6] px-6 text-sm font-bold text-white transition hover:bg-[#082B8A]"
              >
                Tới trang đăng nhập →
              </Link>
              <Link
                href="/"
                className="inline-flex h-11 items-center rounded-full border border-[#C7D3E8] bg-white px-6 text-sm font-bold text-[#0E1A33] transition hover:border-[#0A35A6]"
              >
                Về trang chủ
              </Link>
            </div>
          </div>
        ) : step === 0 ? (
          <div>
            <h2 className="v39-fd text-[22px] font-extrabold text-[#0E1A33]">
              Bạn đăng ký với vai trò nào?
            </h2>
            <p className="mt-1 text-sm text-[#5B6474]">
              Chọn đúng nhóm đối tác để hệ thống mở đúng biểu mẫu và không gian quản trị sau khi
              duyệt.
            </p>

            {/* Reference .rg-types card picker */}
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {ACCOUNT_TYPES.map((t) => {
                const selected = accountType === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => {
                      setValue("account_type", t.value, { shouldValidate: true });
                      setStep(1);
                    }}
                    className={`group flex cursor-pointer flex-col gap-2 rounded-2xl border-[1.5px] p-5 text-left transition hover:-translate-y-0.5 hover:border-[#0A35A6] ${
                      selected
                        ? "border-[#0A35A6] bg-[#EEF3FF]"
                        : "border-[#DCE4F2] bg-white hover:bg-[#F8FAFD]"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#0A35A6] text-white shadow-sm">
                        <RoleIcon type={t.value} />
                      </span>
                      <span className="rounded-full bg-[#FFF4D6] px-2.5 py-0.5 text-[11px] font-extrabold text-[#7A4F00]">
                        {t.badge}
                      </span>
                    </div>
                    <b className="v39-fd mt-1 text-base font-extrabold text-[#0E1A33]">{t.title}</b>
                    <small className="text-[13px] leading-relaxed text-[#5B6474]">{t.desc}</small>
                    <span className="mt-auto pt-1 text-xs font-bold text-[#0A35A6]">
                      Tiếp tục với vai trò này →
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEFF5] pt-4 text-sm text-[#5B6474]">
              <span>Đã có tài khoản FOOD2BIZ?</span>
              <Link href="/dang-nhap" className="font-bold text-[#0A35A6] hover:underline">
                Đăng nhập ngay →
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEFF5] pb-4">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#0A35A6]">
                  Bước 2 / 3 · {selectedRole.badge}
                </span>
                <h2 className="v39-fd mt-0.5 text-[22px] font-extrabold text-[#0E1A33]">
                  Thông tin {selectedRole.title.toLowerCase()}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setStep(0)}
                className="cursor-pointer rounded-full border border-[#C7D3E8] px-3.5 py-1.5 text-xs font-bold text-[#0E1A33] transition hover:border-[#0A35A6] hover:text-[#0A35A6]"
              >
                ← Đổi vai trò
              </button>
            </div>

            <input type="hidden" {...register("account_type")} />

            {isBusiness && (
              <div className="grid gap-4 rounded-2xl border border-[#DCE4F2] bg-[#F8FAFD] p-4 sm:grid-cols-2 sm:p-5">
                <div className="sm:col-span-2">
                  <Field
                    id="business_type"
                    label="Mô hình kinh doanh *"
                    hint="Hệ thống sẽ kích hoạt đúng Dashboard theo mô hình bạn chọn sau khi duyệt."
                    error={e.business_type?.message}
                  >
                    <select
                      id="business_type"
                      className={INPUT_CLASS}
                      {...register("business_type")}
                    >
                      <option value="">— Chọn 1 trong {businessTypes.length} mô hình —</option>
                      {businessTypes.map((b) => (
                        <option key={b.code} value={b.code}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>

                <Field
                  id="organization_name"
                  label="Tên doanh nghiệp / hộ kinh doanh *"
                  error={e.organization_name?.message}
                >
                  <input
                    id="organization_name"
                    type="text"
                    placeholder="VD: Siêu thị Mini An Khang"
                    className={INPUT_CLASS}
                    {...register("organization_name")}
                  />
                </Field>

                <Field
                  id="tax_code"
                  label="Mã số thuế / mã số hộ kinh doanh"
                  hint="Không bắt buộc ngay lúc tạo tài khoản."
                >
                  <input
                    id="tax_code"
                    type="text"
                    inputMode="numeric"
                    placeholder="VD: 0312345678"
                    className={INPUT_CLASS}
                    {...register("tax_code")}
                  />
                </Field>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="full_name"
                label="Họ tên người đại diện / liên hệ *"
                error={e.full_name?.message}
              >
                <input
                  id="full_name"
                  type="text"
                  autoComplete="name"
                  placeholder="Nguyễn Văn A"
                  className={INPUT_CLASS}
                  {...register("full_name")}
                />
              </Field>

              <Field id="phone" label="Số điện thoại">
                <input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="09xx xxx xxx"
                  className={INPUT_CLASS}
                  {...register("phone")}
                />
              </Field>

              <Field id="reg_email" label="Email đăng nhập *" error={e.email?.message}>
                <input
                  id="reg_email"
                  type="email"
                  autoComplete="email"
                  placeholder="ten@doanhnghiep.vn"
                  className={INPUT_CLASS}
                  {...register("email")}
                />
              </Field>

              <Field
                id="reg_password"
                label="Mật khẩu (tối thiểu 8 ký tự) *"
                error={e.password?.message}
              >
                <input
                  id="reg_password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className={INPUT_CLASS}
                  {...register("password")}
                />
              </Field>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-3 text-sm font-semibold text-[#B42318]"
              >
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEFF5] pt-4">
              <p className="text-xs text-[#5B6474]">
                Đã có tài khoản?{" "}
                <Link href="/dang-nhap" className="font-bold text-[#0A35A6] hover:underline">
                  Đăng nhập
                </Link>
              </p>
              <button
                type="submit"
                disabled={formState.isSubmitting}
                className="v39-sheen inline-flex h-11 cursor-pointer items-center justify-center rounded-full bg-[#0A35A6] px-7 text-sm font-extrabold text-white shadow-md transition hover:bg-[#082B8A] disabled:opacity-60"
              >
                {formState.isSubmitting ? "Đang gửi hồ sơ…" : "Gửi hồ sơ đăng ký →"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
