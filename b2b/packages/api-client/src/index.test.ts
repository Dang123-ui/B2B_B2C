import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, CSRF_HEADER, getProduct, login, searchProducts } from "./index";

function mockFetch(status: number, body: unknown) {
  const fn = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("api-client", () => {
  it("gửi header chống CSRF cho request ghi, không gửi cho GET", async () => {
    const fn = mockFetch(200, { id: "1" });
    await login("a@b.vn", "matkhau-123");
    const [, init] = fn.mock.calls[0] as [string, RequestInit];
    expect(new Headers(init.headers).get(CSRF_HEADER)).toBe("1");

    mockFetch(200, { total: 0, items: [] });
    await searchProducts({ q: "nước ép" });
    const getCall = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [
      string,
      RequestInit,
    ];
    expect(new Headers(getCall[1].headers).get(CSRF_HEADER)).toBeNull();
    expect(getCall[0]).toContain("/catalog/products?q=n%C6%B0%E1%BB%9Bc+%C3%A9p");
  });

  it("chuyển lỗi backend thành ApiError có thông điệp tiếng Việt", async () => {
    mockFetch(404, { detail: "Không tìm thấy sản phẩm" });
    await expect(getProduct("khong-co")).rejects.toEqual(
      new ApiError(404, "Không tìm thấy sản phẩm"),
    );
    mockFetch(422, { detail: [{ msg: "Field required" }] });
    await expect(getProduct("x")).rejects.toMatchObject({ status: 422, message: "Field required" });
  });

  it("server dùng API_INTERNAL_URL, mã hóa slug", async () => {
    vi.stubEnv("API_INTERNAL_URL", "http://api:8000");
    const fn = mockFetch(200, {});
    await getProduct("a b/c");
    expect(fn.mock.calls[0][0]).toBe("http://api:8000/api/v1/catalog/products/a%20b%2Fc");
    vi.unstubAllEnvs();
  });
});
