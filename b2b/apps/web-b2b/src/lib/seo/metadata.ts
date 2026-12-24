import type { Metadata } from "next";
import type { Seo } from "@fudii/api-client";
import { DEFAULT_OG_IMAGE, SITE_NAME } from "@/lib/site";

interface PageMeta {
  title: string;
  description: string;
  path: string; // đường dẫn canonical, vd. "/san-pham/abc"
  image?: string | null;
  seo?: Seo; // ghi đè do nhân viên nhập ở Web Admin
  noindex?: boolean;
  type?: "website" | "article";
}

const clip = (text: string, max: number) =>
  text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;

/** Metadata đồng nhất cho mọi trang công khai: title/description duy nhất, canonical, Open Graph, Twitter Card. */
export function pageMetadata({
  title,
  description,
  path,
  image,
  seo,
  noindex,
  type = "website",
}: PageMeta): Metadata {
  const finalTitle = seo?.seo_title || title;
  const finalDescription = clip(seo?.meta_description || description, 160);
  const ogImage = seo?.social_image_url || image || DEFAULT_OG_IMAGE;
  const isDefaultOg = ogImage === DEFAULT_OG_IMAGE;
  return {
    title: finalTitle,
    description: finalDescription,
    alternates: { canonical: path },
    robots: noindex || seo?.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type,
      locale: "vi_VN",
      siteName: SITE_NAME,
      title: finalTitle,
      description: finalDescription,
      url: path,
      images: [
        {
          url: ogImage,
          alt: finalTitle,
          ...(isDefaultOg ? { width: 1200, height: 630, type: "image/jpeg" } : {}),
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: finalTitle,
      description: finalDescription,
      images: [ogImage],
    },
  };
}
