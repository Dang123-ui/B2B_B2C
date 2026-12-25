// Client SSE công khai chuẩn CONTRACTS.md §5 & FRONTEND.md §3:
// - 1 kết nối chia sẻ duy nhất trên mỗi tab tới `/api/v1/events/public`.
// - Hỗ trợ: Content Version per-aggregate, chống trùng lặp Event ID, từ chối sự kiện cũ (stale version),
//   tự kết nối lại theo exponential backoff + jitter, `resync_required`, dừng khi tab ẩn, hủy sạch khi unmount.
// - Không polling liên tục; không truyền token qua query string.

export interface PublicRealtimeEvent {
  id: string;
  eventType: string;
  schemaVersion: number;
  aggregateType?: string;
  slug?: string;
  version: number;
  resyncRequired?: boolean;
  raw: Record<string, unknown>;
}

export type RealtimeStatus = "idle" | "connecting" | "connected" | "reconnecting" | "closed";

export interface PublicSseOptions {
  url?: string;
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  onEvent: (evt: PublicRealtimeEvent) => void;
  onResyncRequired?: () => void;
  onStatusChange?: (status: RealtimeStatus) => void;
}

const MAX_SEEN_IDS = 500;

export class PublicSseClient {
  private readonly url: string;
  private readonly maxRetries: number;
  private readonly baseDelayMs: number;
  private readonly maxDelayMs: number;
  private readonly onEvent: (evt: PublicRealtimeEvent) => void;
  private readonly onResyncRequired?: () => void;
  private readonly onStatusChange?: (status: RealtimeStatus) => void;

  private es: EventSource | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private retryCount = 0;
  private closed = false;
  private lastEventId: string | null = null;
  private readonly seenEventIds = new Set<string>();
  private readonly aggregateVersions = new Map<string, number>();

  constructor(options: PublicSseOptions) {
    this.url = options.url ?? "/api/v1/events/public";
    this.maxRetries = options.maxRetries ?? 8;
    this.baseDelayMs = options.baseDelayMs ?? 1_500;
    this.maxDelayMs = options.maxDelayMs ?? 30_000;
    this.onEvent = options.onEvent;
    this.onResyncRequired = options.onResyncRequired;
    this.onStatusChange = options.onStatusChange;
  }

  connect() {
    if (this.closed || typeof window === "undefined" || typeof EventSource === "undefined") {
      return;
    }
    this.cleanupSource();
    this.onStatusChange?.(this.retryCount > 0 ? "reconnecting" : "connecting");

    try {
      const es = new EventSource(this.url, { withCredentials: false });
      this.es = es;

      es.onopen = () => {
        this.retryCount = 0;
        this.onStatusChange?.("connected");
      };

      es.onerror = () => {
        this.cleanupSource();
        if (this.closed) return;
        this.scheduleReconnect();
      };

      const knownEvents = [
        "message",
        "catalog.product.published",
        "catalog.product.updated",
        "catalog.product.unpublished",
        "content.revision.published",
        "content.unpublished",
        "page.published",
        "site_settings.published",
        "partner_logos.updated",
        "solution.published",
        "recipe.published",
        "article.published",
        "ecatalogue.published",
        "resync_required",
      ];

      for (const evtName of knownEvents) {
        es.addEventListener(evtName, (rawEvt) => {
          const msg = rawEvt as MessageEvent<string>;
          this.handleIncoming(evtName, msg.lastEventId || "", msg.data);
        });
      }
    } catch {
      this.scheduleReconnect();
    }
  }

