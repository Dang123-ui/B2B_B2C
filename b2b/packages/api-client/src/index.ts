// Client gọi backend dùng chung. Đường dẫn tương đối "/api/v1": qua NGINX (Docker) hoặc qua
// rewrites của `next dev` — cả 3 web cùng origin với API nên không cần CORS.
// Kiểu dữ liệu khớp OpenAPI của backend: /api/v1/openapi.json (xem /api/docs).

export type Role = "admin" | "staff" | "business" | "kol" | "koc" | "ctv";
export type CheckState = "ok" | "error";
export type PortalTab = "overview" | "orders" | "documents" | "profile" | "permissions";

export interface Readiness {
  status: "ok" | "unavailable";
  checks: { database: CheckState; redis: CheckState; worker: CheckState };
}

export interface Segment {
  code: string;
  name: string;
  icon: string;
  persona: string;
  tagline: string;
  accent: string;
  tabs: PortalTab[];
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  business_segment: string | null;
  permissions: string[];
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function api<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const { token, headers, ...rest } = init;
  const res = await fetch(`/api/v1${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body?.detail ?? res.statusText);
  return body as T;
}

/** Trả về kết quả kể cả khi backend báo 503 (để hiển thị phần nào đang lỗi). */
export async function getReadiness(): Promise<Readiness> {
  const res = await fetch("/api/v1/health/ready", { cache: "no-store" });
  return res.json();
}

export const getSegments = () => api<Segment[]>("/business/segments");

export const login = (email: string, password: string) =>
  api<{ access_token: string }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

export const getMe = (token: string) => api<User>("/auth/me", { token });
