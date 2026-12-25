import { describe, expect, it, vi } from "vitest";
import { isEventRelevantToPath, PublicSseClient, type PublicRealtimeEvent } from "./public-sse";

describe("PublicSseClient (Dedup, Stale Version, Resync, Route Scope)", () => {
  it("khử trùng lặp theo event_id và từ chối phiên bản cũ (stale state protection)", () => {
    const received: PublicRealtimeEvent[] = [];
    const client = new PublicSseClient({
      onEvent: (evt) => received.push(evt),
    });

    // Version 5 hợp lệ → nhận
    expect(
      client.handleIncoming(
        "catalog.product.updated",
        "1730000000-0",
        JSON.stringify({ schema_version: 1, slug: "spam-198g", version: 5 }),
      ),
    ).toBe(true);
    expect(received).toHaveLength(1);
    expect(client.getTrackedVersion("catalog:spam-198g")).toBe(5);

    // Lặp lại đúng event_id → bỏ qua
    expect(
      client.handleIncoming(
        "catalog.product.updated",
        "1730000000-0",
        JSON.stringify({ schema_version: 1, slug: "spam-198g", version: 5 }),
      ),
    ).toBe(false);
    expect(received).toHaveLength(1);

    // Event ID mới nhưng version cũ (4 < 5) → từ chối (stale)
    expect(
      client.handleIncoming(
        "catalog.product.updated",
        "1730000001-0",
        JSON.stringify({ schema_version: 1, slug: "spam-198g", version: 4 }),
      ),
    ).toBe(false);
    expect(received).toHaveLength(1);

    // Version mới hơn (6 > 5) → nhận và cập nhật
    expect(
      client.handleIncoming(
        "catalog.product.updated",
        "1730000002-0",
        JSON.stringify({ schema_version: 1, slug: "spam-198g", version: 6 }),
      ),
    ).toBe(true);
    expect(received).toHaveLength(2);
    expect(client.getTrackedVersion("catalog:spam-198g")).toBe(6);
  });

  it("gọi onResyncRequired và reset version khi nhận sự kiện resync_required", () => {
    const onResync = vi.fn();
    const client = new PublicSseClient({
      onEvent: () => {},
      onResyncRequired: onResync,
    });
    client.handleIncoming("page.published", "1-0", JSON.stringify({ slug: "home", version: 10 }));
    expect(client.getTrackedVersion("page:home")).toBe(10);

    client.handleIncoming("resync_required", "2-0", "{}");
    expect(onResync).toHaveBeenCalledTimes(1);
    expect(client.getTrackedVersion("page:home")).toBe(0);
  });

  it("isEventRelevantToPath chỉ làm mới đúng nhóm trang bị ảnh hưởng", () => {
    const recipeEvt: PublicRealtimeEvent = {
      id: "1",
      eventType: "recipe.published",
      schemaVersion: 1,
      slug: "ca-ri-do-vai",
      version: 2,
      raw: {},
    };
    expect(isEventRelevantToPath(recipeEvt, "/cong-thuc/ca-ri-do-vai")).toBe(true);
    expect(isEventRelevantToPath(recipeEvt, "/giai-phap/tap-hoa")).toBe(false);

    const settingsEvt: PublicRealtimeEvent = {
      id: "2",
      eventType: "site_settings.published",
      schemaVersion: 1,
      version: 3,
      raw: {},
    };
    expect(isEventRelevantToPath(settingsEvt, "/giai-phap/tap-hoa")).toBe(true);
    expect(isEventRelevantToPath(settingsEvt, "/")).toBe(true);
  });
});
