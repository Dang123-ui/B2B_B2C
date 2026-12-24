"use client";
// Trang Yêu cầu báo giá riêng (`/bao-gia`) chuẩn bố cục 2 cột `bao-gia.html`:
// - Cột 1: Chọn sản phẩm & số lượng dự kiến (0 giá công khai, 0 giỏ hàng/thanh toán — tuân thủ ADR-02).
// - Cột 2: Thông tin cửa hàng/doanh nghiệp + đồng ý PDPA + tạo mã yêu cầu & gửi nhanh qua Zalo Đồng Thắng (0353 325 353).
import { useMemo, useState, type FormEvent } from "react";

export interface QuoteCatalogItem {
  code: string;
  slug: string;
  name: string;
  brand: string;
  pack: string;
  origin: string;
  imageUrl: string | null;
}

interface SelectedQuoteItem extends QuoteCatalogItem {
  qty: number;
}

const BUSINESS_OPTIONS = [
  "Siêu thị mini",
  "Cửa hàng tạp hóa",
  "Siêu thị tư nhân & Cửa hàng nhập khẩu",
  "Mẹ thông thái",
  "Nhà hàng · Quán ăn",
  "Quán café · Trà",
  "Khách sạn · Resort",
  "Bếp ăn công nghiệp",
  "Đại lý · Nhà phân phối",
  "Nhà máy · Nhãn hàng",
  "Chuyên gia Phát triển Khu vực",
];

const INPUT_CLASS =
  "h-11 w-full rounded-xl border border-[#C7D3E8] bg-white px-3.5 text-sm text-[#0E1A33] outline-none transition placeholder:text-[#98A2B3] focus:border-[#0A35A6] focus:ring-2 focus:ring-[#0A35A6]/15";

