import type { Thing, WithContext } from "schema-dts";

/** Nhúng JSON-LD. Escape "<" để nội dung không thể đóng thẻ script (chống XSS). */
export function JsonLd({ data }: { data: WithContext<Thing> | WithContext<Thing>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
