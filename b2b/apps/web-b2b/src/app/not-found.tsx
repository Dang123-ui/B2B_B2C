import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-3xl font-bold">Không tìm thấy trang</h1>
      <p className="mt-2 text-muted-foreground">Trang có thể đã đổi địa chỉ hoặc không còn.</p>
      <p className="mt-6 flex justify-center gap-4">
        <Link href="/" className="font-semibold text-primary">
          Trang chủ
        </Link>
        <Link href="/san-pham" className="font-semibold text-primary">
          Sản phẩm
        </Link>
      </p>
    </main>
  );
}
