"use client";

import { LoginForm } from "@fudii/auth-client";
import Link from "next/link";
import { useRouter } from "next/navigation";

/** Doanh nghiệp ở lại Web B2B; Admin/Staff → Web Admin; KOL/KOC/CTV → Web Creator. */
export function B2BLogin({ next }: { next: string }) {
  const router = useRouter();
  return (
    <div className="[&_button[type=submit]]:h-11 [&_button[type=submit]]:rounded-full [&_button[type=submit]]:bg-[#0A35A6] [&_button[type=submit]]:font-bold [&_button[type=submit]]:hover:bg-[#082B8A] [&_input]:h-11 [&_input]:rounded-xl [&_input]:border-[#C7D3E8] [&_input]:bg-white">
      <LoginForm
        onSuccess={(me) =>
          me.home_app === "b2b" ? router.push(next) : window.location.assign(me.home_url)
        }
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ECEFF5] pt-4 text-sm text-[#5B6474]">
            <span>Chưa có tài khoản?</span>
            <Link href="/dang-ky" className="font-bold text-[#0A35A6] hover:underline">
              Đăng ký &amp; xác minh đối tác →
            </Link>
          </div>
        }
      />
    </div>
  );
}
