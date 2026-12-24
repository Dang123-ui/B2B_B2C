import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getPublicCompanies } from "@/lib/data";
import { pageMetadata } from "@/lib/seo/metadata";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Liên hệ tư vấn & đơn vị phân phối",
  description: `Liên hệ các đơn vị phân phối trên ${SITE_NAME}: hotline, email, địa chỉ, website bán hàng chính thức.`,
  path: "/lien-he",
});

export default async function ContactPage() {
  const companies = await getPublicCompanies().catch(() => []);
  return (
    <>
      <Breadcrumbs items={[{ name: "Liên hệ", path: "/lien-he" }]} />
      <h1 className="text-3xl font-bold">Liên hệ tư vấn &amp; đơn vị phân phối</h1>
      <p className="mt-2 max-w-3xl text-muted-foreground">
        Đặt mua trên website bán hàng chính thức của đơn vị phân phối, hoặc liên hệ trực tiếp để
        được tư vấn danh mục và chính sách cung ứng phù hợp mô hình kinh doanh.
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {companies.map((c) => (
          <section key={c.code} className="rounded-lg border bg-card p-4">
            <h2 className="text-lg font-semibold">{c.full_name}</h2>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              {c.hotline && (
                <>
                  <dt className="text-muted-foreground">Hotline</dt>
                  <dd>
                    <a href={`tel:${c.hotline.replace(/\s/g, "")}`}>{c.hotline}</a>
                  </dd>
                </>
              )}
              {c.phone && (
                <>
                  <dt className="text-muted-foreground">Điện thoại</dt>
                  <dd>{c.phone}</dd>
                </>
              )}
              {c.email && (
                <>
                  <dt className="text-muted-foreground">Email</dt>
                  <dd>
                    <a href={`mailto:${c.email}`}>{c.email}</a>
                  </dd>
                </>
              )}
              {c.address && (
                <>
                  <dt className="text-muted-foreground">Địa chỉ</dt>
                  <dd>{c.address}</dd>
                </>
              )}
              {c.website && (
                <>
                  <dt className="text-muted-foreground">Website</dt>
                  <dd>
                    <a
                      href={c.website}
                      rel="noopener noreferrer"
                      className="text-primary underline-offset-2 hover:underline"
                    >
                      {c.website}
                    </a>
                  </dd>
                </>
              )}
              {c.zalo && (
                <>
                  <dt className="text-muted-foreground">Zalo</dt>
                  <dd>
                    <a
                      href={c.zalo}
                      rel="noopener noreferrer"
                      className="text-primary underline-offset-2 hover:underline"
                    >
                      {c.zalo}
                    </a>
                  </dd>
                </>
              )}
            </dl>
          </section>
        ))}
      </div>
    </>
  );
}
