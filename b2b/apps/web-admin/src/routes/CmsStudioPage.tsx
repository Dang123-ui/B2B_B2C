import {
  getArticles,
  getCategories,
  getCompanies,
  getRecipe,
  getRecipes,
  getSolutions,
  searchProducts,
  type Solution,
} from "@fudii/api-client";
import { Button } from "@fudii/ui/components/button";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

type CmsTab = "landing" | "logos" | "news" | "solutions" | "recipes" | "settings";

interface SectionDraft {
  id: string;
  type: string;
  label: string;
  enabled: boolean;
}

interface StatDraft {
  key: "products" | "imported" | "origins" | "brands" | "suppliers" | "customers";
  label: string;
  mode: "auto" | "override";
  overrideValue: number;
}

interface LogoDraft {
  id: string;
  name: string;
  group: "customer" | "retail_chain";
  imageUrl: string;
  darkBg: boolean;
  rightsApproved: boolean;
  enabled: boolean;
}

interface MarketNewsDraft {
  id: string;
  slot: "lead" | "side" | "more";
  category: string;
  title: string;
  summary: string;
  sourceName: string;
  sourceUrl: string;
  keyPointsText: string;
  takeaway: string;
}

const INITIAL_SECTIONS: SectionDraft[] = [
  { id: "sec-h25", type: "h25", label: "1. Hero đầu trang & số liệu động", enabled: true },
  { id: "sec-pp27s", type: "pp27s", label: "2. Chọn mô hình kinh doanh (3 tab)", enabled: true },
  { id: "sec-dl27", type: "dl27", label: "3. Nổi bật tuần này (Sản phẩm từ API)", enabled: true },
  { id: "sec-br20", type: "br20", label: "4. Thương hiệu uy tín (từ API)", enabled: true },
  { id: "sec-cl37", type: "cl37", label: "5. Logo khách hàng & chuỗi bán lẻ", enabled: true },
  { id: "sec-k19s", type: "k19s", label: "6. Ngành hàng động & Ô chủ lực Bento", enabled: true },
  { id: "sec-e19", type: "e19", label: "7. eCatalogue theo mô hình", enabled: true },
  {
    id: "sec-s21",
    type: "s21",
    label: "8. Hỏi BIZZI · Gặp chuyên viên · Tài khoản",
    enabled: true,
  },
  { id: "sec-pa26", type: "pa26", label: "9. Cùng phát triển thị trường", enabled: true },
  { id: "sec-g21", type: "g21", label: "10. Mở gian hàng cho Nhà cung cấp", enabled: true },
  {
    id: "sec-n32",
    type: "n32",
    label: "11. Bản tin thị trường (biên tập báo mạng)",
    enabled: true,
  },
  { id: "sec-f19", type: "f19", label: "12. Câu hỏi thường gặp (FAQ + JSON-LD)", enabled: true },
  { id: "sec-cta12", type: "cta12", label: "13. Form liên hệ nhận báo giá", enabled: true },
];

const INITIAL_STATS: StatDraft[] = [
  { key: "products", label: "mã thực phẩm", mode: "auto", overrideValue: 130 },
  { key: "imported", label: "mã nhập khẩu", mode: "auto", overrideValue: 117 },
  { key: "origins", label: "quốc gia xuất xứ", mode: "auto", overrideValue: 7 },
  { key: "brands", label: "thương hiệu", mode: "auto", overrideValue: 21 },
  { key: "suppliers", label: "nhà cung cấp", mode: "auto", overrideValue: 2 },
  { key: "customers", label: "khách hàng tiêu biểu", mode: "auto", overrideValue: 31 },
];

const INITIAL_LOGOS: LogoDraft[] = [
  {
    id: "logo-aeon",
    name: "AEON",
    group: "retail_chain",
    imageUrl: "/images/v39/logo37/chain-aeon.png",
    darkBg: false,
    rightsApproved: true,
    enabled: true,
  },
  {
    id: "logo-winmart",
    name: "WinMart",
    group: "retail_chain",
    imageUrl: "/images/v39/logo37/chain-winmart.png",
    darkBg: false,
    rightsApproved: true,
    enabled: true,
  },
  {
    id: "logo-anam",
    name: "Annam Gourmet",
    group: "customer",
    imageUrl: "/images/v39/logo37/cust-annam.png",
    darkBg: false,
    rightsApproved: true,
    enabled: true,
  },
];

const INITIAL_NEWS: MarketNewsDraft[] = [
  {
    id: "news-1",
    slot: "lead",
    category: "Thị trường bán lẻ",
    title: "Xu hướng thực phẩm nhập khẩu chính ngạch tại minimart & kênh HoReCa",
    summary:
      "Các điểm bán lẻ hiện đại ưu tiên nguồn hàng có đủ hồ sơ công bố, hóa đơn VAT minh bạch và quy cách thùng tối ưu vòng quay vốn.",
    sourceName: "Biên tập từ nguồn báo kinh tế uy tín",
    sourceUrl: "https://vnexpress.net",
    keyPointsText:
      "Người tiêu dùng kiểm tra kỹ xuất xứ và hạn dùng.\nMinimart cần danh mục nhỏ gọn nhưng vòng quay nhanh.\nHóa đơn VAT và công bố sản phẩm là điều kiện bắt buộc.",
    takeaway:
      "Ưu tiên nhóm hàng chủ lực có nhu cầu mua lặp lại cao như thịt hộp, gia vị, dầu ăn và nước ép.",
  },
];

