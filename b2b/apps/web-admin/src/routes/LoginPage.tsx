import { LoginForm } from "@fudii/auth-client";
import { useNavigate } from "react-router";

export function LoginPage() {
  const navigate = useNavigate();
  return (
    <main className="grid min-h-screen bg-[#F7F9FD] lg:grid-cols-2">
      <section className="flex min-h-44 flex-col justify-center bg-gradient-to-br from-[#13204A] to-[#1E3FA8] px-6 py-8 text-white sm:px-12 lg:min-h-screen lg:px-16">
        <p className="text-xs font-extrabold uppercase tracking-widest text-[#FFE7A3]">FUDII OS</p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Không gian quản trị</h1>
        <p className="mt-3 max-w-lg text-sm text-[#DCE3F7] sm:text-base">
          Điều hành tài khoản, danh mục và các kênh nội dung trên một hệ thống.
        </p>
      </section>
      <section className="flex items-center justify-center px-4 py-8 sm:px-8">
        <div className="w-full max-w-md rounded-[18px] border border-[#E3E7F2] bg-white p-6 shadow-sm sm:p-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#1E3FA8]">
            Quản trị & vận hành
          </p>
          <h2 className="mt-2 text-2xl font-bold">Đăng nhập</h2>
          <p className="mt-2 text-sm text-[#55618C]">Tài khoản do quản trị viên cấp.</p>
          <LoginForm
            onSuccess={(me) =>
              me.home_app === "admin" ? navigate("/") : window.location.assign(me.home_url)
            }
          />
        </div>
      </section>
    </main>
  );
}
