/**
 * Trạng thái tắt máy có kiểm soát cho K3s Pod (`SIGTERM` → `/api/health/ready` trả 503).
 * Chỉ dùng bộ nhớ tiến trình Node.js hiện tại; không lưu dữ liệu phiên hay dữ liệu nghiệp vụ.
 */
let shuttingDown = false;
let signalRegistered = false;

export function isShuttingDown(): boolean {
  return shuttingDown;
}

export function markShuttingDown(): void {
  shuttingDown = true;
}

/** Chỉ dùng cho unit test khôi phục trạng thái giữa các ca kiểm thử. */
export function resetShutdownStateForTests(): void {
  shuttingDown = false;
}

export function registerGracefulShutdown(): void {
  if (signalRegistered || typeof process === "undefined" || typeof process.on !== "function") {
    return;
  }
  signalRegistered = true;
  process.on("SIGTERM", markShuttingDown);
  process.on("SIGINT", markShuttingDown);
}
