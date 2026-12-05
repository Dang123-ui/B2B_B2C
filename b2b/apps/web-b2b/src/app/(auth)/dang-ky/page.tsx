import { getBusinessTypes } from "@fudii/api-client";
import type { Metadata } from "next";
import { RegisterForm } from "@/features/auth/RegisterForm";
import { PUBLIC_CACHE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Đăng ký tài khoản",
  alternates: { canonical: "/dang-ky" },
};

export default async function RegisterPage() {
  const businessTypes = await getBusinessTypes(PUBLIC_CACHE);
  return (
    <>
      <h1 className="text-3xl font-bold">Đăng ký tài khoản</h1>
      <p className="mt-1 text-muted-foreground">
        Chọn loại tài khoản. Sau khi đăng ký, FUDII thẩm định thông tin rồi kích hoạt tài khoản.
      </p>
      <RegisterForm businessTypes={businessTypes.map(({ code, name }) => ({ code, name }))} />
    </>
  );
}
