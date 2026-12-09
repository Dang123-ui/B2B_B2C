import { getArticles, getRecipes, searchProducts, type Me } from "@fudii/api-client";
import { useQuery } from "@tanstack/react-query";
import { Link, useOutletContext } from "react-router";

const B2B_URL = import.meta.env.VITE_B2B_URL ?? "http://localhost:8080";
const ROLE: Record<string, string> = { kol: "KOL", koc: "KOC", ctv: "Cộng tác viên" };

export function OverviewPage() {
  const me = useOutletContext<Me>();
  const products = useQuery({
    queryKey: ["creator-product-count"],
    queryFn: () => searchProducts({ limit: 1 }),
  });
  const recipes = useQuery({ queryKey: ["creator-recipes"], queryFn: () => getRecipes() });
  const articles = useQuery({ queryKey: ["creator-articles"], queryFn: () => getArticles() });
  return (
    <>
      <div className="mb-5">
        <p className="text-xs font-bold uppercase tracking-widest text-[#1E3FA8]">FUDII Partner</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
          Xin chào, {me.full_name || me.email}
        </h1>
        <p className="mt-2 text-sm text-[#55618C]">
          {ROLE[me.role] ?? me.role} · Tài khoản đang hoạt động
        </p>
      </div>
      <section className="rounded-[18px] bg-gradient-to-br from-[#13204A] to-[#1E3FA8] p-5 text-white sm:p-7">
        <p className="text-xs font-bold uppercase tracking-widest text-[#FFE7A3]">
          Bắt đầu bán hàng
        </p>
        <h2 className="mt-2 max-w-2xl text-xl font-bold sm:text-2xl">
          Chuẩn bị nội dung từ danh mục sản phẩm thật
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-[#DCE3F7]">
          Tra cứu sản phẩm, công thức và bài viết trước khi chia sẻ với khách hàng. Liên kết giới
          thiệu và hoa hồng chưa được kích hoạt.
        </p>
        <Link
          to="/tai-nguyen"
          className="mt-5 inline-flex min-h-10 items-center rounded-lg bg-[#FFC93C] px-4 text-sm font-bold text-[#13204A]"
        >
          Mở tài nguyên bán hàng →
        </Link>
      </section>
      <section className="mt-5" aria-labelledby="creator-data-title">
        <h2 id="creator-data-title" className="text-lg font-bold">
          Nguồn nội dung đang có
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded-[14px] border border-[#E3E7F2] bg-white p-4">
            <p className="text-sm text-[#55618C]">Sản phẩm</p>
            <strong className="mt-1 block text-2xl">{products.data?.total ?? "—"}</strong>
            <a
              href={`${B2B_URL}/san-pham`}
              className="mt-2 inline-block text-sm font-semibold text-[#1E3FA8] hover:underline"
            >
              Xem danh mục ↗
            </a>
          </div>
          <div className="rounded-[14px] border border-[#E3E7F2] bg-white p-4">
            <p className="text-sm text-[#55618C]">Công thức</p>
            <strong className="mt-1 block text-2xl">{recipes.data?.length ?? "—"}</strong>
            <a
              href={`${B2B_URL}/cong-thuc`}
              className="mt-2 inline-block text-sm font-semibold text-[#1E3FA8] hover:underline"
            >
              Xem công thức ↗
            </a>
          </div>
          <div className="rounded-[14px] border border-[#E3E7F2] bg-white p-4">
            <p className="text-sm text-[#55618C]">Bài viết</p>
            <strong className="mt-1 block text-2xl">{articles.data?.length ?? "—"}</strong>
            <a
              href={`${B2B_URL}/goc-am-thuc`}
              className="mt-2 inline-block text-sm font-semibold text-[#1E3FA8] hover:underline"
            >
              Xem kiến thức ↗
            </a>
          </div>
        </div>
        {[products, recipes, articles].some((item) => item.isError) && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            Một số dữ liệu chưa tải được. Thử lại sau.
          </p>
        )}
      </section>
      <section className="mt-5 rounded-[14px] border border-[#E3E7F2] bg-white p-5">
        <h2 className="text-lg font-bold">Hoạt động CTV</h2>
        <p className="mt-2 text-sm text-[#55618C]">
          Đơn hàng, hoa hồng và thanh toán sẽ hiển thị ở đây khi backend có quy tắc và dữ liệu được
          xác nhận. Hiện FUDII chưa ghi nhận các giao dịch này.
        </p>
      </section>
    </>
  );
}