export function QuoteRequestStudio({
  catalog,
  zaloDigits = "0353325353",
  hotlineDisplay = "0353 325 353",
}: {
  catalog: QuoteCatalogItem[];
  zaloDigits?: string;
  hotlineDisplay?: string;
}) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<SelectedQuoteItem[]>(() =>
    catalog.slice(0, 2).map((item) => ({ ...item, qty: 2 })),
  );

  // Form fields matching bao-gia.html
  const [biz, setBiz] = useState("");
  const [bizType, setBizType] = useState("");
  const [area, setArea] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [pdpaOk, setPdpaOk] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedCodes = useMemo(() => new Set(selected.map((s) => s.code)), [selected]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return catalog.slice(0, 8);
    return catalog
      .filter((item) =>
        `${item.name} ${item.brand} ${item.code} ${item.origin}`.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [catalog, search]);

  const addItem = (item: QuoteCatalogItem) => {
    setSelected((prev) => {
      const existing = prev.find((p) => p.code === item.code);
      if (existing) {
        return prev.map((p) => (p.code === item.code ? { ...p, qty: p.qty + 1 } : p));
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const updateQty = (code: string, qty: number) => {
    if (qty <= 0) {
      setSelected((prev) => prev.filter((p) => p.code !== code));
      return;
    }
    setSelected((prev) => prev.map((p) => (p.code === code ? { ...p, qty } : p)));
  };

  const buildSummaryText = (refCode: string) => {
    const lines = [
      `YÊU CẦU BÁO GIÁ FOOD2BIZ — Mã: ${refCode}`,
      `Đơn vị: ${biz.trim()} (${bizType})`,
      `Khu vực: ${area.trim()}`,
      `Liên hệ: ${contactName.trim()} · ${phone.trim()}`,
    ];
    if (selected.length > 0) {
      lines.push("Danh sách sản phẩm quan tâm:");
      selected.forEach((it, idx) => {
        lines.push(`${idx + 1}. ${it.name} (${it.pack}) — SL dự kiến: ${it.qty} thùng`);
      });
    }
    if (note.trim()) lines.push(`Ghi chú: ${note.trim()}`);
    return lines.join("\n");
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!biz.trim() || !bizType || !area.trim() || !contactName.trim() || !phone.trim()) {
      setFormError("Vui lòng điền đầy đủ các trường bắt buộc (*).");
      return;
    }
    if (!pdpaOk) {
      setFormError("Vui lòng xác nhận đồng ý Chính sách Bảo vệ Dữ liệu Cá nhân để tiếp tục.");
      return;
    }
    const code = `BG-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
    setSubmittedCode(code);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!submittedCode || typeof navigator === "undefined" || !navigator.clipboard) return;
    await navigator.clipboard.writeText(buildSummaryText(submittedCode));
    setCopied(true);
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
      {/* CỘT 1: Danh sách sản phẩm cần báo giá */}
      <section className="rounded-[20px] border border-[#DCE4F2] bg-white p-6 shadow-[0_20px_50px_-24px_rgba(10,31,77,0.25)] sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECEFF5] pb-4">
          <div>
            <h2 className="v39-fd text-xl font-extrabold text-[#0E1A33] sm:text-2xl">
              1 · Danh sách sản phẩm
            </h2>
            <p className="mt-0.5 text-xs text-[#5B6474]">
              Chọn các mã thực phẩm &amp; số thùng dự kiến để bộ phận kinh doanh lập báo giá riêng.
            </p>
          </div>
          <span className="inline-flex h-8 items-center rounded-full bg-[#EEF3FF] px-3 text-xs font-extrabold text-[#0A35A6]">
            {selected.length} mã đã chọn
          </span>
        </div>

        {/* Selected list */}
        <div className="mt-4 space-y-2.5">
          {selected.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#C7D3E8] bg-[#F8FAFD] p-5 text-center text-sm text-[#5B6474]">
              Chưa chọn mã sản phẩm nào. Bạn có thể chọn nhanh từ danh sách gợi ý bên dưới hoặc gửi
              yêu cầu tư vấn trực tiếp ở cột bên phải.
            </div>
          ) : (
            selected.map((item) => (
              <div
                key={item.code}
                className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#DCE4F2] bg-[#F8FAFD] p-3"
              >
                <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-white p-1.5 ring-1 ring-[#DCE4F2]">
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="text-[11px] font-extrabold text-[#0A35A6]">
                      {item.brand.slice(0, 4)}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#B8892F]">
                    {item.brand} · {item.origin}
                  </span>
                  <p className="truncate text-sm font-bold text-[#0E1A33]">{item.name}</p>
                  <p className="text-xs text-[#5B6474]">{item.pack}</p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Giảm số lượng ${item.name}`}
                    onClick={() => updateQty(item.code, item.qty - 1)}
                    className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-[#C7D3E8] bg-white text-sm font-bold text-[#0E1A33] hover:border-[#0A35A6]"
                  >
                    −
                  </button>
                  <span className="w-14 text-center text-xs font-extrabold text-[#0E1A33]">
                    {item.qty} thùng
                  </span>
                  <button
                    type="button"
                    aria-label={`Tăng số lượng ${item.name}`}
                    onClick={() => updateQty(item.code, item.qty + 1)}
                    className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-[#C7D3E8] bg-white text-sm font-bold text-[#0E1A33] hover:border-[#0A35A6]"
                  >
                    +
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Quick add from catalog */}
        <div className="mt-6 border-t border-[#ECEFF5] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#0E1A33]">Thêm nhanh mã sản phẩm</h3>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên sản phẩm, thương hiệu…"
              className="h-9 w-full rounded-full border border-[#C7D3E8] bg-white px-3.5 text-xs text-[#0E1A33] outline-none focus:border-[#0A35A6] sm:w-60"
            />
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {filteredCatalog.map((item) => {
              const added = selectedCodes.has(item.code);
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => addItem(item)}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                    added
                      ? "border-[#0A35A6] bg-[#EEF3FF]/70"
                      : "border-[#E3E8F2] bg-white hover:border-[#0A35A6] hover:bg-[#F8FAFD]"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#0E1A33]">{item.name}</p>
                    <p className="truncate text-[11px] text-[#5B6474]">
                      {item.brand} · {item.pack}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#0A35A6] px-2.5 py-1 text-[11px] font-bold text-white">
                    {added ? "+1" : "+ Chọn"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* CỘT 2: Thông tin cửa hàng & gửi yêu cầu báo giá */}
      <section className="rounded-[20px] border border-[#DCE4F2] bg-white p-6 shadow-[0_20px_50px_-24px_rgba(10,31,77,0.25)] sm:p-7">
        <div className="border-b border-[#ECEFF5] pb-4">
          <h2 className="v39-fd text-xl font-extrabold text-[#0E1A33] sm:text-2xl">
            2 · Thông tin cửa hàng
          </h2>
          <p className="mt-0.5 text-xs text-[#5B6474]">
            Báo giá gửi trực tiếp theo tên cửa hàng — hỗ trợ hóa đơn VAT &amp; hồ sơ công bố đầy đủ.
          </p>
        </div>

        {submittedCode ? (
          <div role="status" className="mt-5 space-y-4">
            <div className="rounded-2xl border border-[#A6F4C5] bg-[#ECFDF3] p-4">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#027A48]">
                Đã tạo mã yêu cầu báo giá
              </p>
              <p className="v39-fd mt-1 text-2xl font-extrabold text-[#0E1A33]">{submittedCode}</p>
              <p className="mt-1 text-xs text-[#344054]">
                Sao chép nội dung bên dưới và gửi nhanh qua Zalo Đồng Thắng ({hotlineDisplay}) để
                nhận báo giá ngay.
              </p>
            </div>

            <pre className="max-h-56 overflow-auto whitespace-pre-wrap rounded-xl border border-[#DCE4F2] bg-[#F8FAFD] p-3.5 text-xs leading-relaxed text-[#0E1A33]">
              {buildSummaryText(submittedCode)}
            </pre>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-full border border-[#0A35A6] bg-white px-4 text-xs font-extrabold text-[#0A35A6] transition hover:bg-[#EEF3FF]"
              >
                {copied ? "✓ Đã sao chép nội dung" : "Sao chép nội dung báo giá"}
              </button>
              <a
                href={`https://zalo.me/${zaloDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0068FF] px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#0052CC]"
              >
                Gửi qua Zalo {hotlineDisplay} →
              </a>
            </div>

            <button
              type="button"
              onClick={() => setSubmittedCode(null)}
              className="w-full cursor-pointer text-center text-xs font-bold text-[#5B6474] hover:text-[#0A35A6] hover:underline"
            >
              Chỉnh sửa lại yêu cầu báo giá
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="q-biz" className="mb-1.5 block text-[13px] font-bold text-[#0E1A33]">
                Tên cửa hàng / doanh nghiệp *
              </label>
              <input
                id="q-biz"
                type="text"
                required
                value={biz}
                onChange={(e) => setBiz(e.target.value)}
                placeholder="VD: Siêu thị Mini An Khang"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="q-type" className="mb-1.5 block text-[13px] font-bold text-[#0E1A33]">
                Mô hình kinh doanh *
              </label>
              <select
                id="q-type"
                required
                value={bizType}
                onChange={(e) => setBizType(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Chọn…</option>
                {BUSINESS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="q-area" className="mb-1.5 block text-[13px] font-bold text-[#0E1A33]">
                Khu vực giao hàng *
              </label>
              <input
                id="q-area"
                type="text"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="VD: Quận 1, TP. HCM"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="q-name" className="mb-1.5 block text-[13px] font-bold text-[#0E1A33]">
                Người liên hệ *
              </label>
              <input
                id="q-name"
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Họ và tên"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="q-phone"
                className="mb-1.5 block text-[13px] font-bold text-[#0E1A33]"
              >
                Số điện thoại / Zalo *
              </label>
              <input
                id="q-phone"
                type="tel"
                required
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09xx xxx xxx"
                className={INPUT_CLASS}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="q-note" className="mb-1.5 block text-[13px] font-bold text-[#0E1A33]">
                Ghi chú thêm
              </label>
              <textarea
                id="q-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Thời gian giao hàng mong muốn, yêu cầu xuất hóa đơn VAT, mã cần tư vấn thêm…"
                className="w-full rounded-xl border border-[#C7D3E8] bg-white p-3.5 text-sm text-[#0E1A33] outline-none transition placeholder:text-[#98A2B3] focus:border-[#0A35A6] focus:ring-2 focus:ring-[#0A35A6]/15"
              />
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#DCE4F2] bg-[#F8FAFD] p-3 text-xs leading-relaxed text-[#344054] sm:col-span-2">
              <input
                type="checkbox"
                checked={pdpaOk}
                onChange={(e) => setPdpaOk(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#0A35A6]"
              />
              <span>
                Tôi đồng ý cung cấp thông tin liên hệ để FOOD2BIZ và đơn vị phân phối lập báo giá
                theo <strong>Chính sách Bảo vệ Dữ liệu Cá nhân</strong> (bắt buộc để tiếp tục).
              </span>
            </label>

            {formError && (
              <p
                role="alert"
                className="rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-2.5 text-xs font-semibold text-[#B42318] sm:col-span-2"
              >
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="v39-sheen inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0068FF] px-6 text-sm font-extrabold text-white shadow-md transition hover:bg-[#0052CC] sm:col-span-2"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              Tạo mã yêu cầu &amp; gửi qua Zalo
            </button>

            <p className="text-[11.5px] leading-relaxed text-[#5B6474] sm:col-span-2">
              Hệ thống tạo mã yêu cầu và nội dung sẵn để anh/chị gửi trực tiếp qua Zalo Đồng Thắng (
              <a href={`tel:${zaloDigits}`} className="font-bold text-[#0A35A6] hover:underline">
                {hotlineDisplay}
              </a>
              ). Tự động đồng bộ CRM khi kích hoạt API <code>POST /api/v1/public/leads</code> ở đợt
              B2.
            </p>
          </form>
        )}
      </section>
    </div>
  );
}
