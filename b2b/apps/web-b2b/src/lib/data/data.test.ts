import { ApiError } from "@fudii/api-client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET as liveGet } from "@/app/api/health/live/route";
import { GET as readyGet } from "@/app/api/health/ready/route";
import {
  isShuttingDown,
  markShuttingDown,
  resetShutdownStateForTests,
} from "@/lib/runtime/shutdown";

const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
}));

afterEach(() => {
  notFoundMock.mockClear();
  resetShutdownStateForTests();
});

describe("K3s Health Probes & Data Layer pre-stream 404", () => {
  it("GET /api/health/live luôn trả 200 no-store", async () => {
    const res = liveGet();
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toMatchObject({ status: "ok", service: "web-b2b" });
  });

  it("GET /api/health/ready trả 200 khi sẵn sàng và chuyển ngay 503 sau SIGTERM", async () => {
    expect(isShuttingDown()).toBe(false);
    const okRes = readyGet();
    expect(okRes.status).toBe(200);

    markShuttingDown();
    expect(isShuttingDown()).toBe(true);
    const drainingRes = readyGet();
    expect(drainingRes.status).toBe(503);
    expect(await drainingRes.json()).toMatchObject({ status: "draining" });
  });

  it("resolveOrNotFound gọi notFound() trên lỗi 404 và ném lại lỗi 5xx", async () => {
    const { resolveOrNotFound } = await import("./index");
    await expect(
      resolveOrNotFound(Promise.reject(new ApiError(404, "Không tìm thấy"))),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalledTimes(1);

    await expect(
      resolveOrNotFound(Promise.reject(new ApiError(503, "Service Unavailable"))),
    ).rejects.toThrow("Service Unavailable");
    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });
});
