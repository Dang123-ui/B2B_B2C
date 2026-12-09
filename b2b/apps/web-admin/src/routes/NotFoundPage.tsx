import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">Không tìm thấy trang</h1>
      <Link to="/" className="mt-2 inline-block font-semibold text-primary">
        Về Tổng quan
      </Link>
    </>
  );
}
