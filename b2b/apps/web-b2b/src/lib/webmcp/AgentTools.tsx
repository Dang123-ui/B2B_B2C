"use client";

import { useWebMCP } from "use-webmcp-tool";
import { inputSchemaOf, runTool, TOOLS, type ToolName } from "./tools";

function RegisteredTool({ name }: { name: ToolName }) {
  useWebMCP({
    name,
    description: TOOLS[name].description,
    inputSchema: inputSchemaOf(name),
    annotations: { readOnlyHint: true },
    execute: (args, { signal }) => runTool(name, args, { signal }),
  });
  return null;
}

/**
 * Đăng ký tool WebMCP theo trang hiện tại (gỡ khi rời trang). Trình duyệt không hỗ trợ WebMCP:
 * hook tự bỏ qua, trang vẫn chạy bình thường.
 */
export function AgentTools({ names }: { names: ToolName[] }) {
  return (
    <>
      {names.map((n) => (
        <RegisteredTool key={n} name={n} />
      ))}
    </>
  );
}