  /** Xử lý sự kiện vào (public method để unit test kiểm chứng trực tiếp dedup & stale version). */
  handleIncoming(eventType: string, eventId: string, rawData: string): boolean {
    if (eventType === "resync_required") {
      this.aggregateVersions.clear();
      this.onResyncRequired?.();
      return true;
    }

    let parsed: Record<string, unknown>;
    try {
      const obj = JSON.parse(rawData) as unknown;
      if (!obj || typeof obj !== "object") return false;
      parsed = obj as Record<string, unknown>;
    } catch {
      return false;
    }

    const id =
      eventId ||
      (typeof parsed.event_id === "string" ? parsed.event_id : "") ||
      `${eventType}:${String(parsed.slug ?? "")}:${String(parsed.version ?? "")}`;

    // 1. Chống trùng lặp sự kiện (at-least-once delivery)
    if (id && this.seenEventIds.has(id)) {
      return false;
    }

    // 2. Chống ghi đè bằng phiên bản cũ (stale state protection)
    const slug = typeof parsed.slug === "string" ? parsed.slug : undefined;
    const aggregateType =
      typeof parsed.aggregate_type === "string"
        ? parsed.aggregate_type
        : eventType.split(".")[0];
    const version =
      typeof parsed.version === "number"
        ? parsed.version
        : typeof parsed.aggregate_version === "number"
          ? parsed.aggregate_version
          : 0;

    if (version > 0) {
      const aggKey = `${aggregateType}:${slug ?? "global"}`;
      const prevVersion = this.aggregateVersions.get(aggKey) ?? 0;
      if (version <= prevVersion) {
        return false;
      }
      this.aggregateVersions.set(aggKey, version);
    }

    if (id) {
      this.seenEventIds.add(id);
      this.lastEventId = id;
      if (this.seenEventIds.size > MAX_SEEN_IDS) {
        const oldest = this.seenEventIds.values().next().value;
        if (oldest) this.seenEventIds.delete(oldest);
      }
    }

    if (parsed.resync_required === true) {
      this.onResyncRequired?.();
      return true;
    }

    this.onEvent({
      id,
      eventType,
      schemaVersion: typeof parsed.schema_version === "number" ? parsed.schema_version : 1,
      aggregateType,
      slug,
      version,
      raw: parsed,
    });
    return true;
  }

  getLastEventId(): string | null {
    return this.lastEventId;
  }

  getTrackedVersion(aggregateKey: string): number {
    return this.aggregateVersions.get(aggregateKey) ?? 0;
  }

  pause() {
    this.cleanupSource();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  resume() {
    if (!this.closed && !this.es) {
      this.retryCount = 0;
      this.connect();
    }
  }

  close() {
    this.closed = true;
    this.pause();
    this.onStatusChange?.("closed");
  }

  private cleanupSource() {
    if (this.es) {
      this.es.close();
      this.es = null;
    }
  }

  private scheduleReconnect() {
    if (this.closed || this.retryCount >= this.maxRetries) {
      this.onStatusChange?.("closed");
      return;
    }
    const exp = Math.min(this.maxDelayMs, this.baseDelayMs * 2 ** this.retryCount);
    const jitter = Math.floor(Math.random() * 600);
    this.retryCount += 1;
    this.onStatusChange?.("reconnecting");
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, exp + jitter);
  }
}

/** Xác định xem sự kiện SSE công khai có ảnh hưởng tới route hiện tại của người dùng hay không. */
export function isEventRelevantToPath(evt: PublicRealtimeEvent, pathname: string): boolean {
  const t = evt.eventType;
  if (t === "site_settings.published") return true;
  if (pathname === "/") {
    return (
      t === "page.published" ||
      t === "partner_logos.updated" ||
      t.startsWith("catalog.") ||
      t === "ecatalogue.published" ||
      t === "article.published" ||
      t === "content.revision.published" ||
      t === "content.unpublished"
    );
  }
  if (pathname.startsWith("/san-pham") || pathname.startsWith("/danh-muc")) {
    return t.startsWith("catalog.") || t === "content.unpublished";
  }
  if (pathname.startsWith("/giai-phap")) {
    return (
      t === "solution.published" ||
      t === "content.revision.published" ||
      t === "content.unpublished"
    );
  }
  if (pathname.startsWith("/ecatalogue")) {
    return (
      t === "ecatalogue.published" ||
      t.startsWith("catalog.") ||
      t === "content.revision.published" ||
      t === "content.unpublished"
    );
  }
  if (pathname.startsWith("/cong-thuc")) {
    return (
      t === "recipe.published" ||
      t === "content.revision.published" ||
      t === "content.unpublished"
    );
  }
  if (pathname.startsWith("/goc-am-thuc")) {
    return (
      t === "article.published" ||
      t === "content.revision.published" ||
      t === "content.unpublished"
    );
  }
  return false;
}
