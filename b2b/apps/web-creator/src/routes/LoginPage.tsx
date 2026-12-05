import { LoginForm } from "@fudii/auth-client";
import { useNavigate } from "react-router";

const B2B_URL = import.meta.env.VITE_B2B_URL ?? "http://localhost:8080";

export function LoginPage() {
  const navigate = useNavigate();
  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold">FUDII Creator</h1>
      <p className="mt-1 text-muted-foreground">Dành cho KOL, KOC và cộng tác viên.</p>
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
    </main>
  );
}
