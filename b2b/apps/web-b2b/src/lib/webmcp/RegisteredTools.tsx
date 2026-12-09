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

export default function RegisteredTools({ names }: { names: ToolName[] }) {
  return (
    <>
      {names.map((n) => (
        <RegisteredTool key={n} name={n} />
      ))}
    </>
  );
}
