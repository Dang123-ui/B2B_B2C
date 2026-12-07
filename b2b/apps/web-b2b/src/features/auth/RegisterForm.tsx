"use client";

import { ApiError, register as registerAccount } from "@fudii/api-client";
import { Button } from "@fudii/ui/components/button";
import { Input } from "@fudii/ui/components/input";
import { Label } from "@fudii/ui/components/label";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

const ACCOUNT_TYPES = [
  { value: "business", label: "Doanh nghiệp / cửa hàng (mua hàng, dashboard theo loại hình)" },
  { value: "kol", label: "KOL" },
  { value: "koc", label: "KOC" },
  { value: "ctv", label: "Cộng tác viên (CTV)" },
] as const;

const schema = z
  .object({
    account_type: z.enum(["business", "kol", "koc", "ctv"]),
    full_name: z.string().trim().min(1, "Nhập họ tên").max(200),
    email: z.email("Email không hợp lệ"),
    phone: z.string().trim().max(30).optional(),
    password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự").max(128),
    business_type: z.string().optional(),
    organization_name: z.string().trim().max(255).optional(),
    tax_code: z.string().trim().max(20).optional(),
  })
  .refine((v) => v.account_type !== "business" || !!v.business_type, {
    path: ["business_type"],
    message: "Chọn loại hình kinh doanh",
  })
  .refine((v) => v.account_type !== "business" || !!v.organization_name, {
    path: ["organization_name"],
    message: "Nhập tên doanh nghiệp / cửa hàng",
  });
type Values = z.infer<typeof schema>;

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

export function RegisterForm({
  businessTypes,
}: {
  businessTypes: { code: string; name: string }[];
}) {
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, control, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { account_type: "business" },
  });
  const isBusiness = useWatch({ control, name: "account_type" }) === "business";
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
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không kết nối được máy chủ, thử lại sau.");
    }
  });

  if (done)
    return (
      <p role="status" className="mt-6 rounded-lg border bg-card p-4">
        {done}
      </p>
    );

  return (
    <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
      <fieldset className="space-y-2">
        <legend className="font-semibold">Loại tài khoản</legend>
        {ACCOUNT_TYPES.map((t) => (
          <label key={t.value} className="flex items-center gap-2">
            <input type="radio" value={t.value} {...register("account_type")} /> {t.label}
          </label>
        ))}
      </fieldset>
      {isBusiness && (
        <>
          <Field id="business_type" label="Loại hình kinh doanh" error={e.business_type?.message}>
            <select
              id="business_type"
              className="w-full rounded-md border bg-card px-3 py-2"
              {...register("business_type")}
            >
              <option value="">— Chọn —</option>
              {businessTypes.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>
          <Field
            id="organization_name"
            label="Tên doanh nghiệp / cửa hàng"
            error={e.organization_name?.message}
          >
            <Input id="organization_name" {...register("organization_name")} />
          </Field>
          <Field id="tax_code" label="Mã số thuế (nếu có)">
            <Input id="tax_code" inputMode="numeric" {...register("tax_code")} />
          </Field>
        </>
      )}
      <Field id="full_name" label="Họ tên người liên hệ" error={e.full_name?.message}>
        <Input id="full_name" autoComplete="name" {...register("full_name")} />
      </Field>
      <Field id="reg_email" label="Email" error={e.email?.message}>
        <Input id="reg_email" type="email" autoComplete="email" {...register("email")} />
      </Field>
      <Field id="phone" label="Số điện thoại">
        <Input id="phone" type="tel" autoComplete="tel" {...register("phone")} />
      </Field>
      <Field id="reg_password" label="Mật khẩu (tối thiểu 8 ký tự)" error={e.password?.message}>
        <Input
          id="reg_password"
          type="password"
          autoComplete="new-password"
          {...register("password")}
        />
      </Field>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={formState.isSubmitting} className="w-full">
        {formState.isSubmitting ? "Đang gửi…" : "Đăng ký"}
      </Button>
    </form>
  );
}
