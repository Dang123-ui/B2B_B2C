import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** K3s livenessProbe: luôn trả 200 nhẹ, không gọi downstream để tránh restart dây chuyền. */
export function GET() {
  return NextResponse.json(
    { status: "ok", service: "web-b2b" },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
