// Server-only On-Demand Revalidation Endpoint (Owner: Frontend Agent B — FRONTEND.md §3).
// - Xác thực chữ ký HMAC-SHA256 (`x-fudii-signature`, `x-fudii-timestamp`, `x-fudii-nonce`) bằng timingSafeEqual.
// - Chống replay attack (cửa sổ ±300s + bộ nhớ nonce có giới hạn) và rate-limit cục bộ.
// - Chỉ chấp nhận danh sách allowlist tags & paths (không bao giờ revalidate đường dẫn tùy ý từ client).
// - Dùng `revalidateTag(tag, { expire: 0 })` của Next.js 16 để đảm bảo unpublish / thu hồi quyền fail-closed ngay lập tức.
import crypto from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isAllowedCacheTag, isAllowedRevalidatePath } from "@/lib/cache/tags";

const REPLAY_WINDOW_SEC = 300;
const MAX_NONCES = 2_000;
const RATE_LIMIT_WINDOW_MS = 10_000;
const RATE_LIMIT_MAX_REQ = 60;

const seenNonces = new Map<string, number>();
let rateWindowStart = Date.now();
let rateCount = 0;

const RevalidatePayloadSchema = z
  .object({
    tags: z.array(z.string().min(1).max(200)).max(50).optional().default([]),
    paths: z.array(z.string().min(1).max(240)).max(50).optional().default([]),
    version: z.union([z.number().int().nonnegative(), z.string().max(64)]).optional(),
    reason: z.enum(["publish", "unpublish", "update", "rollback", "manual"]).optional(),
  })
  .refine((v) => v.tags.length > 0 || v.paths.length > 0, {
    message: "Phải cung cấp ít nhất 1 tag hoặc path cần revalidate.",
  });

function pruneNonces(nowMs: number) {
  const cutoff = nowMs - REPLAY_WINDOW_SEC * 1_000;
  for (const [k, ts] of seenNonces) {
    if (ts < cutoff) seenNonces.delete(k);
  }
  while (seenNonces.size > MAX_NONCES) {
    const firstKey = seenNonces.keys().next().value;
    if (!firstKey) break;
    seenNonces.delete(firstKey);
  }
}

export function resetRevalidateSecurityStateForTests() {
  seenNonces.clear();
  rateWindowStart = Date.now();
  rateCount = 0;
}

export function signRevalidateRequest(
  rawBody: string,
  secret: string,
  timestampSec: number,
  nonce: string,
): string {
  const payload = `${timestampSec}.${nonce}.${rawBody}`;
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

function verifyHmac(expectedHex: string, providedHeader: string): boolean {
  const cleaned = providedHeader.trim().replace(/^sha256=/i, "");
  if (!/^[a-f0-9]{64}$/i.test(cleaned)) return false;
  const a = Buffer.from(expectedHex, "hex");
  const b = Buffer.from(cleaned, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_HMAC_SECRET?.trim();
  if (!secret) {
    return NextResponse.json(
      { code: "REVALIDATE_UNCONFIGURED", message: "REVALIDATE_HMAC_SECRET chưa được cấu hình." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const nowMs = Date.now();
  if (nowMs - rateWindowStart > RATE_LIMIT_WINDOW_MS) {
    rateWindowStart = nowMs;
    rateCount = 0;
  }
  rateCount += 1;
  if (rateCount > RATE_LIMIT_MAX_REQ) {
    return NextResponse.json(
      { code: "RATE_LIMITED", message: "Quá giới hạn yêu cầu revalidate." },
      { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": "10" } },
    );
  }

  const sigHeader = request.headers.get("x-fudii-signature") ?? "";
  const tsHeader = request.headers.get("x-fudii-timestamp") ?? "";
  const nonceHeader = (request.headers.get("x-fudii-nonce") ?? "").trim();

  const tsSec = Number(tsHeader);
  const nowSec = Math.floor(nowMs / 1_000);
  if (!Number.isFinite(tsSec) || Math.abs(nowSec - tsSec) > REPLAY_WINDOW_SEC) {
    return NextResponse.json(
      { code: "INVALID_TIMESTAMP", message: "Timestamp hết hạn hoặc không hợp lệ." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!nonceHeader || nonceHeader.length < 8 || nonceHeader.length > 128) {
    return NextResponse.json(
      { code: "INVALID_NONCE", message: "Thiếu nonce hợp lệ." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  pruneNonces(nowMs);
  if (seenNonces.has(nonceHeader)) {
    return NextResponse.json(
      { code: "REPLAY_DETECTED", message: "Nonce đã được sử dụng." },
      { status: 409, headers: { "Cache-Control": "no-store" } },
    );
  }

  const rawBody = await request.text();
  const expectedSig = signRevalidateRequest(rawBody, secret, tsSec, nonceHeader);
  if (!verifyHmac(expectedSig, sigHeader)) {
    return NextResponse.json(
      { code: "INVALID_SIGNATURE", message: "Chữ ký HMAC không hợp lệ." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  seenNonces.set(nonceHeader, nowMs);

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { code: "INVALID_JSON", message: "Body JSON không hợp lệ." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const parsed = RevalidatePayloadSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "Payload revalidate không hợp lệ." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const invalidTags = parsed.data.tags.filter((t) => !isAllowedCacheTag(t));
  const invalidPaths = parsed.data.paths.filter((p) => !isAllowedRevalidatePath(p));
  if (invalidTags.length > 0 || invalidPaths.length > 0) {
    return NextResponse.json(
      {
        code: "FORBIDDEN_TARGET",
        message: "Tag hoặc path nằm ngoài danh sách cho phép.",
        details: { invalidTags, invalidPaths },
      },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const revalidatedTags: string[] = [];
  for (const tag of parsed.data.tags) {
    revalidateTag(tag, { expire: 0 });
    revalidatedTags.push(tag);
  }

  const revalidatedPaths: string[] = [];
  for (const path of parsed.data.paths) {
    revalidatePath(path);
    revalidatedPaths.push(path);
  }

  return NextResponse.json(
    {
      status: "revalidated",
      revalidatedTags,
      revalidatedPaths,
      version: parsed.data.version ?? null,
      reason: parsed.data.reason ?? "update",
      revalidatedAt: new Date(nowMs).toISOString(),
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
