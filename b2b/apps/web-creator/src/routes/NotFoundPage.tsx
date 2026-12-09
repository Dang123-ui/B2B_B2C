import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <section className="rounded-[14px] border border-[#E3E7F2] bg-white p-6">
      <h1 className="text-2xl font-bold">Không tìm thấy trang</h1>
      <p className="mt-2 text-sm text-[#55618C]">Đường dẫn này chưa có trong Cổng CTV.</p>
      <Link
        to="/"
        className="mt-4 inline-block text-sm font-semibold text-[#1E3FA8] hover:underline"
      >
        Về tổng quan →
      </Link>
    </section>
  );
}