const TAB_LIST: { id: CmsTab; label: string }[] = [
  { id: "landing", label: "Landing Page & Số liệu" },
  { id: "logos", label: "Logo khách hàng" },
  { id: "news", label: "Tin thị trường" },
  { id: "solutions", label: "Giải pháp theo ngành" },
  { id: "recipes", label: "Công thức" },
  { id: "settings", label: "Liên hệ & AI Widget" },
];

export function CmsStudioPage() {
  const [tab, setTab] = useState<CmsTab>("landing");
  const [notice, setNotice] = useState<string>("");

  // Đọc dữ liệu thật từ Backend API 0.2.0 (không mock)
  const categoriesQuery = useQuery({
    queryKey: ["cms-categories"],
    queryFn: () => getCategories(),
  });
  const productsQuery = useQuery({
    queryKey: ["cms-products-total"],
    queryFn: () => searchProducts({ limit: 1, offset: 0 }),
  });
  const companiesQuery = useQuery({ queryKey: ["cms-companies"], queryFn: () => getCompanies() });
  const solutionsQuery = useQuery({ queryKey: ["cms-solutions"], queryFn: () => getSolutions() });
  const recipesQuery = useQuery({ queryKey: ["cms-recipes"], queryFn: () => getRecipes() });
  const articlesQuery = useQuery({ queryKey: ["cms-articles"], queryFn: () => getArticles() });

  // 1. State Landing Page & Số liệu động
  const [sections, setSections] = useState<SectionDraft[]>(INITIAL_SECTIONS);
  const [heroTitle1, setHeroTitle1] = useState("Nguồn hàng phù hợp.");
  const [heroTitleAccent, setHeroTitleAccent] = useState("Kinh doanh hiệu quả.");
  const [heroImageUrl, setHeroImageUrl] = useState("/images/v39/img35/hero.jpg");
  const [showFeaturedCategory, setShowFeaturedCategory] = useState(true);
  const [heroCategorySlug, setHeroCategorySlug] = useState("thit");
  const [stats, setStats] = useState<StatDraft[]>(INITIAL_STATS);

  // 2. State Logo khách hàng & Chuỗi
  const [logos, setLogos] = useState<LogoDraft[]>(INITIAL_LOGOS);
  const [newLogoName, setNewLogoName] = useState("");
  const [newLogoUrl, setNewLogoUrl] = useState("");
  const [newLogoGroup, setNewLogoGroup] = useState<"customer" | "retail_chain">("customer");
  const [newLogoDarkBg, setNewLogoDarkBg] = useState(false);

  // 3. State Tin thị trường biên tập từ báo mạng
  const [newsList, setNewsList] = useState<MarketNewsDraft[]>(INITIAL_NEWS);
  const [selectedNewsId, setSelectedNewsId] = useState<string>(INITIAL_NEWS[0].id);

  // 4. State Giải pháp theo ngành
  const [selectedSegment, setSelectedSegment] = useState<string>("");
  const [solutionDrafts, setSolutionDrafts] = useState<
    Record<string, { name: string; tagline: string; seoTitle: string; metaDescription: string }>
  >({});

  // 5. State Công thức
  const [selectedRecipeSlug, setSelectedRecipeSlug] = useState<string>("");
  const recipeDetailQuery = useQuery({
    queryKey: ["cms-recipe-detail", selectedRecipeSlug],
    queryFn: () => getRecipe(selectedRecipeSlug),
    enabled: Boolean(selectedRecipeSlug),
  });
  const [recipeDrafts, setRecipeDrafts] = useState<
    Record<
      string,
      {
        title: string;
        servings: number;
        timeMinutes: number;
        seoTitle: string;
        metaDescription: string;
      }
    >
  >({});

  // 6. State Liên hệ (1 số duy nhất — mặc định Đồng Thắng 0353 325 353) & AI Widget
  const [hotlineNumber, setHotlineNumber] = useState("0353 325 353");
  const [contactLabel, setContactLabel] = useState("Liên hệ Đồng Thắng");
  const [contactEnabled, setContactEnabled] = useState(true);
  const [aiWidgetEnabled, setAiWidgetEnabled] = useState(true);
  const [aiWidgetName, setAiWidgetName] = useState("BIZZI AI");
  const [aiWidgetTagline, setAiWidgetTagline] = useState("Trợ lý tìm nguồn hàng & quy cách B2B");

  const categories = categoriesQuery.data ?? [];
  const solutions = useMemo(() => solutionsQuery.data ?? [], [solutionsQuery.data]);
  const recipes = recipesQuery.data ?? [];
  const articles = articlesQuery.data ?? [];

  const activeSolution: Solution | undefined = useMemo(() => {
    if (!solutions.length) return undefined;
    return solutions.find((s) => s.segment === selectedSegment) ?? solutions[0];
  }, [selectedSegment, solutions]);

  const activeNews = newsList.find((n) => n.id === selectedNewsId) ?? newsList[0];

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= sections.length) return;
    setSections((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const addPartnerLogo = () => {
    const name = newLogoName.trim();
    const imageUrl = newLogoUrl.trim();
    if (!name || !imageUrl) {
      setNotice("Vui lòng nhập đầy đủ Tên đối tác và Đường dẫn ảnh logo.");
      return;
    }
    setLogos((prev) => [
      ...prev,
      {
        id: `logo-${Date.now()}`,
        name,
        group: newLogoGroup,
        imageUrl,
        darkBg: newLogoDarkBg,
        rightsApproved: true,
        enabled: true,
      },
    ]);
    setNewLogoName("");
    setNewLogoUrl("");
    setNewLogoDarkBg(false);
    setNotice(`Đã thêm logo "${name}" vào bản nháp CMS.`);
  };

  const addMarketNews = () => {
    const id = `news-${Date.now()}`;
    const item: MarketNewsDraft = {
      id,
      slot: "side",
      category: "Thị trường F&B",
      title: "Tiêu đề bản tin mới biên tập lại",
      summary: "Tóm tắt ngắn gọn cho chủ cửa hàng, nhà hàng, đại lý…",
      sourceName: "Nguồn báo gốc",
      sourceUrl: "https://",
      keyPointsText: "Ý chính 1\nÝ chính 2",
      takeaway: "Gợi ý hành động cho chủ cửa hàng",
    };
    setNewsList((prev) => [item, ...prev]);
    setSelectedNewsId(id);
    setNotice("Đã tạo bản nháp tin thị trường mới.");
  };

  const exportCmsBundle = () => {
    const cleanDigits = hotlineNumber.replace(/[^\d]/g, "") || "0900000000";
    const payload = {
      schemaVersion: "cms-bundle-2.1",
      exportedAt: new Date().toISOString(),
      landingPage: {
        pageSlug: "home",
        hero: { titleLine1: heroTitle1, titleAccent: heroTitleAccent, imageUrl: heroImageUrl },
        featuredCategory: {
          showFeaturedHeroCard: showFeaturedCategory,
          heroCategorySlug,
        },
        dynamicStats: stats,
        sectionOrder: sections.map((s, order) => ({
          id: s.id,
          type: s.type,
          enabled: s.enabled,
          order,
        })),
      },
      partnerLogos: {
        customers: logos.filter((l) => l.group === "customer"),
        chains: logos.filter((l) => l.group === "retail_chain"),
      },
      marketNews: newsList.map((n) => ({
        ...n,
        keyPoints: n.keyPointsText
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
      })),
      solutionsOverrides: solutionDrafts,
      recipesOverrides: recipeDrafts,
      siteSettings: {
        contactWidget: {
          enabled: contactEnabled,
          panelTitle: contactLabel,
          singleHotline: hotlineNumber,
          channels: [
            { id: "main-phone", type: "phone", label: "Gọi Hotline", value: cleanDigits },
            { id: "main-zalo", type: "zalo", label: "Nhắn Zalo", value: cleanDigits },
          ],
        },
        aiWidget: {
          enabled: aiWidgetEnabled,
          name: aiWidgetName,
          tagline: aiWidgetTagline,
        },
      },
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "food2biz-cms-draft.json";
    a.click();
    URL.revokeObjectURL(url);
    setNotice(
      "Đã xuất file JSON cấu hình CMS (food2biz-cms-draft.json). Khi Backend Agent A mở API ghi CMS theo docs/architecture/cms-api-contract.md, nút này sẽ lưu thẳng lên PostgreSQL & đẩy SSE cập nhật tức thì.",
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#13204A]">Quản trị CMS (Tập trung)</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Quản trị thống nhất Landing Page, Số liệu động, Ngành hàng chủ lực, Logo khách hàng, Tin
            thị trường, Giải pháp theo ngành, Công thức, Hotline 1 số &amp; Widget AI — theo đúng
            hợp đồng API không chồng chéo (<code>docs/architecture/cms-api-contract.md</code>).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={exportCmsBundle}>
            Xuất JSON cấu hình CMS
          </Button>
        </div>
      </div>

      {/* Trạng thái kết nối Backend thật (trung thực) */}
      <div className="rounded-xl border border-[#DCE4F2] bg-white p-4 text-xs text-[#344054]">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <span>
            <strong>Backend Catalog/Content (đọc thật):</strong>{" "}
            {categoriesQuery.isError
              ? "Chưa kết nối API (:8000)"
              : `${productsQuery.data?.total ?? 0} sản phẩm · ${categories.length} ngành hàng · ${solutions.length} giải pháp · ${recipes.length} công thức · ${companiesQuery.data?.length ?? 0} nhà cung cấp`}
          </span>
          <span className="rounded-full bg-[#FFF4D6] px-2.5 py-0.5 font-semibold text-[#7A4F00]">
            API ghi CMS (pages / partner-logos / site-settings): đang chờ Agent A mở theo hợp đồng
          </span>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-lg border border-[#BFD2FA] bg-[#EEF3FF] px-4 py-3 text-sm font-medium text-[#0A35A6]"
        >
          {notice}
        </div>
      )}

      {/* Sub-tabs trong 1 tab CMS duy nhất */}
      <div
        role="tablist"
        aria-label="Khu vực quản trị CMS"
        className="flex flex-wrap gap-2 border-b border-[#DCE4F2] pb-3"
      >
        {TAB_LIST.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`cursor-pointer rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                active
                  ? "bg-[#1E3FA8] text-white shadow-sm"
                  : "bg-white text-[#344054] hover:bg-[#EEF3FF] hover:text-[#1E3FA8]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: LANDING PAGE & SỐ LIỆU ĐỘNG */}
      {tab === "landing" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="space-y-4 rounded-xl border bg-white p-5">
            <h2 className="text-lg font-bold">Thứ tự &amp; ẩn/hiện 13 section Landing Page</h2>
            <ul className="space-y-2">
              {sections.map((sec, idx) => (
                <li
                  key={sec.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#E3E8F2] px-3 py-2 text-sm"
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={sec.enabled}
                      onChange={(e) =>
                        setSections((prev) =>
                          prev.map((item) =>
                            item.id === sec.id ? { ...item, enabled: e.target.checked } : item,
                          ),
                        )
                      }
                    />
                    <span
                      className={sec.enabled ? "font-medium" : "text-muted-foreground line-through"}
                    >
                      {sec.label}
                    </span>
                  </label>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                    >
                      ↑
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={idx === sections.length - 1}
                      onClick={() => moveSection(idx, 1)}
                    >
                      ↓
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <div className="space-y-6">
            <section className="space-y-3 rounded-xl border bg-white p-5">
              <h2 className="text-lg font-bold">Hero &amp; Ngành hàng chủ lực (Bento)</h2>
              <div className="grid gap-3">
                <label className="text-sm font-medium">
                  Tiêu đề Hero dòng 1
                  <input
                    type="text"
                    value={heroTitle1}
                    onChange={(e) => setHeroTitle1(e.target.value)}
                    className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                  />
                </label>
                <label className="text-sm font-medium">
                  Tiêu đề Hero nhấn mạnh (vàng)
                  <input
                    type="text"
                    value={heroTitleAccent}
                    onChange={(e) => setHeroTitleAccent(e.target.value)}
                    className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                  />
                </label>
                <label className="text-sm font-medium">
                  Ảnh nền Hero
                  <input
                    type="text"
                    value={heroImageUrl}
                    onChange={(e) => setHeroImageUrl(e.target.value)}
                    className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                  />
                </label>

                <div className="rounded-lg border border-[#DCE4F2] bg-[#F8FAFD] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#0E1A33]">
                      Ngành hàng chủ lực chiếm ô lớn Bento (không cố định 13 ngành)
                    </span>
                    <label className="flex items-center gap-1.5 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={showFeaturedCategory}
                        onChange={(e) => setShowFeaturedCategory(e.target.checked)}
                      />
                      Bật ô lớn nổi bật
                    </label>
                  </div>
                  <select
                    value={heroCategorySlug}
                    onChange={(e) => setHeroCategorySlug(e.target.value)}
                    className="mt-2 w-full rounded-md border bg-white px-3 py-2 text-sm"
                  >
                    {categories.length > 0 ? (
                      categories.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name} ({c.product_count} mã) — slug: {c.slug}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="thit">Thịt nguội &amp; thịt hộp (mặc định v39)</option>
                        <option value="dau-an">Dầu ăn &amp; dầu ô-liu</option>
                        <option value="nuoc-ep">Nước ép &amp; đồ uống</option>
                        <option value="gia-vi">Gia vị &amp; xốt</option>
                        <option value="banh-keo">Bánh kẹo &amp; ngũ cốc</option>
                      </>
                    )}
                  </select>
                </div>
              </div>
            </section>

            <section className="space-y-3 rounded-xl border bg-white p-5">
              <h2 className="text-lg font-bold">Số liệu động (Auto từ Backend / Ghi đè tay)</h2>
              <div className="space-y-2.5">
                {stats.map((st, idx) => (
                  <div
                    key={st.key}
                    className="grid items-center gap-2 rounded-lg border border-[#E3E8F2] p-2.5 sm:grid-cols-[1fr_130px_110px]"
                  >
                    <input
                      type="text"
                      value={st.label}
                      onChange={(e) =>
                        setStats((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, label: e.target.value } : item,
                          ),
                        )
                      }
                      className="rounded border px-2.5 py-1.5 text-sm font-medium"
                    />
                    <select
                      value={st.mode}
                      onChange={(e) =>
                        setStats((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, mode: e.target.value as "auto" | "override" }
                              : item,
                          ),
                        )
                      }
                      className="rounded border bg-white px-2 py-1.5 text-xs font-semibold"
                    >
                      <option value="auto">Tự động API</option>
                      <option value="override">Nhập tay</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      disabled={st.mode === "auto"}
                      value={st.overrideValue}
                      onChange={(e) =>
                        setStats((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, overrideValue: Math.max(0, Number(e.target.value) || 0) }
                              : item,
                          ),
                        )
                      }
                      className="rounded border px-2.5 py-1.5 text-sm disabled:bg-[#F4F6F9] disabled:text-muted-foreground"
                    />
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: LOGO KHÁCH HÀNG & CHUỖI BÁN LẺ */}
      {tab === "logos" && (
        <div className="space-y-6">
          <section className="rounded-xl border bg-white p-5">
            <h2 className="text-lg font-bold">Thêm logo khách hàng / hệ thống bán lẻ mới</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Đồng bộ qua endpoint <code>GET/POST/PUT/DELETE /api/v1/admin/partner-logos</code> — tự
              động cập nhật dải chạy <code>cl37</code> và bộ đếm khách hàng/chuỗi trên trang chủ.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              <input
                type="text"
                placeholder="Tên đối tác (VD: Co.opmart)"
                value={newLogoName}
                onChange={(e) => setNewLogoName(e.target.value)}
                className="rounded-md border px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="URL ảnh (/images/... hoặc https://...)"
                value={newLogoUrl}
                onChange={(e) => setNewLogoUrl(e.target.value)}
                className="rounded-md border px-3 py-2 text-sm"
              />
              <select
                value={newLogoGroup}
                onChange={(e) => setNewLogoGroup(e.target.value as "customer" | "retail_chain")}
                className="rounded-md border bg-white px-3 py-2 text-sm"
              >
                <option value="customer">Nhóm 1: Khách hàng nhập hàng</option>
                <option value="retail_chain">Nhóm 2: Hệ thống bán lẻ &amp; siêu thị</option>
              </select>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={newLogoDarkBg}
                    onChange={(e) => setNewLogoDarkBg(e.target.checked)}
                  />
                  Nền tối
                </label>
                <Button size="sm" onClick={addPartnerLogo}>
                  + Thêm logo
                </Button>
              </div>
            </div>
          </section>

          <section className="rounded-xl border bg-white p-5">
            <h2 className="text-lg font-bold">Danh sách logo đang quản trị ({logos.length})</h2>
            <div className="mt-4 divide-y">
              {logos.map((logo) => (
                <div
                  key={logo.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-[#0E1A33]">{logo.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {logo.group === "customer" ? "Khách hàng nhập hàng" : "Chuỗi bán lẻ"} ·{" "}
                      {logo.imageUrl}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <label className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={logo.rightsApproved}
                        onChange={(e) =>
                          setLogos((prev) =>
                            prev.map((l) =>
                              l.id === logo.id ? { ...l, rightsApproved: e.target.checked } : l,
                            ),
                          )
                        }
                      />
                      Đã duyệt quyền (Q4)
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={logo.enabled}
                        onChange={(e) =>
                          setLogos((prev) =>
                            prev.map((l) =>
                              l.id === logo.id ? { ...l, enabled: e.target.checked } : l,
                            ),
                          )
                        }
                      />
                      Hiển thị
                    </label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setLogos((prev) => prev.filter((l) => l.id !== logo.id))}
                    >
                      Xóa
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: TIN THỊ TRƯỜNG BIÊN TẬP TỪ BÁO MẠNG */}
      {tab === "news" && (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <section className="space-y-3 rounded-xl border bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">Bản tin thị trường ({newsList.length})</h2>
              <Button size="sm" onClick={addMarketNews}>
                + Bài mới
              </Button>
            </div>
            <ul className="space-y-2">
              {newsList.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedNewsId(n.id)}
                    className={`w-full cursor-pointer rounded-lg border p-3 text-left text-sm transition ${
                      activeNews?.id === n.id
                        ? "border-[#1E3FA8] bg-[#EEF3FF]"
                        : "border-[#E3E8F2] hover:bg-[#F8FAFD]"
                    }`}
                  >
                    <span className="text-[11px] font-bold uppercase text-[#C8102E]">
                      {n.slot} · {n.category}
                    </span>
                    <p className="mt-1 line-clamp-2 font-semibold">{n.title}</p>
                  </button>
                </li>
              ))}
            </ul>
            {articles.length > 0 && (
              <p className="border-t pt-3 text-xs text-muted-foreground">
                Backend hiện có {articles.length} bài viết trong Góc ẩm thực / Nội dung.
              </p>
            )}
          </section>

          {activeNews && (
            <section className="space-y-3 rounded-xl border bg-white p-5">
              <h2 className="text-lg font-bold">
                Biên tập lại tin từ báo mạng (chuẩn trích nguồn)
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium">
                  Vị trí hiển thị trên Landing Page
                  <select
                    value={activeNews.slot}
                    onChange={(e) =>
                      setNewsList((prev) =>
                        prev.map((n) =>
                          n.id === activeNews.id
                            ? { ...n, slot: e.target.value as MarketNewsDraft["slot"] }
                            : n,
                        ),
                      )
                    }
                    className="mt-1 w-full rounded-md border bg-white px-3 py-2 text-sm"
                  >
                    <option value="lead">Bài tiêu điểm chính (cột trái lớn)</option>
                    <option value="side">Tin cột phải (3 tin nổi bật)</option>
                    <option value="more">Hàng tin bổ sung (3 tin dưới)</option>
                  </select>
                </label>
                <label className="text-sm font-medium">
                  Chuyên mục
                  <input
                    type="text"
                    value={activeNews.category}
                    onChange={(e) =>
                      setNewsList((prev) =>
                        prev.map((n) =>
                          n.id === activeNews.id ? { ...n, category: e.target.value } : n,
                        ),
                      )
                    }
                    className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                  />
                </label>
              </div>
              <label className="block text-sm font-medium">
                Tiêu đề biên tập lại
                <input
                  type="text"
                  value={activeNews.title}
                  onChange={(e) =>
                    setNewsList((prev) =>
                      prev.map((n) =>
                        n.id === activeNews.id ? { ...n, title: e.target.value } : n,
                      ),
                    )
                  }
                  className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium">
                  Tên nguồn báo gốc
                  <input
                    type="text"
                    value={activeNews.sourceName}
                    onChange={(e) =>
                      setNewsList((prev) =>
                        prev.map((n) =>
                          n.id === activeNews.id ? { ...n, sourceName: e.target.value } : n,
                        ),
                      )
                    }
                    className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                  />
                </label>
                <label className="text-sm font-medium">
                  Link bài báo gốc tham khảo
                  <input
                    type="url"
                    value={activeNews.sourceUrl}
                    onChange={(e) =>
                      setNewsList((prev) =>
                        prev.map((n) =>
                          n.id === activeNews.id ? { ...n, sourceUrl: e.target.value } : n,
                        ),
                      )
                    }
                    className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                  />
                </label>
              </div>
              <label className="block text-sm font-medium">
                Tóm tắt ngắn
                <textarea
                  rows={2}
                  value={activeNews.summary}
                  onChange={(e) =>
                    setNewsList((prev) =>
                      prev.map((n) =>
                        n.id === activeNews.id ? { ...n, summary: e.target.value } : n,
                      ),
                    )
                  }
                  className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-sm font-medium">
                Các ý chính (mỗi dòng 1 ý)
                <textarea
                  rows={3}
                  value={activeNews.keyPointsText}
                  onChange={(e) =>
                    setNewsList((prev) =>
                      prev.map((n) =>
                        n.id === activeNews.id ? { ...n, keyPointsText: e.target.value } : n,
                      ),
                    )
                  }
                  className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-sm font-medium">
                Góc nhìn FOOD2BIZ (&quot;Với anh/chị:&quot;)
                <textarea
                  rows={2}
                  value={activeNews.takeaway}
                  onChange={(e) =>
                    setNewsList((prev) =>
                      prev.map((n) =>
                        n.id === activeNews.id ? { ...n, takeaway: e.target.value } : n,
                      ),
                    )
                  }
                  className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                />
              </label>
            </section>
          )}
        </div>
      )}

      {/* TAB 4: GIẢI PHÁP THEO NGÀNH (/giai-phap/[segment]) */}
      {tab === "solutions" && (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <section className="space-y-2 rounded-xl border bg-white p-4">
            <h2 className="font-bold">Trang Giải pháp theo ngành ({solutions.length})</h2>
            {solutionsQuery.isError && (
              <p className="text-xs text-destructive">
                Chưa tải được danh sách giải pháp từ Backend (:8000).
              </p>
            )}
            <ul className="space-y-1.5">
              {solutions.map((s) => (
                <li key={s.segment}>
                  <button
                    type="button"
                    onClick={() => setSelectedSegment(s.segment)}
                    className={`w-full cursor-pointer rounded-lg border px-3 py-2 text-left text-sm transition ${
                      activeSolution?.segment === s.segment
                        ? "border-[#1E3FA8] bg-[#EEF3FF] font-semibold"
                        : "border-[#E3E8F2] hover:bg-[#F8FAFD]"
                    }`}
                  >
                    {s.name}
                    <span className="block text-xs text-muted-foreground">
                      /giai-phap/{s.segment}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-4 rounded-xl border bg-white p-5">
            <h2 className="text-lg font-bold">
              Biên tập trang Giải pháp {activeSolution ? `— ${activeSolution.name}` : ""}
            </h2>
            {!activeSolution ? (
              <p className="text-sm text-muted-foreground">
                Bật Backend API để chọn ngành cần chỉnh sửa (<code>GET /content/solutions</code> →{" "}
                <code>POST /api/v1/admin/content/solution/&#123;segment&#125;/revisions</code>).
              </p>
            ) : (
              <>
                <label className="block text-sm font-medium">
                  Tên mô hình hiển thị
                  <input
                    type="text"
                    value={solutionDrafts[activeSolution.segment]?.name ?? activeSolution.name}
                    onChange={(e) =>
                      setSolutionDrafts((prev) => ({
                        ...prev,
                        [activeSolution.segment]: {
                          name: e.target.value,
                          tagline:
                            prev[activeSolution.segment]?.tagline ?? activeSolution.tagline ?? "",
                          seoTitle:
                            prev[activeSolution.segment]?.seoTitle ??
                            activeSolution.seo?.seo_title ??
                            "",
                          metaDescription:
                            prev[activeSolution.segment]?.metaDescription ??
                            activeSolution.seo?.meta_description ??
                            "",
                        },
                      }))
                    }
                    className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-sm font-medium">
                  Tagline mở đầu (GEO Direct Answer)
                  <textarea
                    rows={2}
                    value={
                      solutionDrafts[activeSolution.segment]?.tagline ??
                      activeSolution.tagline ??
                      ""
                    }
                    onChange={(e) =>
                      setSolutionDrafts((prev) => ({
                        ...prev,
                        [activeSolution.segment]: {
                          name: prev[activeSolution.segment]?.name ?? activeSolution.name,
                          tagline: e.target.value,
                          seoTitle:
                            prev[activeSolution.segment]?.seoTitle ??
                            activeSolution.seo?.seo_title ??
                            "",
                          metaDescription:
                            prev[activeSolution.segment]?.metaDescription ??
                            activeSolution.seo?.meta_description ??
                            "",
                        },
                      }))
                    }
                    className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-medium">
                    SEO Title
                    <input
                      type="text"
                      value={
                        solutionDrafts[activeSolution.segment]?.seoTitle ??
                        activeSolution.seo?.seo_title ??
                        ""
                      }
                      onChange={(e) =>
                        setSolutionDrafts((prev) => ({
                          ...prev,
                          [activeSolution.segment]: {
                            name: prev[activeSolution.segment]?.name ?? activeSolution.name,
                            tagline:
                              prev[activeSolution.segment]?.tagline ?? activeSolution.tagline ?? "",
                            seoTitle: e.target.value,
                            metaDescription:
                              prev[activeSolution.segment]?.metaDescription ??
                              activeSolution.seo?.meta_description ??
                              "",
                          },
                        }))
                      }
                      className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="text-sm font-medium">
                    Meta Description (≤ 160 ký tự)
                    <input
                      type="text"
                      value={
                        solutionDrafts[activeSolution.segment]?.metaDescription ??
                        activeSolution.seo?.meta_description ??
                        ""
                      }
                      onChange={(e) =>
                        setSolutionDrafts((prev) => ({
                          ...prev,
                          [activeSolution.segment]: {
                            name: prev[activeSolution.segment]?.name ?? activeSolution.name,
                            tagline:
                              prev[activeSolution.segment]?.tagline ?? activeSolution.tagline ?? "",
                            seoTitle:
                              prev[activeSolution.segment]?.seoTitle ??
                              activeSolution.seo?.seo_title ??
                              "",
                            metaDescription: e.target.value,
                          },
                        }))
                      }
                      className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                    />
                  </label>
                </div>
                <div>
                  <p className="text-sm font-semibold">
                    Bảng vấn đề &amp; giải pháp hiện có ({activeSolution.challenges.length} mục)
                  </p>
                  <ul className="mt-2 space-y-2 text-xs">
                    {activeSolution.challenges.map((ch) => (
                      <li key={ch.title} className="rounded-lg border bg-[#F8FAFD] p-3">
                        <p className="font-bold text-[#0E1A33]">{ch.title}</p>
                        <p className="mt-0.5 text-muted-foreground">{ch.context}</p>
                        <p className="mt-1">{ch.text}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* TAB 5: CÔNG THỨC (/cong-thuc/[slug]) */}
      {tab === "recipes" && (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <section className="space-y-2 rounded-xl border bg-white p-4">
            <h2 className="font-bold">Trang Công thức ({recipes.length})</h2>
            {recipesQuery.isError && (
              <p className="text-xs text-destructive">
                Chưa tải được danh sách công thức từ Backend (:8000).
              </p>
            )}
            <ul className="max-h-[420px] space-y-1.5 overflow-y-auto">
              {recipes.map((r) => (
                <li key={r.slug}>
                  <button
                    type="button"
                    onClick={() => setSelectedRecipeSlug(r.slug)}
                    className={`w-full cursor-pointer rounded-lg border px-3 py-2 text-left text-sm transition ${
                      selectedRecipeSlug === r.slug
                        ? "border-[#1E3FA8] bg-[#EEF3FF] font-semibold"
                        : "border-[#E3E8F2] hover:bg-[#F8FAFD]"
                    }`}
                  >
                    {r.title}
                    <span className="block text-xs text-muted-foreground">
                      {r.servings} suất · /cong-thuc/{r.slug}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-4 rounded-xl border bg-white p-5">
            <h2 className="text-lg font-bold">Biên tập trang Công thức &amp; SEO Recipe</h2>
            {!selectedRecipeSlug ? (
              <p className="text-sm text-muted-foreground">
                Chọn 1 công thức ở cột trái để chỉnh tiêu đề, khẩu phần, thời gian, nguyên liệu, các
                bước thực hiện và SEO (
                <code>POST /api/v1/admin/content/recipe/&#123;slug&#125;/revisions</code>).
              </p>
            ) : recipeDetailQuery.isPending ? (
              <p className="text-sm text-muted-foreground">Đang tải chi tiết công thức…</p>
            ) : recipeDetailQuery.data ? (
              <div className="space-y-3">
                <label className="block text-sm font-medium">
                  Tiêu đề công thức
                  <input
                    type="text"
                    value={recipeDrafts[selectedRecipeSlug]?.title ?? recipeDetailQuery.data.title}
                    onChange={(e) =>
                      setRecipeDrafts((prev) => ({
                        ...prev,
                        [selectedRecipeSlug]: {
                          title: e.target.value,
                          servings:
                            prev[selectedRecipeSlug]?.servings ?? recipeDetailQuery.data.servings,
                          timeMinutes:
                            prev[selectedRecipeSlug]?.timeMinutes ??
                            recipeDetailQuery.data.time_minutes ??
                            0,
                          seoTitle:
                            prev[selectedRecipeSlug]?.seoTitle ??
                            recipeDetailQuery.data.seo.seo_title ??
                            "",
                          metaDescription:
                            prev[selectedRecipeSlug]?.metaDescription ??
                            recipeDetailQuery.data.seo.meta_description ??
                            "",
                        },
                      }))
                    }
                    className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-medium">
                    Khẩu phần (suất/ly)
                    <input
                      type="number"
                      min={1}
                      value={
                        recipeDrafts[selectedRecipeSlug]?.servings ??
                        recipeDetailQuery.data.servings
                      }
                      onChange={(e) =>
                        setRecipeDrafts((prev) => ({
                          ...prev,
                          [selectedRecipeSlug]: {
                            title: prev[selectedRecipeSlug]?.title ?? recipeDetailQuery.data.title,
                            servings: Math.max(1, Number(e.target.value) || 1),
                            timeMinutes:
                              prev[selectedRecipeSlug]?.timeMinutes ??
                              recipeDetailQuery.data.time_minutes ??
                              0,
                            seoTitle:
                              prev[selectedRecipeSlug]?.seoTitle ??
                              recipeDetailQuery.data.seo.seo_title ??
                              "",
                            metaDescription:
                              prev[selectedRecipeSlug]?.metaDescription ??
                              recipeDetailQuery.data.seo.meta_description ??
                              "",
                          },
                        }))
                      }
                      className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="text-sm font-medium">
                    Thời gian chế biến (phút)
                    <input
                      type="number"
                      min={0}
                      value={
                        recipeDrafts[selectedRecipeSlug]?.timeMinutes ??
                        recipeDetailQuery.data.time_minutes ??
                        0
                      }
                      onChange={(e) =>
                        setRecipeDrafts((prev) => ({
                          ...prev,
                          [selectedRecipeSlug]: {
                            title: prev[selectedRecipeSlug]?.title ?? recipeDetailQuery.data.title,
                            servings:
                              prev[selectedRecipeSlug]?.servings ?? recipeDetailQuery.data.servings,
                            timeMinutes: Math.max(0, Number(e.target.value) || 0),
                            seoTitle:
                              prev[selectedRecipeSlug]?.seoTitle ??
                              recipeDetailQuery.data.seo.seo_title ??
                              "",
                            metaDescription:
                              prev[selectedRecipeSlug]?.metaDescription ??
                              recipeDetailQuery.data.seo.meta_description ??
                              "",
                          },
                        }))
                      }
                      className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                    />
                  </label>
                </div>
                <p className="text-xs text-muted-foreground">
                  Đang có {recipeDetailQuery.data.ingredients.length} nguyên liệu và{" "}
                  {recipeDetailQuery.data.steps.length} bước chế biến.
                </p>
              </div>
            ) : (
              <p className="text-sm text-destructive">Không tải được chi tiết công thức.</p>
            )}
          </section>
        </div>
      )}

      {/* TAB 6: CÀI ĐẶT CHUNG — 1 SỐ LIÊN HỆ DUY NHẤT & WIDGET AI */}
      {tab === "settings" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="space-y-4 rounded-xl border bg-white p-5">
            <h2 className="text-lg font-bold">Widget Liên hệ nổi (1 số duy nhất)</h2>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={contactEnabled}
                onChange={(e) => setContactEnabled(e.target.checked)}
              />
              Hiển thị Widget Liên hệ góc dưới phải
            </label>
            <label className="block text-sm font-medium">
              Tiêu đề hộp liên hệ
              <input
                type="text"
                value={contactLabel}
                onChange={(e) => setContactLabel(e.target.value)}
                className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-sm font-medium">
              Số điện thoại / Zalo duy nhất (thay số thật tại đây)
              <input
                type="text"
                value={hotlineNumber}
                onChange={(e) => setHotlineNumber(e.target.value)}
                placeholder="VD: 0900 000 000"
                className="mt-1 w-full rounded-md border px-3 py-2 text-sm font-mono"
              />
            </label>
            <p className="text-xs text-muted-foreground">
              Hệ thống tự tạo 2 nút gọn: <code>tel:{hotlineNumber.replace(/[^\d]/g, "")}</code> và{" "}
              <code>https://zalo.me/{hotlineNumber.replace(/[^\d]/g, "")}</code>.
            </p>
          </section>

          <section className="space-y-4 rounded-xl border bg-white p-5">
            <h2 className="text-lg font-bold">Widget Trợ lý AI nổi (BIZZI AI)</h2>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={aiWidgetEnabled}
                onChange={(e) => setAiWidgetEnabled(e.target.checked)}
              />
              Hiển thị Widget AI nổi phía trên nút Liên hệ
            </label>
            <label className="block text-sm font-medium">
              Tên trợ lý hiển thị
              <input
                type="text"
                value={aiWidgetName}
                onChange={(e) => setAiWidgetName(e.target.value)}
                className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-sm font-medium">
              Mô tả ngắn trong hộp chat
              <input
                type="text"
                value={aiWidgetTagline}
                onChange={(e) => setAiWidgetTagline(e.target.value)}
                className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
              />
            </label>
          </section>
        </div>
      )}
    </div>
  );
}
