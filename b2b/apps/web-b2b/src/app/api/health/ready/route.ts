import { NextResponse } from "next/server";
import { isShuttingDown, registerGracefulShutdown } from "@/lib/runtime/shutdown";

export const dynamic = "force-dynamic";

registerGracefulShutdown();

/** K3s readinessProbe: trả 503 ngay khi nhận SIGTERM để Ingress rút Pod trước khi drain. */
export function GET() {
  if (isShuttingDown()) {
    return NextResponse.json(
      { status: "draining", service: "web-b2b" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  return NextResponse.json(
    { status: "ready", service: "web-b2b" },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
