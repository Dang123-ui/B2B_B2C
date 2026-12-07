"use client";

import { LoginForm } from "@fudii/auth-client";
import Link from "next/link";
import { useRouter } from "next/navigation";

/** Doanh nghiệp ở lại Web B2B; Admin/Staff → Web Admin; KOL/KOC/CTV → Web Creator. */
export function B2BLogin({ next }: { next: string }) {
  const router = useRouter();
  return (
    <LoginForm
      onSuccess={(me) =>
        me.home_app === "b2b" ? router.push(next) : window.location.assign(me.home_url)
      }
      footer={
        <p className="text-sm text-muted-foreground">
          Chưa có tài khoản?{" "}
          <Link href="/dang-ky" className="font-semibold text-primary">
            Đăng ký
          </Link>
        </p>
      }
    />
  );
}
