"use client";
// Đăng nhập + chặn truy cập dùng chung cho 3 web. Backend vẫn là nơi quyết định quyền:
// phần này chỉ điều hướng người dùng cho đúng ứng dụng, không thay kiểm tra quyền ở API.

import { ApiError, login, logout, type HomeApp, type Me } from "@fudii/api-client";
import { useMe } from "@fudii/api-client/react";
import { Button } from "@fudii/ui/components/button";
import { Input } from "@fudii/ui/components/input";
import { Label } from "@fudii/ui/components/label";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const schema = z.object({
  email: z.email("Email không hợp lệ"),
  password: z.string().min(1, "Nhập mật khẩu"),
});
type Values = z.infer<typeof schema>;

/** Form đăng nhập. `onSuccess` nhận tài khoản để ứng dụng tự điều hướng (vd. sang web khác). */
export function LoginForm({
  onSuccess,
  footer,
}: {
  onSuccess: (me: Me) => void;
  footer?: ReactNode;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema) });
  const e = formState.errors;

  const submit = handleSubmit(async ({ email, password }) => {
    setError(null);
    try {
      const me = await login(email, password);
      qc.setQueryData(["me"], me);
      onSuccess(me);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không kết nối được máy chủ, thử lại sau.");
    }
  });

  return (
    <form onSubmit={submit} noValidate className="mt-6 space-y-4">
      <div className="space-y-1">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={!!e.email}
          {...register("email")}
        />
        {e.email && <p className="text-sm text-destructive">{e.email.message}</p>}
      </div>
      <div className="space-y-1">
        <Label htmlFor="password">Mật khẩu</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={!!e.password}
          {...register("password")}
        />
        {e.password && <p className="text-sm text-destructive">{e.password.message}</p>}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={formState.isSubmitting} className="w-full">
        {formState.isSubmitting ? "Đang đăng nhập…" : "Đăng nhập"}
      </Button>
      {footer}
    </form>
  );
}

/** Đăng xuất rồi xóa cache tài khoản. */
export function useLogout() {
  const qc = useQueryClient();
  return async () => {
    await logout();
    qc.setQueryData(["me"], null);
  };
}

/**
 * Chỉ hiển thị `children` khi người dùng đã đăng nhập, đúng ứng dụng và đã được duyệt.
 * Sai ứng dụng → chuyển sang web của họ (me.home_url). Chưa đăng nhập → `onAnonymous`.
 */
export function RequireAuth({
  app,
  onAnonymous,
  children,
}: {
  app: HomeApp;
  onAnonymous: () => void;
  children: (me: Me) => ReactNode;
}) {
  const me = useMe();
  useEffect(() => {
    if (me.data === null) onAnonymous();
    else if (me.data && me.data.home_app !== app) window.location.href = me.data.home_url;
  }, [me.data, app, onAnonymous]);

  if (me.isError)
    return (
      <p role="alert" className="p-6 text-destructive">
        Không kết nối được máy chủ.
      </p>
    );
  if (!me.data || me.data.home_app !== app)
    return <p className="p-6 text-muted-foreground">Đang tải…</p>;
  if (me.data.status !== "active") {
    return (
      <p role="status" className="p-6">
        Tài khoản {me.data.email} đang chờ FUDII thẩm định. Bạn sẽ dùng được sau khi được kích hoạt.
      </p>
    );
  }
  return <>{children(me.data)}</>;
}
