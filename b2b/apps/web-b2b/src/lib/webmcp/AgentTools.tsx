"use client";

import { lazy, Suspense, useSyncExternalStore } from "react";
import type { ToolName } from "./tools";

// Chỉ tải mã tool (Zod, schema, client API) khi trình duyệt hỗ trợ WebMCP (document.modelContext).
// Trình duyệt thường không tải thêm byte nào → không ảnh hưởng tốc độ trang.
const RegisteredTools = lazy(() => import("./RegisteredTools"));
const noop = () => () => {};
const isSupported = () => "modelContext" in document;

/** Đăng ký tool WebMCP theo trang hiện tại; tự gỡ khi rời trang. */
export function AgentTools({ names }: { names: ToolName[] }) {
  const supported = useSyncExternalStore(noop, isSupported, () => false);
  if (!supported) return null;
  return (
    <Suspense fallback={null}>
      <RegisteredTools names={names} />
    </Suspense>
  );
}
