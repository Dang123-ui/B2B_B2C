import { LoginForm } from "@fudii/auth-client";
import { useNavigate } from "react-router";

export function LoginPage() {
  const navigate = useNavigate();
  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold">FUDII Admin</h1>
      <p className="mt-1 text-muted-foreground">
        Dành cho đội ngũ quản trị và vận hành. Tài khoản do quản trị viên cấp.
      </p>
      <LoginForm
        onSuccess={(me) =>
          me.home_app === "admin" ? navigate("/") : window.location.assign(me.home_url)
        }
      />
    </main>
  );
}
