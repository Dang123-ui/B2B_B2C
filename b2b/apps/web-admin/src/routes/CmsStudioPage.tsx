import {
  getArticles,
  getBrands,
  getCategories,
  getCompanies,
  getEcatalogues,
  getMe,
  getRecipe,
  getRecipes,
  getSolutions,
  searchProducts,
  type Solution,
} from "@fudii/api-client";
import { Button } from "@fudii/ui/components/button";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { MediaLibraryModal, MediaLibraryPanel } from "../components/MediaLibraryModal";
import {
  createAdminPartnerLogo,
  deleteAdminPartnerLogo,
  deleteContentEntity,
  describeCmsError,
  getAdminPageDraft,
  getAdminPageRevisions,
  getAdminSiteSettings,
  getContentRevisions,
  isConflictError,
  listAdminPartnerLogos,
  publishAdminPage,
  publishContentEntity,
  reorderAdminPartnerLogos,
  rollbackAdminPage,
  rollbackContentEntity,
  saveAdminPageDraft,
  saveAdminSiteSettings,
  saveContentDraft,
  unpublishAdminPage,
  unpublishContentEntity,
  updateAdminPartnerLogo,
  type CmsEntityType,
  type CmsRevisionMeta,
  type PartnerLogoRecord,
} from "../lib/cms-api";

const B2B_URL = (import.meta.env.VITE_B2B_URL ?? "http://localhost:8080").replace(/\/$/, "");

type CmsTab =
  | "landing"
  | "settings"
  | "logos"
  | "articles"
  | "solutions"
  | "recipes"
  | "ecatalogues"
  | "taxonomy"
  | "media";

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

interface ArticleEditorState {
  slug: string;
  kind: "market_news" | "culinary";
  slot: "lead" | "side" | "more" | "";
  hubSlug: string;
  title: string;
  summary: string;
  imageUrl: string;
  readMinutes: number;
  sourceName: string;
  sourceUrl: string;
  keyPointsText: string;
  takeaway: string;
  bodyText: string;
  seoTitle: string;
  metaDescription: string;
  noindex: boolean;
}

interface SolutionSectionBlock {
  id: string;
  type: "hero" | "challenges" | "editorial" | "products" | "video" | "cta" | "related";
  label: string;
  enabled: boolean;
  heading: string;
  description: string;
  richText: string;
  imageUrl: string;
  videoUrl: string;
  ctaLabel: string;
  ctaHref: string;
  productSlugsText: string;
  relatedSegmentsText: string;
}

interface EcatalogueDraft {
  slug: string;
  name: string;
  segmentLabel: string;
  tagline: string;
  thumbnailUrl: string;
  pdfUrl: string;
  pageImagesText: string;
  audienceText: string;
  benefitsText: string;
  relatedProductSlugsText: string;
  seoTitle: string;
  metaDescription: string;
}

