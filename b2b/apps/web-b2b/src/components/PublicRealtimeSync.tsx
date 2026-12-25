"use client";
// Gắn kết nối SSE công khai (1 kết nối/tab) cho Web B2B:
// - Chỉ bật khi `NEXT_PUBLIC_ENABLE_REALTIME_SSE !== "0"` và có Backend API phục vụ `/api/v1/events/public`.
// - Khi nhận sự kiện Publish/Unpublish hợp lệ và liên quan tới route hiện tại → gọi `router.refresh()` có debounce
//   (cập nhật Server Components mượt mà không tải lại toàn trang), đồng thời phát `f2b:cms-event` cho các section lắng nghe.
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { isEventRelevantToPath, PublicSseClient } from "@/lib/realtime/public-sse";

export function PublicRealtimeSync({ enabled = true }: { enabled?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    if (!enabled) return;
    if (process.env.NEXT_PUBLIC_ENABLE_REALTIME_SSE === "0") return;

    const triggerRefresh = () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = setTimeout(() => {
        refreshTimerRef.current = null;
        router.refresh();
      }, 450);
    };

    const client = new PublicSseClient({
      url: process.env.NEXT_PUBLIC_SSE_URL || "/api/v1/events/public",
      onEvent: (evt) => {
        window.dispatchEvent(new CustomEvent("f2b:cms-event", { detail: evt }));
        if (isEventRelevantToPath(evt, pathnameRef.current)) {
          triggerRefresh();
        }
      },
      onResyncRequired: () => {
        triggerRefresh();
      },
    });

    const onVisibilityChange = () => {
      if (document.hidden) client.pause();
      else client.resume();
    };

    client.connect();
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      client.close();
    };
  }, [enabled, router]);

  return null;
}
