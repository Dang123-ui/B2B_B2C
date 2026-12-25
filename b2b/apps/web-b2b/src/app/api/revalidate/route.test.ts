import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  POST,
  resetRevalidateSecurityStateForTests,
  signRevalidateRequest,
} from "./route";

const revalidateTagMock = vi.fn();
const revalidatePathMock = vi.fn();

vi.mock("next/cache", () => ({
  revalidateTag: (...args: unknown[]) => revalidateTagMock(...args),
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
}));

const TEST_SECRET = "test-fudii-hmac-secret-2026";

function signedRequest(bodyObj: unknown, opts: { ts?: number; nonce?: string; sig?: string } = {}) {
  const raw = JSON.stringify(bodyObj);
  const ts = opts.ts ?? Math.floor(Date.now() / 1_000);
  const nonce = opts.nonce ?? `nonce-${Math.random().toString(36).slice(2, 14)}`;
  const sig = opts.sig ?? signRevalidateRequest(raw, TEST_SECRET, ts, nonce);
  return new Request("http://localhost:3000/api/revalidate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-fudii-signature": sig,
      "x-fudii-timestamp": String(ts),
      "x-fudii-nonce": nonce,
    },
    body: raw,
  });
}

beforeEach(() => {
  process.env.REVALIDATE_HMAC_SECRET = TEST_SECRET;
  resetRevalidateSecurityStateForTests();
  revalidateTagMock.mockClear();
  revalidatePathMock.mockClear();
});

afterEach(() => {
  delete process.env.REVALIDATE_HMAC_SECRET;
});

describe("POST /api/revalidate (HMAC + Allowlist + Replay Protection)", () => {
  it("chấp nhận request ký HMAC hợp lệ và gọi revalidateTag({ expire: 0 }) + revalidatePath", async () => {
    const res = await POST(
      signedRequest({
        tags: ["cms:page:home", "content:solution:tap-hoa"],
        paths: ["/", "/giai-phap/tap-hoa"],
        version: 12,
        reason: "publish",
      }),
    );
    expect(res.status).toBe(200);
    expect(revalidateTagMock).toHaveBeenCalledWith("cms:page:home", { expire: 0 });
    expect(revalidateTagMock).toHaveBeenCalledWith("content:solution:tap-hoa", { expire: 0 });
    expect(revalidatePathMock).toHaveBeenCalledWith("/");
    expect(revalidatePathMock).toHaveBeenCalledWith("/giai-phap/tap-hoa");
  });

  it("từ chối chữ ký sai (401) và timestamp quá hạn (401)", async () => {
    const badSig = await POST(signedRequest({ tags: ["cms:page:home"] }, { sig: "0".repeat(64) }));
    expect(badSig.status).toBe(401);

    const oldTs = await POST(
      signedRequest({ tags: ["cms:page:home"] }, { ts: Math.floor(Date.now() / 1_000) - 900 }),
    );
    expect(oldTs.status).toBe(401);
    expect(revalidateTagMock).not.toHaveBeenCalled();
  });

  it("chặn replay attack khi dùng lại cùng một nonce (409)", async () => {
    const nonce = "fixed-nonce-123456";
    const first = await POST(signedRequest({ tags: ["cms:site-settings"] }, { nonce }));
    expect(first.status).toBe(200);

    const replay = await POST(signedRequest({ tags: ["cms:site-settings"] }, { nonce }));
    expect(replay.status).toBe(409);
  });

  it("chặn tag hoặc path nằm ngoài allowlist (403)", async () => {
    const forbiddenTag = await POST(signedRequest({ tags: ["admin:secret-tag"] }));
    expect(forbiddenTag.status).toBe(403);

    const forbiddenPath = await POST(signedRequest({ paths: ["/tai-khoan/admin"] }));
    expect(forbiddenPath.status).toBe(403);
    expect(revalidateTagMock).not.toHaveBeenCalled();
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });

  it("trả 503 fail-closed khi thiếu REVALIDATE_HMAC_SECRET", async () => {
    delete process.env.REVALIDATE_HMAC_SECRET;
    const res = await POST(signedRequest({ tags: ["cms:page:home"] }));
    expect(res.status).toBe(503);
  });
});