const INITIAL_SECTIONS: SectionDraft[] = [
  { id: "sec-h25", type: "h25", label: "1. Hero 3D đầu trang & số liệu động", enabled: true },
  { id: "sec-pp27s", type: "pp27s", label: "2. Chọn mô hình kinh doanh (3D Coverflow)", enabled: true },
  { id: "sec-dl27", type: "dl27", label: "3. Nổi bật tuần này (Liquid Glass Product Card)", enabled: true },
  { id: "sec-br20", type: "br20", label: "4. Triển lãm 3D Thương hiệu uy tín", enabled: true },
  { id: "sec-cl37", type: "cl37", label: "5. Logo khách hàng & chuỗi bán lẻ", enabled: true },
  { id: "sec-k19s", type: "k19s", label: "6. Vertical Gallery Ngành hàng động", enabled: true },
  { id: "sec-e19", type: "e19", label: "7. eCatalogue Flipbook theo mô hình", enabled: true },
  { id: "sec-s21", type: "s21", label: "8. Hỏi BIZZI · Gặp chuyên viên · Tài khoản", enabled: true },
  { id: "sec-pa26", type: "pa26", label: "9. Cùng phát triển thị trường", enabled: true },
  { id: "sec-g21", type: "g21", label: "10. Mở gian hàng cho Nhà cung cấp", enabled: true },
  { id: "sec-n32", type: "n32", label: "11. Bản tin thị trường", enabled: true },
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

const DEFAULT_SOLUTION_BLOCKS = (sol?: Solution | null): SolutionSectionBlock[] => [
  {
    id: "sol-hero",
    type: "hero",
    label: "Hero đầu trang giải pháp",
    enabled: true,
    heading: sol?.name ?? "",
    description: sol?.tagline ?? "",
    richText: "",
    imageUrl: sol?.image_url ?? "",
    videoUrl: "",
    ctaLabel: "Nhận tư vấn & báo giá",
    ctaHref: "/bao-gia",
    productSlugsText: "",
    relatedSegmentsText: "",
  },
  {
    id: "sol-challenges",
    type: "challenges",
    label: "Bài toán thực tế & giải pháp FOOD2BIZ",
    enabled: true,
    heading: "Bài toán vận hành theo mô hình",
    description: "",
    richText: (sol?.challenges ?? [])
      .map((c) => `${c.title} | ${c.context} | ${c.text}`)
      .join("\n"),
    imageUrl: "",
    videoUrl: "",
    ctaLabel: "",
    ctaHref: "",
    productSlugsText: "",
    relatedSegmentsText: "",
  },
  {
    id: "sol-editorial",
    type: "editorial",
    label: "Nội dung chi tiết & hướng dẫn triển khai",
    enabled: true,
    heading: "Hướng dẫn xếp kệ & chọn danh mục",
    description: "",
    richText: "",
    imageUrl: "",
    videoUrl: "",
    ctaLabel: "",
    ctaHref: "",
    productSlugsText: "",
    relatedSegmentsText: "",
  },
  {
    id: "sol-products",
    type: "products",
    label: "Sản phẩm khuyến nghị cho mô hình",
    enabled: true,
    heading: "Mã hàng bán chạy phù hợp",
    description: "",
    richText: "",
    imageUrl: "",
    videoUrl: "",
    ctaLabel: "Xem toàn bộ danh mục",
    ctaHref: "/san-pham",
    productSlugsText: "",
    relatedSegmentsText: "",
  },
  {
    id: "sol-related",
    type: "related",
    label: "Giải pháp liên quan",
    enabled: true,
    heading: "Mô hình kinh doanh liên quan",
    description: "",
    richText: "",
    imageUrl: "",
    videoUrl: "",
    ctaLabel: "",
    ctaHref: "",
    productSlugsText: "",
    relatedSegmentsText: "tap-hoa, sieu-thi-mini, nhap-khau",
  },
];

const TAB_LIST: { id: CmsTab; label: string }[] = [
  { id: "landing", label: "Landing & Số liệu" },
  { id: "settings", label: "Header · Footer · Settings" },
  { id: "logos", label: "Logo đối tác" },
  { id: "articles", label: "Tin thị trường & Góc Ẩm Thực" },
  { id: "solutions", label: "10 Giải pháp theo ngành" },
  { id: "recipes", label: "Công thức" },
  { id: "ecatalogues", label: "eCatalogue & Flipbook" },
  { id: "taxonomy", label: "Danh mục · Thương hiệu · NCC" },
  { id: "media", label: "Thư viện Media (MinIO)" },
];

type NoticeState = {
  kind: "ok" | "err" | "conflict";
  text: string;
} | null;

export function CmsStudioPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<CmsTab>("landing");
  const [notice, setNotice] = useState<NoticeState>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [revisions, setRevisions] = useState<CmsRevisionMeta[]>([]);
  const [revisionsTarget, setRevisionsTarget] = useState<{
    kind: "page" | CmsEntityType;
    slug: string;
  } | null>(null);
  const [mediaPickerTarget, setMediaPickerTarget] = useState<{
    label: string;
    folder: string;
    accept?: string;
    apply: (url: string) => void;
  } | null>(null);

  // Quyền tài khoản
  const meQuery = useQuery({ queryKey: ["admin-me"], queryFn: getMe, retry: false });
  const canEdit =
    !meQuery.data ||
    meQuery.data.role === "admin" ||
    meQuery.data.permissions.includes("content.edit");
  const canPublish =
    !meQuery.data ||
    meQuery.data.role === "admin" ||
    meQuery.data.permissions.includes("content.publish");

  // Dữ liệu thật từ Backend API
  const categoriesQuery = useQuery({ queryKey: ["cms-categories"], queryFn: () => getCategories() });
  const productsQuery = useQuery({
    queryKey: ["cms-products-total"],
    queryFn: () => searchProducts({ limit: 1, offset: 0 }),
  });
  const brandsQuery = useQuery({ queryKey: ["cms-brands"], queryFn: () => getBrands() });
  const companiesQuery = useQuery({ queryKey: ["cms-companies"], queryFn: () => getCompanies() });
  const solutionsQuery = useQuery({
    queryKey: ["cms-solutions"],
    queryFn: async () => {
      const list = await getSolutions();
      const first = list.find((s) => s.segment === selectedSegment) ?? list[0];
      if (first) applySolutionToForm(first);
      return list;
    },
  });
  const recipesQuery = useQuery({ queryKey: ["cms-recipes"], queryFn: () => getRecipes() });
  const articlesQuery = useQuery({ queryKey: ["cms-articles"], queryFn: () => getArticles() });
  const ecataloguesQuery = useQuery({
    queryKey: ["cms-ecatalogues"],
    queryFn: () => getEcatalogues(),
  });
  const homeDraftQuery = useQuery({
    queryKey: ["cms-home-draft"],
    queryFn: async () => {
      const draft = await getAdminPageDraft<Record<string, unknown>>("home");
      setHomeVersion(draft.version);
      const c = draft.content;
      if (typeof c.heroTitle1 === "string") setHeroTitle1(c.heroTitle1);
      if (typeof c.heroAccent === "string") setHeroAccent(c.heroAccent);
      if (typeof c.heroDesc === "string") setHeroDesc(c.heroDesc);
      if (typeof c.heroPrimaryCta === "string") setHeroPrimaryCta(c.heroPrimaryCta);
      if (typeof c.heroSecondaryCta === "string") setHeroSecondaryCta(c.heroSecondaryCta);
      if (typeof c.heroMediaUrl === "string") setHeroMediaUrl(c.heroMediaUrl);
      if (typeof c.heroCategorySlug === "string") setHeroCategorySlug(c.heroCategorySlug);
      if (typeof c.showFeaturedHeroCard === "boolean")
        setShowFeaturedHeroCard(c.showFeaturedHeroCard);
      if (Array.isArray(c.sections)) setSections(c.sections as SectionDraft[]);
      if (Array.isArray(c.stats)) setStats(c.stats as StatDraft[]);
      return draft;
    },
    retry: false,
  });
  const siteSettingsQuery = useQuery({
    queryKey: ["cms-site-settings"],
    queryFn: async () => {
      const s = await getAdminSiteSettings<Record<string, unknown>>();
      setSettingsVersion(s.version);
      const cfg = s.settings;
      if (typeof cfg.siteName === "string") setSiteName(cfg.siteName);
      if (typeof cfg.logoUrl === "string") setLogoUrl(cfg.logoUrl);
      if (typeof cfg.contactPhone === "string") setContactPhone(cfg.contactPhone);
      if (typeof cfg.contactZalo === "string") setContactZalo(cfg.contactZalo);
      if (typeof cfg.legalNotice === "string") setLegalNotice(cfg.legalNotice);
      return s;
    },
    retry: false,
  });
  const partnerLogosQuery = useQuery({
    queryKey: ["cms-partner-logos"],
    queryFn: async () => {
      const list = await listAdminPartnerLogos();
      setLogos(list);
      return list;
    },
    retry: false,
  });

  // ---- Tab 1: Landing Page & Số liệu ----
  const [homeVersion, setHomeVersion] = useState<number | undefined>(undefined);
  const [heroTitle1, setHeroTitle1] = useState("Nguồn hàng phù hợp.");
  const [heroAccent, setHeroAccent] = useState("Kinh doanh hiệu quả.");
  const [heroDesc, setHeroDesc] = useState(
    "Thực phẩm từ Phát Kiến Gia, Đồng Thắng và các nhà cung cấp trên FOOD2BIZ — cho tạp hóa, siêu thị mini, quán ăn, nhà hàng, khách sạn và đại lý.",
  );
  const [heroPrimaryCta, setHeroPrimaryCta] = useState("Chọn mô hình của anh/chị");
  const [heroSecondaryCta, setHeroSecondaryCta] = useState("Xem {count} sản phẩm");
  const [heroMediaUrl, setHeroMediaUrl] = useState("");
  const [heroCategorySlug, setHeroCategorySlug] = useState("thit");
  const [showFeaturedHeroCard, setShowFeaturedHeroCard] = useState(true);
  const [featuredProductSlugs, setFeaturedProductSlugs] = useState("");
  const [sections, setSections] = useState<SectionDraft[]>(INITIAL_SECTIONS);
  const [stats, setStats] = useState<StatDraft[]>(INITIAL_STATS);
  void homeDraftQuery.status;

  // ---- Tab 2: Header, Footer & Site Settings ----
  const [settingsVersion, setSettingsVersion] = useState<number | undefined>(undefined);
  const [siteName, setSiteName] = useState("FOOD2BIZ");
  const [logoUrl, setLogoUrl] = useState("/images/v39/logo-food2biz.png");
  const [defaultSeoTitle, setDefaultSeoTitle] = useState(
    "FOOD2BIZ — Thực phẩm nhập khẩu chính ngạch cho kinh doanh F&B",
  );
  const [defaultSeoDesc, setDefaultSeoDesc] = useState(
    "Thực phẩm nhập khẩu chính ngạch cho siêu thị mini, tạp hóa, nhà hàng, café, khách sạn, bếp ăn và đại lý.",
  );
  const [defaultOgImage, setDefaultOgImage] = useState("/images/og-food2biz.jpg");
  const [contactPhone, setContactPhone] = useState("0353 325 353");
  const [contactZalo, setContactZalo] = useState("https://zalo.me/0353325353");
  const [contactEmail, setContactEmail] = useState("kinhdoanh@food2biz.vn");
  const [socialFacebook, setSocialFacebook] = useState("https://www.facebook.com/dongthangco2006");
  const [socialYoutube, setSocialYoutube] = useState("");
  const [headerNavJson, setHeaderNavJson] = useState(
    "Giải pháp theo ngành|/giai-phap\neCatalogue & Công thức|/ecatalogue\nVề FOOD2BIZ|/#cau-hoi\nSản phẩm|/san-pham",
  );
  const [footerLinksJson, setFooterLinksJson] = useState(
    "Danh mục sản phẩm|/san-pham\n13 Ngành hàng|/danh-muc\neCatalogue theo mô hình|/ecatalogue\nCông thức tham khảo|/cong-thuc\nGóc Ẩm Thực|/goc-am-thuc",
  );
  const [legalNotice, setLegalNotice] = useState(
    "FOOD2BIZ — Nền tảng kết nối nguồn thực phẩm nhập khẩu chính ngạch B2B.",
  );
  const [aiWidgetEnabled, setAiWidgetEnabled] = useState(true);
  const [aiWidgetName, setAiWidgetName] = useState("BIZZI AI");
  const [aiWidgetTagline, setAiWidgetTagline] = useState("Trợ lý tìm nguồn hàng & quy cách B2B");
  void siteSettingsQuery.status;

  // ---- Tab 3: Partner Logos ----
  const [logos, setLogos] = useState<PartnerLogoRecord[]>([]);
  const [newLogoName, setNewLogoName] = useState("");
  const [newLogoGroup, setNewLogoGroup] = useState<"customer" | "retail_chain">("customer");
  const [newLogoUrl, setNewLogoUrl] = useState("");

  // ---- Tab 4: Tin thị trường & Góc Ẩm Thực (Articles CRUD) ----
  const [articleForm, setArticleForm] = useState<ArticleEditorState>({
    slug: "",
    kind: "market_news",
    slot: "lead",
    hubSlug: "bi-quyet-dau-bep",
    title: "",
    summary: "",
    imageUrl: "",
    readMinutes: 5,
    sourceName: "",
    sourceUrl: "",
    keyPointsText: "",
    takeaway: "",
    bodyText: "",
    seoTitle: "",
    metaDescription: "",
    noindex: false,
  });

  // ---- Tab 5: 10 Giải pháp theo ngành (Structured Section CMS) ----
  const [selectedSegment, setSelectedSegment] = useState("tap-hoa");
  const [solName, setSolName] = useState("");
  const [solTagline, setSolTagline] = useState("");
  const [solSeoTitle, setSolSeoTitle] = useState("");
  const [solSeoDesc, setSolSeoDesc] = useState("");
  const [solNoindex, setSolNoindex] = useState(false);
  const [solBlocks, setSolBlocks] = useState<SolutionSectionBlock[]>(() =>
    DEFAULT_SOLUTION_BLOCKS(null),
  );

  function applySolutionToForm(sol: Solution) {
    setSolName(sol.name);
    setSolTagline(sol.tagline ?? "");
    setSolSeoTitle(sol.seo?.seo_title ?? "");
    setSolSeoDesc(sol.seo?.meta_description ?? "");
    setSolNoindex(sol.seo?.noindex ?? false);
    setSolBlocks(DEFAULT_SOLUTION_BLOCKS(sol));
  }

  // ---- Tab 6: Công thức ----
  const [selectedRecipeSlug, setSelectedRecipeSlug] = useState("");
  const activeRecipeSlug = selectedRecipeSlug || recipesQuery.data?.[0]?.slug || "";
  const [recSlug, setRecSlug] = useState("");
  const [recTitle, setRecTitle] = useState("");
  const [recLead, setRecLead] = useState("");
  const [recServings, setRecServings] = useState(10);
  const [recTimeMinutes, setRecTimeMinutes] = useState(30);
  const [recSegments, setRecSegments] = useState("");
  const [recImageUrl, setRecImageUrl] = useState("");
  const [recIngredientsText, setRecIngredientsText] = useState("");
  const [recStepsText, setRecStepsText] = useState("");
  const [recTipsText, setRecTipsText] = useState("");
  const [recSeoTitle, setRecSeoTitle] = useState("");
  const [recSeoDesc, setRecSeoDesc] = useState("");

  const recipeDetailQuery = useQuery({
    queryKey: ["cms-recipe-detail", activeRecipeSlug],
    queryFn: async () => {
      const r = await getRecipe(activeRecipeSlug);
      setRecSlug(r.slug);
      setRecTitle(r.title);
      setRecLead(r.lead ?? "");
      setRecServings(r.servings);
      setRecTimeMinutes(r.time_minutes ?? 30);
      setRecSegments(r.segments.join(", "));
      setRecImageUrl(r.image_url ?? "");
      setRecIngredientsText(
        r.ingredients
          .map((i) => `${i.name} | ${i.quantity} | ${i.unit} | ${i.product_code ?? ""}`)
          .join("\n"),
      );
      setRecStepsText(r.steps.join("\n"));
      setRecTipsText(r.tips.join("\n"));
      setRecSeoTitle(r.seo?.seo_title ?? "");
      setRecSeoDesc(r.seo?.meta_description ?? "");
      return r;
    },
    enabled: Boolean(activeRecipeSlug),
    retry: false,
  });
  void recipeDetailQuery.status;

  // ---- Tab 7: eCatalogue & Flipbook ----
  const [ecatForm, setEcatForm] = useState<EcatalogueDraft>({
    slug: "",
    name: "",
    segmentLabel: "",
    tagline: "",
    thumbnailUrl: "",
    pdfUrl: "",
    pageImagesText: "",
    audienceText: "",
    benefitsText: "",
    relatedProductSlugsText: "",
    seoTitle: "",
    metaDescription: "",
  });

  // ---- Tab 8: Taxonomy (Danh mục & Nhà cung cấp) ----
  const [catSlug, setCatSlug] = useState("");
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catGroup, setCatGroup] = useState("");
  const [compCode, setCompCode] = useState("");
  const [compName, setCompName] = useState("");
  const [compHotline, setCompHotline] = useState("");
  const [compWebsite, setCompWebsite] = useState("");

  // Unsaved Changes Protection
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const switchTab = (next: CmsTab) => {
    if (dirty && !window.confirm("Bạn đang có thay đổi chưa lưu vào Backend. Chuyển tab khác?")) {
      return;
    }
    setDirty(false);
    setNotice(null);
    setTab(next);
  };

  // ---- Common API Action Runner (NEVER fakes success!) ----
  const runApiAction = async <T,>(
    label: string,
    fn: () => Promise<T>,
    onSuccess?: (result: T) => void | Promise<void>,
  ) => {
    setSaving(true);
    setNotice(null);
    try {
      const result = await fn();
      await onSuccess?.(result);
      setDirty(false);
    } catch (err) {
      setNotice({
        kind: isConflictError(err) ? "conflict" : "err",
        text: describeCmsError(err, label),
      });
    } finally {
      setSaving(false);
    }
  };

  const loadRevisions = async (kind: "page" | CmsEntityType, slug: string) => {
    setRevisionsTarget({ kind, slug });
    await runApiAction("tải lịch sử phiên bản", async () => {
      const list =
        kind === "page" ? await getAdminPageRevisions(slug) : await getContentRevisions(kind, slug);
      setRevisions(list);
      setNotice({ kind: "ok", text: `Đã tải ${list.length} phiên bản lịch sử của "${slug}".` });
    });
  };

  const handleRollback = async (revisionId: string) => {
    if (!revisionsTarget) return;
    const { kind, slug } = revisionsTarget;
    await runApiAction("khôi phục phiên bản (Rollback)", async () => {
      const res =
        kind === "page"
          ? await rollbackAdminPage(slug, { revision_id: revisionId, expected_version: homeVersion })
          : await rollbackContentEntity(kind, slug, { revision_id: revisionId });
      setNotice({
        kind: "ok",
        text: `Đã rollback "${slug}" về revision ${res.published_revision_id} (v${res.version}).`,
      });
      await queryClient.invalidateQueries();
    });
  };

  // ---- Landing Page Actions ----
  const buildLandingPayload = () => ({
    heroTitle1: heroTitle1.trim(),
    heroAccent: heroAccent.trim(),
    heroDesc: heroDesc.trim(),
    heroPrimaryCta: heroPrimaryCta.trim(),
    heroSecondaryCta: heroSecondaryCta.trim(),
    heroMediaUrl: heroMediaUrl.trim() || null,
    heroCategorySlug,
    showFeaturedHeroCard,
    featuredProductSlugs: featuredProductSlugs
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    sections: sections.map((s, order) => ({ ...s, order })),
    stats,
  });

  const handleSaveLandingDraft = () => {
    if (!heroTitle1.trim() || !heroDesc.trim()) {
      setNotice({ kind: "err", text: "Vui lòng nhập đầy đủ Tiêu đề Hero và Mô tả trước khi lưu." });
      return;
    }
    void runApiAction(
      "lưu nháp Landing Page",
      () =>
        saveAdminPageDraft("home", {
          content: buildLandingPayload(),
          expected_version: homeVersion,
        }),
      async (res) => {
        setHomeVersion(res.version);
        await queryClient.invalidateQueries({ queryKey: ["cms-home-draft"] });
        setNotice({
          kind: "ok",
          text: `Đã lưu bản nháp Landing Page lên PostgreSQL (v${res.version}). Website công khai chưa thay đổi cho tới khi bạn bấm Xuất bản (Publish).`,
        });
      },
    );
  };

  const handlePublishLanding = () =>
    void runApiAction(
      "xuất bản Landing Page",
      () => publishAdminPage("home", { expected_version: homeVersion }),
      async (res) => {
        setHomeVersion(res.version);
        await queryClient.invalidateQueries({ queryKey: ["cms-home-draft"] });
        setNotice({
          kind: "ok",
          text: `Đã xuất bản Landing Page (v${res.version}) · Trạng thái đồng bộ cache: ${res.propagation_status}.`,
        });
      },
    );

  const handleUnpublishLanding = () =>
    void runApiAction(
      "gỡ xuất bản Landing Page",
      () => unpublishAdminPage("home", { expected_version: homeVersion }),
      (res) => {
        setHomeVersion(res.version);
        setNotice({ kind: "ok", text: `Đã gỡ xuất bản bản Landing (v${res.version}).` });
      },
    );

  // ---- Site Settings Save ----
  const handleSaveSettings = () => {
    if (!siteName.trim() || !contactPhone.trim()) {
      setNotice({ kind: "err", text: "Tên website và Số Hotline không được để trống." });
      return;
    }
    const navItems = headerNavJson
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line, order) => {
        const [label, href] = line.split("|").map((p) => p.trim());
        return { id: `nav-${order}`, label: label ?? "", href: href ?? "/", order, enabled: true };
      });
    const footerItems = footerLinksJson
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line, order) => {
        const [label, href] = line.split("|").map((p) => p.trim());
        return { id: `ft-${order}`, label: label ?? "", href: href ?? "/", order, enabled: true };
      });

    void runApiAction(
      "lưu Header, Footer & Site Settings",
      () =>
        saveAdminSiteSettings({
          expected_version: settingsVersion,
          settings: {
            siteName: siteName.trim(),
            logoUrl: logoUrl.trim(),
            defaultSeoTitle: defaultSeoTitle.trim(),
            defaultSeoDesc: defaultSeoDesc.trim(),
            defaultOgImage: defaultOgImage.trim(),
            contactPhone: contactPhone.trim(),
            contactZalo: contactZalo.trim(),
            contactEmail: contactEmail.trim(),
            socialLinks: { facebook: socialFacebook.trim(), youtube: socialYoutube.trim() },
            headerNav: navItems,
            footerLinks: footerItems,
            legalNotice: legalNotice.trim(),
            aiWidget: {
              enabled: aiWidgetEnabled,
              name: aiWidgetName.trim(),
              tagline: aiWidgetTagline.trim(),
            },
          },
        }),
      async (res) => {
        setSettingsVersion(res.version);
        await queryClient.invalidateQueries({ queryKey: ["cms-site-settings"] });
        setNotice({
          kind: "ok",
          text: `Đã lưu Website Settings lên Backend (v${res.version}).`,
        });
      },
    );
  };

  // ---- Partner Logos Actions ----
  const handleCreateLogo = () => {
    if (!newLogoName.trim() || !newLogoUrl.trim()) {
      setNotice({ kind: "err", text: "Vui lòng nhập Tên đối tác và chọn Ảnh logo từ MinIO." });
      return;
    }
    void runApiAction(
      "thêm logo đối tác",
      () =>
        createAdminPartnerLogo({
          name: newLogoName.trim(),
          group: newLogoGroup,
          imageUrl: newLogoUrl.trim(),
          darkBg: false,
          rightsApproved: true,
          enabled: true,
        }),
      async (created) => {
        setLogos((prev) => [...prev, created]);
        setNewLogoName("");
        setNewLogoUrl("");
        await queryClient.invalidateQueries({ queryKey: ["cms-partner-logos"] });
        setNotice({ kind: "ok", text: `Đã tạo logo "${created.name}" trên PostgreSQL.` });
      },
    );
  };

  const handleToggleLogo = (logo: PartnerLogoRecord, patch: Partial<PartnerLogoRecord>) =>
    void runApiAction(
      `cập nhật logo "${logo.name}"`,
      () => updateAdminPartnerLogo(logo.id, patch),
      async (updated) => {
        setLogos((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
        await queryClient.invalidateQueries({ queryKey: ["cms-partner-logos"] });
        setNotice({ kind: "ok", text: `Đã cập nhật logo "${updated.name}".` });
      },
    );

  const handleDeleteLogo = (logo: PartnerLogoRecord) =>
    void runApiAction(
      `xóa logo "${logo.name}"`,
      () => deleteAdminPartnerLogo(logo.id),
      async () => {
        setLogos((prev) => prev.filter((x) => x.id !== logo.id));
        await queryClient.invalidateQueries({ queryKey: ["cms-partner-logos"] });
        setNotice({ kind: "ok", text: `Đã xóa logo "${logo.name}".` });
      },
    );

  const handleMoveLogo = (index: number, delta: -1 | 1) => {
    const next = [...logos];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    void runApiAction(
      "đổi thứ tự logo đối tác",
      () => reorderAdminPartnerLogos(next.map((x) => x.id)),
      () => {
        setLogos(next);
        setNotice({ kind: "ok", text: "Đã lưu thứ tự hiển thị logo lên Backend." });
      },
    );
  };

  // ---- Article (Tin thị trường & Góc Ẩm Thực) Actions ----
  const handleSaveArticle = (publishAfter: boolean) => {
    const slug = articleForm.slug.trim();
    if (!slug || !articleForm.title.trim()) {
      setNotice({ kind: "err", text: "Vui lòng nhập Slug và Tiêu đề bài viết." });
      return;
    }
    void runApiAction(
      publishAfter ? "xuất bản bài viết" : "lưu nháp bài viết",
      async () => {
        const draft = await saveContentDraft("article", slug, {
          data: {
            slug,
            kind: articleForm.kind,
            home_slot: articleForm.slot || null,
            hub_slug: articleForm.hubSlug || null,
            title: articleForm.title.trim(),
            summary: articleForm.summary.trim(),
            image_url: articleForm.imageUrl.trim() || null,
            read_minutes: articleForm.readMinutes,
            source_name: articleForm.sourceName.trim() || null,
            source_url: articleForm.sourceUrl.trim() || null,
            key_points: articleForm.keyPointsText
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean),
            takeaway: articleForm.takeaway.trim() || null,
            body: articleForm.bodyText
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean)
              .map((line) => (line.startsWith("## ") ? ["h", line.slice(3)] : ["p", line])),
            seo: {
              seo_title: articleForm.seoTitle.trim() || null,
              meta_description: articleForm.metaDescription.trim() || null,
              noindex: articleForm.noindex,
            },
          },
        });
        if (publishAfter) {
          return publishContentEntity("article", slug, {
            revision_id: draft.revision_id,
            expected_version: draft.version,
          });
        }
        return draft;
      },
      async () => {
        await queryClient.invalidateQueries({ queryKey: ["cms-articles"] });
        setNotice({
          kind: "ok",
          text: publishAfter
            ? `Đã xuất bản bài viết "/goc-am-thuc/${slug}" lên hệ thống.`
            : `Đã lưu bản nháp bài viết "${slug}" (chưa hiển thị công khai).`,
        });
      },
    );
  };

  // ---- Solution (10 trang Giải pháp) Actions ----
  const handleSaveSolution = (publishAfter: boolean) => {
    if (!selectedSegment || !solName.trim()) {
      setNotice({ kind: "err", text: "Vui lòng nhập Tên giải pháp." });
      return;
    }
    void runApiAction(
      publishAfter ? `xuất bản giải pháp ${selectedSegment}` : `lưu nháp giải pháp ${selectedSegment}`,
      async () => {
        const draft = await saveContentDraft("solution", selectedSegment, {
          data: {
            segment: selectedSegment,
            name: solName.trim(),
            tagline: solTagline.trim(),
            sections: solBlocks.map((b, order) => ({
              id: b.id,
              type: b.type,
              order,
              enabled: b.enabled,
              heading: b.heading.trim(),
              description: b.description.trim(),
              richText: b.richText,
              imageUrl: b.imageUrl.trim() || null,
              videoUrl: b.videoUrl.trim() || null,
              ctaLabel: b.ctaLabel.trim() || null,
              ctaHref: b.ctaHref.trim() || null,
              productSlugs: b.productSlugsText
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
              relatedSegments: b.relatedSegmentsText
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            })),
            seo: {
              seo_title: solSeoTitle.trim() || null,
              meta_description: solSeoDesc.trim() || null,
              noindex: solNoindex,
            },
          },
        });
        if (publishAfter) {
          return publishContentEntity("solution", selectedSegment, {
            revision_id: draft.revision_id,
            expected_version: draft.version,
          });
        }
        return draft;
      },
      async () => {
        await queryClient.invalidateQueries({ queryKey: ["cms-solutions"] });
        setNotice({
          kind: "ok",
          text: publishAfter
            ? `Đã xuất bản trang Giải pháp "/giai-phap/${selectedSegment}".`
            : `Đã lưu bản nháp trang Giải pháp "${selectedSegment}".`,
        });
      },
    );
  };

  // ---- Recipe Actions ----
  const handleSaveRecipe = (publishAfter: boolean) => {
    const slug = recSlug.trim();
    if (!slug || !recTitle.trim()) {
      setNotice({ kind: "err", text: "Vui lòng nhập Slug và Tên công thức." });
      return;
    }
    void runApiAction(
      publishAfter ? "xuất bản công thức" : "lưu nháp công thức",
      async () => {
        const draft = await saveContentDraft("recipe", slug, {
          data: {
            slug,
            title: recTitle.trim(),
            lead: recLead.trim(),
            servings: recServings,
            time_minutes: recTimeMinutes,
            segments: recSegments
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            image_url: recImageUrl.trim() || null,
            ingredients: recIngredientsText
              .split("\n")
              .map((l) => l.trim())
              .filter(Boolean)
              .map((line) => {
                const [name, qty, unit, code] = line.split("|").map((p) => p.trim());
                return {
                  name: name ?? "",
                  quantity: Number(qty) || 0,
                  unit: unit ?? "g",
                  product_code: code || null,
                };
              }),
            steps: recStepsText
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean),
            tips: recTipsText
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean),
            seo: {
              seo_title: recSeoTitle.trim() || null,
              meta_description: recSeoDesc.trim() || null,
            },
          },
        });
        if (publishAfter) {
          return publishContentEntity("recipe", slug, {
            revision_id: draft.revision_id,
            expected_version: draft.version,
          });
        }
        return draft;
      },
      async () => {
        await queryClient.invalidateQueries({ queryKey: ["cms-recipes"] });
        setNotice({
          kind: "ok",
          text: publishAfter
            ? `Đã xuất bản công thức "/cong-thuc/${slug}".`
            : `Đã lưu bản nháp công thức "${slug}".`,
        });
      },
    );
  };

  // ---- eCatalogue Actions ----
  const handleSaveEcatalogue = (publishAfter: boolean) => {
    const slug = ecatForm.slug.trim();
    if (!slug || !ecatForm.name.trim()) {
      setNotice({ kind: "err", text: "Vui lòng nhập Slug và Tên cuốn eCatalogue." });
      return;
    }
    void runApiAction(
      publishAfter ? "xuất bản eCatalogue" : "lưu nháp eCatalogue",
      async () => {
        const draft = await saveContentDraft("ecatalogue", slug, {
          data: {
            slug,
            name: ecatForm.name.trim(),
            segment_label: ecatForm.segmentLabel.trim() || null,
            tagline: ecatForm.tagline.trim() || null,
            thumbnail_url: ecatForm.thumbnailUrl.trim() || null,
            pdf_url: ecatForm.pdfUrl.trim() || null,
            pages: ecatForm.pageImagesText
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean)
              .map((imageUrl, idx) => ({ pageNumber: idx + 1, imageUrl })),
            audience: ecatForm.audienceText
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean),
            benefits: ecatForm.benefitsText
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean),
            related_product_slugs: ecatForm.relatedProductSlugsText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            seo: {
              seo_title: ecatForm.seoTitle.trim() || null,
              meta_description: ecatForm.metaDescription.trim() || null,
            },
          },
        });
        if (publishAfter) {
          return publishContentEntity("ecatalogue", slug, {
            revision_id: draft.revision_id,
            expected_version: draft.version,
          });
        }
        return draft;
      },
      async () => {
        await queryClient.invalidateQueries({ queryKey: ["cms-ecatalogues"] });
        setNotice({
          kind: "ok",
          text: publishAfter
            ? `Đã xuất bản eCatalogue "/ecatalogue/${slug}" với Flipbook Engine động.`
            : `Đã lưu bản nháp eCatalogue "${slug}".`,
        });
      },
    );
  };

  // ---- Optional Backup Export (SECONDARY ONLY — NEVER replaces real API Save!) ----
  const handleBackupExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      note: "Bản sao lưu JSON tùy chọn — không thay thế việc lưu dữ liệu vào PostgreSQL.",
      landing: buildLandingPayload(),
      settings: {
        siteName,
        logoUrl,
        contactPhone,
        contactZalo,
        defaultSeoTitle,
        defaultSeoDesc,
        defaultOgImage,
      },
      partnerLogos: logos,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `food2biz-cms-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    setSections((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setDirty(true);
  };

  const moveSolBlock = (index: number, delta: -1 | 1) => {
    setSolBlocks((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setDirty(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#1E3FA8]">
            Dynamic CMS Studio · PostgreSQL + MinIO + SSE
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#0E1A33] sm:text-3xl">
            Quản trị nội dung toàn hệ thống FOOD2BIZ
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[#55618C]">
            Lưu nháp, Xem trước, Xuất bản (Publish), Gỡ xuất bản (Unpublish), Lịch sử &amp; Rollback
            trực tiếp qua Backend API theo <code>cms-api-contract.md</code>. Quản trị danh sách 130
            sản phẩm tại{" "}
            <Link to="/san-pham" className="font-semibold text-[#1E3FA8] underline">
              Quản lý Sản phẩm
            </Link>{" "}
            và SEO URL tại{" "}
            <Link to="/website-seo" className="font-semibold text-[#1E3FA8] underline">
              Website &amp; SEO
            </Link>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {dirty && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
              Có thay đổi chưa lưu
            </span>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleBackupExportJson}
            title="Chỉ dùng xuất file sao lưu cục bộ, không thay thế nút Lưu vào Backend"
          >
            Sao lưu JSON (tùy chọn)
          </Button>
        </div>
      </div>

      {/* Permissions & Live Feedback Banner */}
      {!canEdit && (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Tài khoản hiện tại chỉ có quyền xem (thiếu quyền <code>content.edit</code>). Các nút lưu và
          xuất bản đã bị vô hiệu hóa.
        </div>
      )}

      {notice && (
        <div
          role={notice.kind === "ok" ? "status" : "alert"}
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            notice.kind === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-950"
              : "border-red-200 bg-red-50 text-red-950"
          }`}
        >
          <span>{notice.text}</span>
          {notice.kind === "conflict" && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void queryClient.invalidateQueries()}
            >
              Tải lại phiên bản mới nhất từ Backend
            </Button>
          )}
        </div>
      )}

      {/* Sub-Tabs Navigation */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E3E7F2] pb-2" role="tablist">
        {TAB_LIST.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => switchTab(item.id)}
              className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? "bg-[#0A35A6] text-white shadow-xs"
                  : "bg-white text-[#0E1A33] hover:bg-[#EAF0FD] hover:text-[#0A35A6]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: LANDING PAGE & SỐ LIỆU */}
      {tab === "landing" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE4F2] bg-white p-4">
            <div className="text-xs text-[#55618C]">
              <strong>Trang chủ (`home`)</strong>{" "}
              {homeVersion !== undefined ? `· Phiên bản hiện tại: v${homeVersion}` : "· Chưa có bản nháp trên Backend"}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={saving}
                onClick={() => void loadRevisions("page", "home")}
              >
                Lịch sử phiên bản
              </Button>
              <a
                href={`${B2B_URL}/?preview=draft`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center rounded-md border border-[#DCE4F2] bg-white px-3 text-xs font-semibold text-[#0E1A33] hover:bg-[#F5F7FB]"
              >
                Xem trước ↗
              </a>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!canEdit || saving}
                onClick={handleSaveLandingDraft}
              >
                {saving ? "Đang lưu…" : "Lưu bản nháp"}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!canPublish || saving}
                onClick={handlePublishLanding}
              >
                Xuất bản (Publish)
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!canPublish || saving}
                onClick={handleUnpublishLanding}
              >
                Gỡ xuất bản
              </Button>
            </div>
          </div>

          <section className="rounded-xl border border-[#E3E7F2] bg-white p-5">
            <h2 className="text-base font-bold text-[#0E1A33]">Hero 3D &amp; CTA chính</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold text-[#55618C]">Tiêu đề dòng 1</span>
                <input
                  value={heroTitle1}
                  onChange={(e) => {
                    setHeroTitle1(e.target.value);
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-[#55618C]">Tiêu đề nhấn vàng</span>
                <input
                  value={heroAccent}
                  onChange={(e) => {
                    setHeroAccent(e.target.value);
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
              </label>
              <label className="block md:col-span-2">
                <span className="text-xs font-semibold text-[#55618C]">Mô tả Hero</span>
                <textarea
                  rows={2}
                  value={heroDesc}
                  onChange={(e) => {
                    setHeroDesc(e.target.value);
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-[#55618C]">Nút CTA chính</span>
                <input
                  value={heroPrimaryCta}
                  onChange={(e) => {
                    setHeroPrimaryCta(e.target.value);
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-[#55618C]">Nút CTA phụ</span>
                <input
                  value={heroSecondaryCta}
                  onChange={(e) => {
                    setHeroSecondaryCta(e.target.value);
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
              </label>
              <div className="md:col-span-2">
                <span className="text-xs font-semibold text-[#55618C]">
                  Ảnh / Video Hero động (MinIO URL — để trống sẽ giữ bộ lớp 3D mặc định)
                </span>
                <div className="mt-1 flex gap-2">
                  <input
                    value={heroMediaUrl}
                    onChange={(e) => {
                      setHeroMediaUrl(e.target.value);
                      setDirty(true);
                    }}
                    placeholder="https://media.../hero.webp"
                    className="flex-1 rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setMediaPickerTarget({
                        label: "Chọn ảnh/video Hero từ MinIO",
                        folder: "hero",
                        apply: (url) => {
                          setHeroMediaUrl(url);
                          setDirty(true);
                        },
                      })
                    }
                  >
                    Chọn từ MinIO
                  </Button>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-[#E3E7F2] bg-white p-5">
            <h2 className="text-base font-bold text-[#0E1A33]">
              Số liệu doanh nghiệp động (Auto từ DB hoặc Override CMS)
            </h2>
            <p className="mt-1 text-xs text-[#55618C]">
              Dữ liệu API hiện tại: {productsQuery.data?.total ?? "—"} sản phẩm ·{" "}
              {categoriesQuery.data?.length ?? "—"} ngành hàng · {brandsQuery.data?.length ?? "—"}{" "}
              thương hiệu · {companiesQuery.data?.length ?? "—"} nhà cung cấp.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {stats.map((st, idx) => (
                <div key={st.key} className="rounded-lg border border-[#E3E7F2] p-3">
                  <input
                    value={st.label}
                    onChange={(e) => {
                      setStats((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)),
                      );
                      setDirty(true);
                    }}
                    className="w-full rounded border border-[#E3E7F2] px-2 py-1 text-xs font-bold"
                  />
                  <div className="mt-2 flex items-center gap-2">
                    <select
                      value={st.mode}
                      onChange={(e) => {
                        setStats((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, mode: e.target.value as "auto" | "override" } : x,
                          ),
                        );
                        setDirty(true);
                      }}
                      className="rounded border border-[#E3E7F2] px-2 py-1 text-xs"
                    >
                      <option value="auto">Tự động từ DB</option>
                      <option value="override">Nhập tay (Override)</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      disabled={st.mode === "auto"}
                      value={st.overrideValue}
                      onChange={(e) => {
                        setStats((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, overrideValue: Number(e.target.value) || 0 } : x,
                          ),
                        );
                        setDirty(true);
                      }}
                      className="w-20 rounded border border-[#E3E7F2] px-2 py-1 text-xs disabled:opacity-40"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#E3E7F2] bg-white p-5">
            <h2 className="text-base font-bold text-[#0E1A33]">
              Ngành hàng chủ lực &amp; Showcase sản phẩm
            </h2>
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold text-[#55618C]">Ngành hàng nổi bật đầu tiên</span>
                <select
                  value={heroCategorySlug}
                  onChange={(e) => {
                    setHeroCategorySlug(e.target.value);
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] bg-white px-3 py-2 text-sm"
                >
                  {(categoriesQuery.data ?? []).map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name} ({c.product_count} mã)
                    </option>
                  ))}
                  {(!categoriesQuery.data || categoriesQuery.data.length === 0) && (
                    <option value="thit">thit (mặc định)</option>
                  )}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-[#55618C]">
                  Slug sản phẩm ghim ở Nổi bật tuần này (phân cách bằng dấu phẩy)
                </span>
                <input
                  value={featuredProductSlugs}
                  onChange={(e) => {
                    setFeaturedProductSlugs(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="thit-heo-hop-classic-spam-198-g, dau-o-liu-monini-extra-virgin-500-ml"
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#0E1A33]">
                <input
                  type="checkbox"
                  checked={showFeaturedHeroCard}
                  onChange={(e) => {
                    setShowFeaturedHeroCard(e.target.checked);
                    setDirty(true);
                  }}
                />
                Hiển thị nổi bật ngành hàng chủ lực
              </label>
            </div>
          </section>

          <section className="rounded-xl border border-[#E3E7F2] bg-white p-5">
            <h2 className="text-base font-bold text-[#0E1A33]">
              Thứ tự &amp; Trạng thái hiển thị 13 section Trang chủ
            </h2>
            <ul className="mt-3 divide-y divide-[#E3E7F2]">
              {sections.map((sec, idx) => (
                <li key={sec.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <label className="flex items-center gap-2.5 text-sm font-medium text-[#0E1A33]">
                    <input
                      type="checkbox"
                      checked={sec.enabled}
                      onChange={(e) => {
                        setSections((prev) =>
                          prev.map((x) => (x.id === sec.id ? { ...x, enabled: e.target.checked } : x)),
                        );
                        setDirty(true);
                      }}
                    />
                    <span>{sec.label}</span>
                    <code className="rounded bg-[#F1F4FA] px-1.5 py-0.5 text-[11px] text-[#55618C]">
                      {sec.type}
                    </code>
                  </label>
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                    >
                      ↑
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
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
        </div>
      )}

      {/* TAB 2: HEADER, FOOTER & SITE SETTINGS */}
      {tab === "settings" && (
        <div className="space-y-5 rounded-xl border border-[#E3E7F2] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#0E1A33]">
              Header · Footer · Liên hệ · SEO mặc định · AI Widget
            </h2>
            <Button type="button" size="sm" disabled={!canEdit || saving} onClick={handleSaveSettings}>
              {saving ? "Đang lưu…" : "Lưu Site Settings"}
            </Button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold text-[#55618C]">Tên thương hiệu</span>
              <input
                value={siteName}
                onChange={(e) => {
                  setSiteName(e.target.value);
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
            </label>
            <div>
              <span className="text-xs font-semibold text-[#55618C]">Logo Header (MinIO / static)</span>
              <div className="mt-1 flex gap-2">
                <input
                  value={logoUrl}
                  onChange={(e) => {
                    setLogoUrl(e.target.value);
                    setDirty(true);
                  }}
                  className="flex-1 rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setMediaPickerTarget({
                      label: "Chọn Logo thương hiệu",
                      folder: "branding",
                      apply: (url) => {
                        setLogoUrl(url);
                        setDirty(true);
                      },
                    })
                  }
                >
                  MinIO
                </Button>
              </div>
            </div>
            <label className="block">
              <span className="text-xs font-semibold text-[#55618C]">Hotline duy nhất</span>
              <input
                value={contactPhone}
                onChange={(e) => {
                  setContactPhone(e.target.value);
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#55618C]">Link Zalo chính thức</span>
              <input
                value={contactZalo}
                onChange={(e) => {
                  setContactZalo(e.target.value);
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#55618C]">Email liên hệ</span>
              <input
                value={contactEmail}
                onChange={(e) => {
                  setContactEmail(e.target.value);
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#55618C]">Facebook / Social URL</span>
              <input
                value={socialFacebook}
                onChange={(e) => {
                  setSocialFacebook(e.target.value);
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#55618C]">YouTube URL</span>
              <input
                value={socialYoutube}
                onChange={(e) => {
                  setSocialYoutube(e.target.value);
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
            </label>
            <div>
              <span className="text-xs font-semibold text-[#55618C]">Default OG Image (1200×630)</span>
              <div className="mt-1 flex gap-2">
                <input
                  value={defaultOgImage}
                  onChange={(e) => {
                    setDefaultOgImage(e.target.value);
                    setDirty(true);
                  }}
                  className="flex-1 rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setMediaPickerTarget({
                      label: "Chọn Default OG Image",
                      folder: "seo",
                      apply: (url) => {
                        setDefaultOgImage(url);
                        setDirty(true);
                      },
                    })
                  }
                >
                  MinIO
                </Button>
              </div>
            </div>
            <label className="block md:col-span-2">
              <span className="text-xs font-semibold text-[#55618C]">Default SEO Title</span>
              <input
                value={defaultSeoTitle}
                onChange={(e) => {
                  setDefaultSeoTitle(e.target.value);
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
            </label>
            <label className="block md:col-span-2">
              <span className="text-xs font-semibold text-[#55618C]">Default Meta Description</span>
              <textarea
                rows={2}
                value={defaultSeoDesc}
                onChange={(e) => {
                  setDefaultSeoDesc(e.target.value);
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#55618C]">
                Menu Header (mỗi dòng: Nhãn | /duong-dan)
              </span>
              <textarea
                rows={4}
                value={headerNavJson}
                onChange={(e) => {
                  setHeaderNavJson(e.target.value);
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 font-mono text-xs"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#55618C]">
                Liên kết Footer (mỗi dòng: Nhãn | /duong-dan)
              </span>
              <textarea
                rows={4}
                value={footerLinksJson}
                onChange={(e) => {
                  setFooterLinksJson(e.target.value);
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 font-mono text-xs"
              />
            </label>
            <label className="block md:col-span-2">
              <span className="text-xs font-semibold text-[#55618C]">Thông tin pháp lý Footer</span>
              <input
                value={legalNotice}
                onChange={(e) => {
                  setLegalNotice(e.target.value);
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
            </label>
            <div className="rounded-lg border border-[#E3E7F2] p-3 md:col-span-2">
              <label className="flex items-center gap-2 text-xs font-bold text-[#0E1A33]">
                <input
                  type="checkbox"
                  checked={aiWidgetEnabled}
                  onChange={(e) => {
                    setAiWidgetEnabled(e.target.checked);
                    setDirty(true);
                  }}
                />
                Hiển thị Public AI Widget ({aiWidgetName})
              </label>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input
                  value={aiWidgetName}
                  onChange={(e) => {
                    setAiWidgetName(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="Tên trợ lý AI"
                  className="rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
                <input
                  value={aiWidgetTagline}
                  onChange={(e) => {
                    setAiWidgetTagline(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="Mô tả ngắn trợ lý AI"
                  className="rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LOGO KHÁCH HÀNG & ĐỐI TÁC */}
      {tab === "logos" && (
        <div className="space-y-4 rounded-xl border border-[#E3E7F2] bg-white p-5">
          <h2 className="text-base font-bold text-[#0E1A33]">
            Quản trị Logo khách hàng &amp; Hệ thống bán lẻ (CRUD thực qua /admin/partner-logos)
          </h2>
          <div className="grid gap-3 md:grid-cols-[1fr_180px_1fr_auto_auto]">
            <input
              value={newLogoName}
              onChange={(e) => setNewLogoName(e.target.value)}
              placeholder="Tên khách hàng / chuỗi…"
              className="rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
            />
            <select
              value={newLogoGroup}
              onChange={(e) => setNewLogoGroup(e.target.value as "customer" | "retail_chain")}
              className="rounded-lg border border-[#E3E7F2] bg-white px-3 py-2 text-sm"
            >
              <option value="customer">Khách hàng tiêu biểu</option>
              <option value="retail_chain">Hệ thống bán lẻ</option>
            </select>
            <input
              value={newLogoUrl}
              onChange={(e) => setNewLogoUrl(e.target.value)}
              placeholder="URL ảnh logo từ MinIO…"
              className="rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setMediaPickerTarget({
                  label: "Chọn ảnh logo từ MinIO",
                  folder: "partner-logos",
                  apply: (url) => setNewLogoUrl(url),
                })
              }
            >
              MinIO
            </Button>
            <Button type="button" size="sm" disabled={!canEdit || saving} onClick={handleCreateLogo}>
              + Thêm mới
            </Button>
          </div>

          {partnerLogosQuery.isError && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              {describeCmsError(partnerLogosQuery.error, "tải danh sách logo đối tác")}
            </p>
          )}

          <ul className="divide-y divide-[#E3E7F2]">
            {logos.map((logo, idx) => (
              <li key={logo.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <div className="flex items-center gap-3">
                  <img
                    src={logo.imageUrl}
                    alt={logo.name}
                    className="h-9 w-20 rounded border border-[#E3E7F2] bg-[#F8FAFE] object-contain p-1"
                  />
                  <div>
                    <p className="text-sm font-bold text-[#0E1A33]">{logo.name}</p>
                    <p className="text-xs text-[#55618C]">
                      {logo.group === "retail_chain" ? "Hệ thống bán lẻ" : "Khách hàng tiêu biểu"}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={logo.rightsApproved}
                      onChange={(e) => handleToggleLogo(logo, { rightsApproved: e.target.checked })}
                    />
                    Đã duyệt bản quyền
                  </label>
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={logo.enabled}
                      onChange={(e) => handleToggleLogo(logo, { enabled: e.target.checked })}
                    />
                    Hiển thị
                  </label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={idx === 0 || saving}
                    onClick={() => handleMoveLogo(idx, -1)}
                  >
                    ↑
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={idx === logos.length - 1 || saving}
                    onClick={() => handleMoveLogo(idx, 1)}
                  >
                    ↓
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!canEdit || saving}
                    onClick={() => handleDeleteLogo(logo)}
                  >
                    Xóa
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* TAB 4: TIN THỊ TRƯỜNG & GÓC ẨM THỰC */}
      {tab === "articles" && (
        <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
          <aside className="rounded-xl border border-[#E3E7F2] bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0E1A33]">
                Bài viết ({articlesQuery.data?.length ?? 0})
              </h2>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setArticleForm({
                    slug: "",
                    kind: "culinary",
                    slot: "",
                    hubSlug: "bi-quyet-dau-bep",
                    title: "",
                    summary: "",
                    imageUrl: "",
                    readMinutes: 5,
                    sourceName: "",
                    sourceUrl: "",
                    keyPointsText: "",
                    takeaway: "",
                    bodyText: "",
                    seoTitle: "",
                    metaDescription: "",
                    noindex: false,
                  })
                }
              >
                + Bài mới
              </Button>
            </div>
            <ul className="mt-3 max-h-[520px] space-y-1.5 overflow-y-auto">
              {(articlesQuery.data ?? []).map((a) => (
                <li key={a.slug}>
                  <button
                    type="button"
                    onClick={() =>
                      setArticleForm((prev) => ({
                        ...prev,
                        slug: a.slug,
                        title: a.title,
                        summary: a.summary ?? "",
                        imageUrl: a.image_url ?? "",
                        readMinutes: a.read_minutes ?? 5,
                        hubSlug: a.hub_slug ?? "bi-quyet-dau-bep",
                      }))
                    }
                    className={`w-full cursor-pointer rounded-lg border px-3 py-2 text-left text-xs transition ${
                      articleForm.slug === a.slug
                        ? "border-[#0A35A6] bg-[#EEF3FF] font-bold text-[#0A35A6]"
                        : "border-[#E3E7F2] hover:bg-[#F8FAFE]"
                    }`}
                  >
                    <span className="block truncate">{a.title}</span>
                    <span className="text-[11px] font-normal text-[#55618C]">{a.slug}</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <section className="space-y-4 rounded-xl border border-[#E3E7F2] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0E1A33]">
                Biên tập Tin thị trường &amp; Góc Ẩm Thực
              </h2>
              <div className="flex flex-wrap gap-2">
                {articleForm.slug && (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void loadRevisions("article", articleForm.slug)}
                    >
                      Lịch sử
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!canPublish || saving}
                      onClick={() =>
                        void runApiAction(
                          "gỡ xuất bản bài viết",
                          () => unpublishContentEntity("article", articleForm.slug, {}),
                          () =>
                            setNotice({
                              kind: "ok",
                              text: `Đã gỡ xuất bản bài viết "${articleForm.slug}".`,
                            }),
                        )
                      }
                    >
                      Gỡ xuất bản
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!canEdit || saving}
                      onClick={() =>
                        void runApiAction(
                          "xóa bài viết",
                          () => deleteContentEntity("article", articleForm.slug),
                          async () => {
                            await queryClient.invalidateQueries({ queryKey: ["cms-articles"] });
                            setNotice({ kind: "ok", text: `Đã xóa bài viết "${articleForm.slug}".` });
                          },
                        )
                      }
                    >
                      Xóa
                    </Button>
                  </>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!canEdit || saving}
                  onClick={() => handleSaveArticle(false)}
                >
                  Lưu nháp
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={!canPublish || saving}
                  onClick={() => handleSaveArticle(true)}
                >
                  Xuất bản
                </Button>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <label className="block">
                <span className="text-xs font-semibold text-[#55618C]">Phân loại</span>
                <select
                  value={articleForm.kind}
                  onChange={(e) => {
                    setArticleForm((p) => ({
                      ...p,
                      kind: e.target.value as "market_news" | "culinary",
                    }));
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] bg-white px-3 py-2 text-sm"
                >
                  <option value="market_news">Tin thị trường (Landing n32)</option>
                  <option value="culinary">Bài viết Góc Ẩm Thực</option>
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-[#55618C]">Slug URL</span>
                <input
                  value={articleForm.slug}
                  onChange={(e) => {
                    setArticleForm((p) => ({ ...p, slug: e.target.value }));
                    setDirty(true);
                  }}
                  placeholder="xu-huong-minimart-2026"
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 font-mono text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-[#55618C]">Vị trí trang chủ / Hub</span>
                <select
                  value={articleForm.kind === "market_news" ? articleForm.slot : articleForm.hubSlug}
                  onChange={(e) => {
                    if (articleForm.kind === "market_news") {
                      setArticleForm((p) => ({
                        ...p,
                        slot: e.target.value as ArticleEditorState["slot"],
                      }));
                    } else {
                      setArticleForm((p) => ({ ...p, hubSlug: e.target.value }));
                    }
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] bg-white px-3 py-2 text-sm"
                >
                  {articleForm.kind === "market_news" ? (
                    <>
                      <option value="lead">Tin chính (Lead)</option>
                      <option value="side">Tin cột phải (Side)</option>
                      <option value="more">Danh sách đọc thêm</option>
                      <option value="">Chỉ đăng ở Góc Ẩm Thực</option>
                    </>
                  ) : (
                    <>
                      <option value="bi-quyet-dau-bep">Bí quyết đầu bếp</option>
                      <option value="van-hanh-quan">Vận hành quán &amp; food cost</option>
                      <option value="xu-huong-thi-truong">Xu hướng thị trường</option>
                    </>
                  )}
                </select>
              </label>
              <label className="block md:col-span-3">
                <span className="text-xs font-semibold text-[#55618C]">Tiêu đề bài viết</span>
                <input
                  value={articleForm.title}
                  onChange={(e) => {
                    setArticleForm((p) => ({ ...p, title: e.target.value }));
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
              </label>
              <label className="block md:col-span-3">
                <span className="text-xs font-semibold text-[#55618C]">Tóm tắt (Summary)</span>
                <textarea
                  rows={2}
                  value={articleForm.summary}
                  onChange={(e) => {
                    setArticleForm((p) => ({ ...p, summary: e.target.value }));
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
              </label>
              <div className="md:col-span-2">
                <span className="text-xs font-semibold text-[#55618C]">Ảnh bìa (MinIO)</span>
                <div className="mt-1 flex gap-2">
                  <input
                    value={articleForm.imageUrl}
                    onChange={(e) => {
                      setArticleForm((p) => ({ ...p, imageUrl: e.target.value }));
                      setDirty(true);
                    }}
                    className="flex-1 rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setMediaPickerTarget({
                        label: "Chọn ảnh bìa bài viết từ MinIO",
                        folder: "articles",
                        apply: (url) => {
                          setArticleForm((p) => ({ ...p, imageUrl: url }));
                          setDirty(true);
                        },
                      })
                    }
                  >
                    MinIO
                  </Button>
                </div>
              </div>
              <label className="block">
                <span className="text-xs font-semibold text-[#55618C]">Nguồn báo (nếu biên tập)</span>
                <input
                  value={articleForm.sourceName}
                  onChange={(e) => {
                    setArticleForm((p) => ({ ...p, sourceName: e.target.value }));
                    setDirty(true);
                  }}
                  placeholder="Vd. VnExpress / Báo Công Thương"
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
              </label>
              <label className="block md:col-span-3">
                <span className="text-xs font-semibold text-[#55618C]">
                  Nội dung bài viết (dùng <code>## Tiêu đề mục</code> cho heading H2)
                </span>
                <textarea
                  rows={6}
                  value={articleForm.bodyText}
                  onChange={(e) => {
                    setArticleForm((p) => ({ ...p, bodyText: e.target.value }));
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
              </label>
              <label className="block md:col-span-2">
                <span className="text-xs font-semibold text-[#55618C]">Góc nhìn rút ra (Takeaway)</span>
                <input
                  value={articleForm.takeaway}
                  onChange={(e) => {
                    setArticleForm((p) => ({ ...p, takeaway: e.target.value }));
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-[#55618C]">SEO Title ghi đè</span>
                <input
                  value={articleForm.seoTitle}
                  onChange={(e) => {
                    setArticleForm((p) => ({ ...p, seoTitle: e.target.value }));
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
              </label>
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: 10 TRANG GIẢI PHÁP THEO NGÀNH (STRUCTURED SECTION CMS) */}
      {tab === "solutions" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3E7F2] bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="cms-sol-select" className="text-xs font-bold text-[#55618C]">
                Trang Giải pháp:
              </label>
              <select
                id="cms-sol-select"
                value={selectedSegment}
                onChange={(e) => {
                  const next = e.target.value;
                  setSelectedSegment(next);
                  const found = (solutionsQuery.data ?? []).find((s) => s.segment === next);
                  if (found) applySolutionToForm(found);
                }}
                className="rounded-lg border border-[#E3E7F2] bg-white px-3 py-1.5 text-sm font-bold"
              >
                {[
                  ["index", "Trang tổng /giai-phap"],
                  ["tap-hoa", "Tạp hóa (/giai-phap/tap-hoa)"],
                  ["sieu-thi-mini", "Siêu thị mini (/giai-phap/sieu-thi-mini)"],
                  ["nhap-khau", "Cửa hàng nhập khẩu (/giai-phap/nhap-khau)"],
                  ["me-be", "Mẹ thông thái (/giai-phap/me-be)"],
                  ["nha-hang", "Nhà hàng · Quán ăn (/giai-phap/nha-hang)"],
                  ["cafe", "Café · Trà (/giai-phap/cafe)"],
                  ["khach-san", "Khách sạn · Resort (/giai-phap/khach-san)"],
                  ["bep-an", "Bếp ăn công nghiệp (/giai-phap/bep-an)"],
                  ["dai-ly", "Đại lý · NPP (/giai-phap/dai-ly)"],
                ].map(([seg, label]) => (
                  <option key={seg} value={seg}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void loadRevisions("solution", selectedSegment)}
              >
                Lịch sử
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!canEdit || saving}
                onClick={() => handleSaveSolution(false)}
              >
                Lưu nháp
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!canPublish || saving}
                onClick={() => handleSaveSolution(true)}
              >
                Xuất bản
              </Button>
            </div>
          </div>

          <div className="grid gap-4 rounded-xl border border-[#E3E7F2] bg-white p-5 md:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold text-[#55618C]">Tên trang Giải pháp</span>
              <input
                value={solName}
                onChange={(e) => {
                  setSolName(e.target.value);
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#55618C]">Tagline</span>
              <input
                value={solTagline}
                onChange={(e) => {
                  setSolTagline(e.target.value);
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#55618C]">SEO Title</span>
              <input
                value={solSeoTitle}
                onChange={(e) => {
                  setSolSeoTitle(e.target.value);
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#55618C]">Meta Description</span>
              <input
                value={solSeoDesc}
                onChange={(e) => {
                  setSolSeoDesc(e.target.value);
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={solNoindex}
                onChange={(e) => {
                  setSolNoindex(e.target.checked);
                  setDirty(true);
                }}
              />
              Đặt noindex cho trang giải pháp này
            </label>
          </div>

          <div className="space-y-3">
            {solBlocks.map((block, idx) => (
              <div key={block.id} className="rounded-xl border border-[#E3E7F2] bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F4FA] pb-2">
                  <label className="flex items-center gap-2 text-sm font-bold text-[#0E1A33]">
                    <input
                      type="checkbox"
                      checked={block.enabled}
                      onChange={(e) => {
                        setSolBlocks((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, enabled: e.target.checked } : x,
                          ),
                        );
                        setDirty(true);
                      }}
                    />
                    {block.label}
                  </label>
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={idx === 0}
                      onClick={() => moveSolBlock(idx, -1)}
                    >
                      ↑
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={idx === solBlocks.length - 1}
                      onClick={() => moveSolBlock(idx, 1)}
                    >
                      ↓
                    </Button>
                  </div>
                </div>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <input
                    value={block.heading}
                    placeholder="Tiêu đề section…"
                    onChange={(e) => {
                      setSolBlocks((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, heading: e.target.value } : x)),
                      );
                      setDirty(true);
                    }}
                    className="rounded-lg border border-[#E3E7F2] px-3 py-1.5 text-sm"
                  />
                  <input
                    value={block.description}
                    placeholder="Mô tả ngắn section…"
                    onChange={(e) => {
                      setSolBlocks((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, description: e.target.value } : x,
                        ),
                      );
                      setDirty(true);
                    }}
                    className="rounded-lg border border-[#E3E7F2] px-3 py-1.5 text-sm"
                  />
                  <textarea
                    rows={2}
                    value={block.richText}
                    placeholder="Nội dung chi tiết / Rich Text…"
                    onChange={(e) => {
                      setSolBlocks((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, richText: e.target.value } : x)),
                      );
                      setDirty(true);
                    }}
                    className="rounded-lg border border-[#E3E7F2] px-3 py-1.5 text-sm md:col-span-2"
                  />
                  <div className="flex gap-2">
                    <input
                      value={block.imageUrl}
                      placeholder="URL ảnh MinIO…"
                      onChange={(e) => {
                        setSolBlocks((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, imageUrl: e.target.value } : x)),
                        );
                        setDirty(true);
                      }}
                      className="flex-1 rounded-lg border border-[#E3E7F2] px-3 py-1.5 text-sm"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setMediaPickerTarget({
                          label: `Chọn ảnh cho "${block.label}"`,
                          folder: `solutions/${selectedSegment}`,
                          apply: (url) => {
                            setSolBlocks((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, imageUrl: url } : x)),
                            );
                            setDirty(true);
                          },
                        })
                      }
                    >
                      MinIO
                    </Button>
                  </div>
                  <input
                    value={block.videoUrl}
                    placeholder="URL video (MinIO MP4 / YouTube)…"
                    onChange={(e) => {
                      setSolBlocks((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, videoUrl: e.target.value } : x)),
                      );
                      setDirty(true);
                    }}
                    className="rounded-lg border border-[#E3E7F2] px-3 py-1.5 text-sm"
                  />
                  <input
                    value={block.ctaLabel}
                    placeholder="Nhãn nút CTA…"
                    onChange={(e) => {
                      setSolBlocks((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, ctaLabel: e.target.value } : x)),
                      );
                      setDirty(true);
                    }}
                    className="rounded-lg border border-[#E3E7F2] px-3 py-1.5 text-sm"
                  />
                  <input
                    value={block.ctaHref}
                    placeholder="Đường dẫn CTA (vd. /bao-gia)…"
                    onChange={(e) => {
                      setSolBlocks((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, ctaHref: e.target.value } : x)),
                      );
                      setDirty(true);
                    }}
                    className="rounded-lg border border-[#E3E7F2] px-3 py-1.5 text-sm"
                  />
                  {block.type === "products" && (
                    <input
                      value={block.productSlugsText}
                      placeholder="Slug sản phẩm tham chiếu (phân cách dấu phẩy)…"
                      onChange={(e) => {
                        setSolBlocks((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, productSlugsText: e.target.value } : x,
                          ),
                        );
                        setDirty(true);
                      }}
                      className="rounded-lg border border-[#E3E7F2] px-3 py-1.5 text-sm md:col-span-2"
                    />
                  )}
                  {block.type === "related" && (
                    <input
                      value={block.relatedSegmentsText}
                      placeholder="Slug giải pháp liên quan (vd. tap-hoa, sieu-thi-mini)…"
                      onChange={(e) => {
                        setSolBlocks((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, relatedSegmentsText: e.target.value } : x,
                          ),
                        );
                        setDirty(true);
                      }}
                      className="rounded-lg border border-[#E3E7F2] px-3 py-1.5 text-sm md:col-span-2"
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: CÔNG THỨC */}
      {tab === "recipes" && (
        <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
          <aside className="rounded-xl border border-[#E3E7F2] bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0E1A33]">
                Công thức ({recipesQuery.data?.length ?? 0})
              </h2>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setSelectedRecipeSlug("");
                  setRecSlug("");
                  setRecTitle("");
                  setRecLead("");
                  setRecIngredientsText("");
                  setRecStepsText("");
                  setRecTipsText("");
                }}
              >
                + Mới
              </Button>
            </div>
            <ul className="mt-3 max-h-[520px] space-y-1.5 overflow-y-auto">
              {(recipesQuery.data ?? []).map((r) => (
                <li key={r.slug}>
                  <button
                    type="button"
                    onClick={() => setSelectedRecipeSlug(r.slug)}
                    className={`w-full cursor-pointer rounded-lg border px-3 py-2 text-left text-xs ${
                      activeRecipeSlug === r.slug
                        ? "border-[#0A35A6] bg-[#EEF3FF] font-bold text-[#0A35A6]"
                        : "border-[#E3E7F2] hover:bg-[#F8FAFE]"
                    }`}
                  >
                    {r.title}
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <section className="space-y-4 rounded-xl border border-[#E3E7F2] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0E1A33]">Biên tập Công thức chuẩn định lượng</h2>
              <div className="flex gap-2">
                {recSlug && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void loadRevisions("recipe", recSlug)}
                  >
                    Lịch sử
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!canEdit || saving}
                  onClick={() => handleSaveRecipe(false)}
                >
                  Lưu nháp
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={!canPublish || saving}
                  onClick={() => handleSaveRecipe(true)}
                >
                  Xuất bản
                </Button>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <input
                value={recSlug}
                onChange={(e) => {
                  setRecSlug(e.target.value);
                  setDirty(true);
                }}
                placeholder="Slug công thức (vd. ca-ri-do-vai)"
                className="rounded-lg border border-[#E3E7F2] px-3 py-2 font-mono text-sm"
              />
              <input
                value={recTitle}
                onChange={(e) => {
                  setRecTitle(e.target.value);
                  setDirty(true);
                }}
                placeholder="Tên món ăn / đồ uống"
                className="rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={recLead}
                onChange={(e) => {
                  setRecLead(e.target.value);
                  setDirty(true);
                }}
                placeholder="Mô tả dẫn nhập…"
                className="rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm md:col-span-2"
              />
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-xs font-semibold text-[#55618C]">Số suất / ly</span>
                  <input
                    type="number"
                    min={1}
                    value={recServings}
                    onChange={(e) => {
                      setRecServings(Number(e.target.value) || 1);
                      setDirty(true);
                    }}
                    className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#55618C]">Thời gian (phút)</span>
                  <input
                    type="number"
                    min={1}
                    value={recTimeMinutes}
                    onChange={(e) => {
                      setRecTimeMinutes(Number(e.target.value) || 1);
                      setDirty(true);
                    }}
                    className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                  />
                </label>
              </div>
              <div className="flex items-end gap-2">
                <label className="flex-1">
                  <span className="text-xs font-semibold text-[#55618C]">Ảnh món ăn (MinIO)</span>
                  <input
                    value={recImageUrl}
                    onChange={(e) => {
                      setRecImageUrl(e.target.value);
                      setDirty(true);
                    }}
                    className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                  />
                </label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setMediaPickerTarget({
                      label: "Chọn ảnh món ăn từ MinIO",
                      folder: "recipes",
                      apply: (url) => {
                        setRecImageUrl(url);
                        setDirty(true);
                      },
                    })
                  }
                >
                  MinIO
                </Button>
              </div>
              <label className="block md:col-span-2">
                <span className="text-xs font-semibold text-[#55618C]">
                  Nguyên liệu (mỗi dòng: Tên | Số lượng | Đơn vị | Mã SKU)
                </span>
                <textarea
                  rows={5}
                  value={recIngredientsText}
                  onChange={(e) => {
                    setRecIngredientsText(e.target.value);
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 font-mono text-xs"
                />
              </label>
              <label className="block md:col-span-2">
                <span className="text-xs font-semibold text-[#55618C]">Các bước chế biến (mỗi bước 1 dòng)</span>
                <textarea
                  rows={5}
                  value={recStepsText}
                  onChange={(e) => {
                    setRecStepsText(e.target.value);
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
              </label>
              <label className="block md:col-span-2">
                <span className="text-xs font-semibold text-[#55618C]">Mẹo bếp (mỗi ý 1 dòng)</span>
                <textarea
                  rows={2}
                  value={recTipsText}
                  onChange={(e) => {
                    setRecTipsText(e.target.value);
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
              </label>
              <input
                value={recSeoTitle}
                onChange={(e) => {
                  setRecSeoTitle(e.target.value);
                  setDirty(true);
                }}
                placeholder="SEO Title công thức"
                className="rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
              <input
                value={recSeoDesc}
                onChange={(e) => {
                  setRecSeoDesc(e.target.value);
                  setDirty(true);
                }}
                placeholder="Meta Description công thức"
                className="rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
            </div>
          </section>
        </div>
      )}

      {/* TAB 7: ECATALOGUE & FLIPBOOK ENGINE */}
      {tab === "ecatalogues" && (
        <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
          <aside className="rounded-xl border border-[#E3E7F2] bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0E1A33]">
                eCatalogue ({ecataloguesQuery.data?.length ?? 0})
              </h2>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setEcatForm({
                    slug: "",
                    name: "",
                    segmentLabel: "",
                    tagline: "",
                    thumbnailUrl: "",
                    pdfUrl: "",
                    pageImagesText: "",
                    audienceText: "",
                    benefitsText: "",
                    relatedProductSlugsText: "",
                    seoTitle: "",
                    metaDescription: "",
                  })
                }
              >
                + Cuốn mới
              </Button>
            </div>
            <ul className="mt-3 space-y-1.5">
              {(ecataloguesQuery.data ?? []).map((e) => (
                <li key={e.slug}>
                  <button
                    type="button"
                    onClick={() =>
                      setEcatForm({
                        slug: e.slug,
                        name: e.name,
                        segmentLabel: e.segment_label ?? "",
                        tagline: e.tagline ?? "",
                        thumbnailUrl: "",
                        pdfUrl: "",
                        pageImagesText: "",
                        audienceText: e.audience.join("\n"),
                        benefitsText: e.benefits.join("\n"),
                        relatedProductSlugsText: "",
                        seoTitle: "",
                        metaDescription: "",
                      })
                    }
                    className={`w-full cursor-pointer rounded-lg border px-3 py-2 text-left text-xs ${
                      ecatForm.slug === e.slug
                        ? "border-[#0A35A6] bg-[#EEF3FF] font-bold text-[#0A35A6]"
                        : "border-[#E3E7F2] hover:bg-[#F8FAFE]"
                    }`}
                  >
                    <span className="block">{e.name}</span>
                    <span className="text-[11px] font-normal text-[#55618C]">{e.slug}</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <section className="space-y-4 rounded-xl border border-[#E3E7F2] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0E1A33]">
                Quản trị eCatalogue &amp; Flipbook (PDF / Trang ảnh MinIO — không cần sửa HTML)
              </h2>
              <div className="flex gap-2">
                {ecatForm.slug && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!canPublish || saving}
                    onClick={() =>
                      void runApiAction(
                        "gỡ xuất bản eCatalogue",
                        () => unpublishContentEntity("ecatalogue", ecatForm.slug, {}),
                        () =>
                          setNotice({
                            kind: "ok",
                            text: `Đã gỡ xuất bản eCatalogue "${ecatForm.slug}".`,
                          }),
                      )
                    }
                  >
                    Gỡ xuất bản
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!canEdit || saving}
                  onClick={() => handleSaveEcatalogue(false)}
                >
                  Lưu nháp
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={!canPublish || saving}
                  onClick={() => handleSaveEcatalogue(true)}
                >
                  Xuất bản
                </Button>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <input
                value={ecatForm.slug}
                onChange={(e) => {
                  setEcatForm((p) => ({ ...p, slug: e.target.value }));
                  setDirty(true);
                }}
                placeholder="Slug (vd. tet-2027-horeca)"
                className="rounded-lg border border-[#E3E7F2] px-3 py-2 font-mono text-sm"
              />
              <input
                value={ecatForm.name}
                onChange={(e) => {
                  setEcatForm((p) => ({ ...p, name: e.target.value }));
                  setDirty(true);
                }}
                placeholder="Tên bộ eCatalogue"
                className="rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
              <input
                value={ecatForm.segmentLabel}
                onChange={(e) => {
                  setEcatForm((p) => ({ ...p, segmentLabel: e.target.value }));
                  setDirty(true);
                }}
                placeholder="Kênh bán (vd. Nhà hàng · Khách sạn)"
                className="rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
              <input
                value={ecatForm.tagline}
                onChange={(e) => {
                  setEcatForm((p) => ({ ...p, tagline: e.target.value }));
                  setDirty(true);
                }}
                placeholder="Mô tả ngắn…"
                className="rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <input
                  value={ecatForm.thumbnailUrl}
                  onChange={(e) => {
                    setEcatForm((p) => ({ ...p, thumbnailUrl: e.target.value }));
                    setDirty(true);
                  }}
                  placeholder="Ảnh bìa Thumbnail (MinIO)"
                  className="flex-1 rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setMediaPickerTarget({
                      label: "Chọn ảnh bìa eCatalogue",
                      folder: "ecatalogue",
                      accept: "image/webp,image/png,image/jpeg,image/avif",
                      apply: (url) => {
                        setEcatForm((p) => ({ ...p, thumbnailUrl: url }));
                        setDirty(true);
                      },
                    })
                  }
                >
                  MinIO
                </Button>
              </div>
              <div className="flex gap-2">
                <input
                  value={ecatForm.pdfUrl}
                  onChange={(e) => {
                    setEcatForm((p) => ({ ...p, pdfUrl: e.target.value }));
                    setDirty(true);
                  }}
                  placeholder="File PDF gốc trên MinIO"
                  className="flex-1 rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setMediaPickerTarget({
                      label: "Tải hoặc chọn PDF eCatalogue (MinIO)",
                      folder: "ecatalogue-pdf",
                      accept: "application/pdf",
                      apply: (url) => {
                        setEcatForm((p) => ({ ...p, pdfUrl: url }));
                        setDirty(true);
                      },
                    })
                  }
                >
                  Upload PDF
                </Button>
              </div>
              <label className="block md:col-span-2">
                <span className="text-xs font-semibold text-[#55618C]">
                  Danh sách URL ảnh từng trang Flipbook trên MinIO (mỗi trang 1 dòng — Web B2B tự
                  lazy-load &amp; prefetch trang kế tiếp)
                </span>
                <textarea
                  rows={4}
                  value={ecatForm.pageImagesText}
                  onChange={(e) => {
                    setEcatForm((p) => ({ ...p, pageImagesText: e.target.value }));
                    setDirty(true);
                  }}
                  placeholder="https://media.../ecat/page-01.webp&#10;https://media.../ecat/page-02.webp"
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 font-mono text-xs"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-[#55618C]">Dành cho (mỗi dòng 1 ý)</span>
                <textarea
                  rows={3}
                  value={ecatForm.audienceText}
                  onChange={(e) => {
                    setEcatForm((p) => ({ ...p, audienceText: e.target.value }));
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-[#55618C]">Lợi ích (mỗi dòng 1 ý)</span>
                <textarea
                  rows={3}
                  value={ecatForm.benefitsText}
                  onChange={(e) => {
                    setEcatForm((p) => ({ ...p, benefitsText: e.target.value }));
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
                />
              </label>
              <input
                value={ecatForm.relatedProductSlugsText}
                onChange={(e) => {
                  setEcatForm((p) => ({ ...p, relatedProductSlugsText: e.target.value }));
                  setDirty(true);
                }}
                placeholder="Slug sản phẩm liên quan (phân cách dấu phẩy)"
                className="rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm md:col-span-2"
              />
            </div>
          </section>
        </div>
      )}

      {/* TAB 8: DANH MỤC · THƯƠNG HIỆU · NHÀ CUNG CẤP (KHÔNG TRÙNG LẶP SẢN PHẨM) */}
      {tab === "taxonomy" && (
        <div className="grid gap-5 md:grid-cols-2">
          <section className="space-y-3 rounded-xl border border-[#E3E7F2] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0E1A33]">
                Ngành hàng / Danh mục ({categoriesQuery.data?.length ?? 0})
              </h2>
              <Button
                type="button"
                size="sm"
                disabled={!canEdit || saving}
                onClick={() => {
                  if (!catSlug.trim() || !catName.trim()) {
                    setNotice({ kind: "err", text: "Nhập Slug và Tên danh mục." });
                    return;
                  }
                  void runApiAction(
                    "lưu danh mục ngành hàng",
                    () =>
                      saveContentDraft("category", catSlug.trim(), {
                        data: {
                          slug: catSlug.trim(),
                          name: catName.trim(),
                          description: catDesc.trim(),
                          group_name: catGroup.trim() || null,
                        },
                      }),
                    async () => {
                      await queryClient.invalidateQueries({ queryKey: ["cms-categories"] });
                      setNotice({ kind: "ok", text: `Đã lưu danh mục "${catName.trim()}".` });
                    },
                  );
                }}
              >
                Lưu danh mục
              </Button>
            </div>
            <div className="grid gap-2">
              <input
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                placeholder="Slug danh mục (vd. thit)"
                className="rounded-lg border border-[#E3E7F2] px-3 py-1.5 font-mono text-sm"
              />
              <input
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Tên ngành hàng"
                className="rounded-lg border border-[#E3E7F2] px-3 py-1.5 text-sm"
              />
              <input
                value={catGroup}
                onChange={(e) => setCatGroup(e.target.value)}
                placeholder="Nhóm ngành hàng"
                className="rounded-lg border border-[#E3E7F2] px-3 py-1.5 text-sm"
              />
              <textarea
                rows={2}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Mô tả danh mục…"
                className="rounded-lg border border-[#E3E7F2] px-3 py-1.5 text-sm"
              />
            </div>
            <ul className="max-h-56 divide-y divide-[#E3E7F2] overflow-y-auto text-xs">
              {(categoriesQuery.data ?? []).map((c) => (
                <li key={c.slug} className="flex items-center justify-between py-2">
                  <span>
                    <strong>{c.name}</strong> ({c.product_count} mã)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCatSlug(c.slug);
                      setCatName(c.name);
                      setCatDesc(c.description ?? "");
                      setCatGroup(c.group_name ?? "");
                    }}
                    className="font-semibold text-[#1E3FA8] hover:underline"
                  >
                    Chọn sửa
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-3 rounded-xl border border-[#E3E7F2] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0E1A33]">
                Nhà cung cấp ({companiesQuery.data?.length ?? 0}) &amp; Thương hiệu (
                {brandsQuery.data?.length ?? 0})
              </h2>
              <Button
                type="button"
                size="sm"
                disabled={!canEdit || saving}
                onClick={() => {
                  if (!compCode.trim() || !compName.trim()) {
                    setNotice({ kind: "err", text: "Nhập Mã và Tên nhà cung cấp." });
                    return;
                  }
                  void runApiAction(
                    "lưu thông tin nhà cung cấp",
                    () =>
                      saveContentDraft("company", compCode.trim(), {
                        data: {
                          code: compCode.trim(),
                          full_name: compName.trim(),
                          hotline: compHotline.trim() || null,
                          website: compWebsite.trim() || null,
                        },
                      }),
                    async () => {
                      await queryClient.invalidateQueries({ queryKey: ["cms-companies"] });
                      setNotice({ kind: "ok", text: `Đã lưu nhà cung cấp "${compName.trim()}".` });
                    },
                  );
                }}
              >
                Lưu NCC
              </Button>
            </div>
            <div className="grid gap-2">
              <input
                value={compCode}
                onChange={(e) => setCompCode(e.target.value)}
                placeholder="Mã nhà cung cấp (vd. PKG, DT)"
                className="rounded-lg border border-[#E3E7F2] px-3 py-1.5 font-mono text-sm"
              />
              <input
                value={compName}
                onChange={(e) => setCompName(e.target.value)}
                placeholder="Tên đầy đủ công ty"
                className="rounded-lg border border-[#E3E7F2] px-3 py-1.5 text-sm"
              />
              <input
                value={compHotline}
                onChange={(e) => setCompHotline(e.target.value)}
                placeholder="Hotline"
                className="rounded-lg border border-[#E3E7F2] px-3 py-1.5 text-sm"
              />
              <input
                value={compWebsite}
                onChange={(e) => setCompWebsite(e.target.value)}
                placeholder="Website chính thức"
                className="rounded-lg border border-[#E3E7F2] px-3 py-1.5 text-sm"
              />
            </div>
            <ul className="divide-y divide-[#E3E7F2] text-xs">
              {(companiesQuery.data ?? []).map((c) => (
                <li key={c.code} className="flex items-center justify-between py-2">
                  <span>
                    <strong>{c.full_name}</strong> ({c.code})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCompCode(c.code);
                      setCompName(c.full_name);
                      setCompHotline(c.hotline ?? "");
                      setCompWebsite(c.website ?? "");
                    }}
                    className="font-semibold text-[#1E3FA8] hover:underline"
                  >
                    Chọn sửa
                  </button>
                </li>
              ))}
            </ul>
            <p className="pt-2 text-xs text-[#55618C]">
              Quản trị danh sách chi tiết từng SKU sản phẩm sử dụng lại màn hình{" "}
              <Link to="/san-pham" className="font-bold text-[#1E3FA8] underline">
                /san-pham
              </Link>{" "}
              hiện có (không tạo editor trùng lặp).
            </p>
          </section>
        </div>
      )}

      {/* TAB 9: THƯ VIỆN MEDIA MINIO */}
      {tab === "media" && (
        <section className="rounded-xl border border-[#E3E7F2] bg-white p-5">
          <MediaLibraryPanel folder="cms" />
        </section>
      )}

      {/* Revision History & Rollback Panel */}
      {revisionsTarget && (
        <section className="rounded-xl border border-[#DCE4F2] bg-[#F8FAFE] p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0E1A33]">
              Lịch sử phiên bản ({revisionsTarget.kind}: {revisionsTarget.slug})
            </h3>
            <button
              type="button"
              onClick={() => {
                setRevisionsTarget(null);
                setRevisions([]);
              }}
              className="text-xs font-bold text-[#55618C] hover:text-[#0E1A33]"
            >
              Đóng ✕
            </button>
          </div>
          {revisions.length === 0 ? (
            <p className="mt-2 text-xs text-[#55618C]">Chưa có lịch sử phiên bản trên Backend.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[#DCE4F2] text-xs">
              {revisions.map((rev) => (
                <li key={rev.revision_id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>
                    <strong>v{rev.version}</strong> · {rev.status} ·{" "}
                    {new Date(rev.updated_at).toLocaleString("vi-VN")}
                    {rev.updated_by ? ` · ${rev.updated_by}` : ""}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!canPublish || saving}
                    onClick={() => void handleRollback(rev.revision_id)}
                  >
                    Rollback về v{rev.version}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Shared MinIO Media Picker Modal */}
      <MediaLibraryModal
        open={Boolean(mediaPickerTarget)}
        title={mediaPickerTarget?.label}
        folder={mediaPickerTarget?.folder}
        accept={mediaPickerTarget?.accept}
        onClose={() => setMediaPickerTarget(null)}
        onSelect={(sel) => {
          mediaPickerTarget?.apply(sel.url);
          setMediaPickerTarget(null);
        }}
      />
    </div>
  );
}
