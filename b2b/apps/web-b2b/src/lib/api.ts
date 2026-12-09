import { ApiError } from "@fudii/api-client";
import { notFound } from "next/navigation";

/** Gọi API cho trang công khai: 404 từ backend → trang 404 thật (HTTP status đúng cho crawler). */
export async function orNotFound<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}
