import { LoginForm } from "@fudii/auth-client";
import { useNavigate } from "react-router";

const B2B_URL = import.meta.env.VITE_B2B_URL ?? "http://localhost:8080";

export function LoginPage() {
  const navigate = useNavigate();
  return (
    <main className="grid min-h-screen bg-[#F7F9FD] lg:grid-cols-2">
      <section className="flex min-h-44 flex-col justify-center bg-gradient-to-br from-[#13204A] to-[#1E3FA8] px-6 py-8 text-white sm:px-12 lg:min-h-screen lg:px-16">
        <p className="text-xs font-extrabold uppercase tracking-widest text-[#FFE7A3]">
          FUDII Partner
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Cổng cộng tác viên</h1>
        <p className="mt-3 max-w-lg text-sm text-[#DCE3F7] sm:text-base">
          Tra cứu sản phẩm và tài nguyên nội dung dành cho KOL, KOC và CTV.
        </p>
      </section>
      <section className="flex items-center justify-center px-4 py-8 sm:px-8">
        <div className="w-full max-w-md rounded-[18px] border border-[#E3E7F2] bg-white p-6 shadow-sm sm:p-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#1E3FA8]">
            KOL · KOC · CTV
          </p>
          <h2 className="mt-2 text-2xl font-bold">Đăng nhập</h2>
          <LoginForm
            onSuccess={(me) =>
              me.home_app === "creator" ? navigate("/") : window.location.assign(me.home_url)
            }
            footer={
              <p className="text-sm text-muted-foreground">
                Chưa có tài khoản?{" "}
                <a href={`${B2B_URL}/dang-ky`} className="font-semibold text-primary">
                  Đăng ký cộng tác
                </a>
              </p>
            }
          />
        </div>
      </section>
    </main>
  );
}
