export interface ExhibitionBrandItem {
  id: string;
  name: string;
  origin: string;
  count: number;
  poster: string;
  href: string;
}

/**
 * 21 approved framed gallery brand artworks staged in `/food2biz/posters/*.webp`.
 * Preserves exact 1-to-1 correspondence with the approved `thuong-hieu-uy-tin/*_final.png` set.
 */
export const APPROVED_EXHIBITION_BRANDS: readonly ExhibitionBrandItem[] = [
  {
    id: "01_tulip",
    name: "Tulip",
    origin: "Đan Mạch",
    count: 12,
    poster: "/food2biz/posters/01_tulip.webp",
    href: "/san-pham?q=Tulip",
  },
  {
    id: "02_biondi",
    name: "Biondi",
    origin: "Thái Lan",
    count: 5,
    poster: "/food2biz/posters/02_biondi.webp",
    href: "/san-pham?q=Biondi",
  },
  {
    id: "03_pavlides",
    name: "Pavlides",
    origin: "Hy Lạp",
    count: 1,
    poster: "/food2biz/posters/03_pavlides.webp",
    href: "/san-pham?q=Pavlides",
  },
  {
    id: "04_campbell-s",
    name: "Campbell's",
    origin: "Malaysia",
    count: 2,
    poster: "/food2biz/posters/04_campbell-s.webp",
    href: "/san-pham?q=Campbell's",
  },
  {
    id: "05_malee",
    name: "Malee",
    origin: "Thái Lan",
    count: 20,
    poster: "/food2biz/posters/05_malee.webp",
    href: "/san-pham?q=Malee",
  },
  {
    id: "06_dr-oetker",
    name: "Dr. Oetker",
    origin: "Đức",
    count: 8,
    poster: "/food2biz/posters/06_dr-oetker.webp",
    href: "/san-pham?q=Dr.%20Oetker",
  },
  {
    id: "07_nisshin-welna",
    name: "Nisshin Welna",
    origin: "Việt Nam",
    count: 3,
    poster: "/food2biz/posters/07_nisshin-welna.webp",
    href: "/san-pham?q=Nisshin%20Welna",
  },
  {
    id: "08_pigeon",
    name: "Pigeon",
    origin: "Thái Lan",
    count: 4,
    poster: "/food2biz/posters/08_pigeon.webp",
    href: "/san-pham?q=Pigeon",
  },
  {
    id: "09_hellmann-s",
    name: "Hellmann's",
    origin: "Thái Lan",
    count: 7,
    poster: "/food2biz/posters/09_hellmann-s.webp",
    href: "/san-pham?q=Hellmann's",
  },
  {
    id: "10_jif",
    name: "Jif",
    origin: "Mỹ",
    count: 6,
    poster: "/food2biz/posters/10_jif.webp",
    href: "/san-pham?q=Jif",
  },
  {
    id: "11_monini",
    name: "Monini",
    origin: "Ý",
    count: 8,
    poster: "/food2biz/posters/11_monini.webp",
    href: "/san-pham?q=Monini",
  },
  {
    id: "12_spam",
    name: "SPAM",
    origin: "Mỹ",
    count: 8,
    poster: "/food2biz/posters/12_spam.webp",
    href: "/san-pham?q=SPAM",
  },
  {
    id: "13_aroy-d",
    name: "Aroy-D",
    origin: "Thái Lan",
    count: 9,
    poster: "/food2biz/posters/13_aroy-d.webp",
    href: "/san-pham?q=Aroy-D",
  },
  {
    id: "14_rivano",
    name: "Rivano",
    origin: "Ý",
    count: 1,
    poster: "/food2biz/posters/14_rivano.webp",
    href: "/san-pham?q=Rivano",
  },
  {
    id: "15_taste-t",
    name: "Taste-T",
    origin: "Thái Lan",
    count: 4,
    poster: "/food2biz/posters/15_taste-t.webp",
    href: "/san-pham?q=Taste-T",
  },
  {
    id: "16_prego",
    name: "Prego",
    origin: "Malaysia",
    count: 4,
    poster: "/food2biz/posters/16_prego.webp",
    href: "/san-pham?q=Prego",
  },
  {
    id: "17_smucker-s",
    name: "Smucker's",
    origin: "Mỹ",
    count: 4,
    poster: "/food2biz/posters/17_smucker-s.webp",
    href: "/san-pham?q=Smucker's",
  },
  {
    id: "18_sealect",
    name: "Sealect",
    origin: "Thái Lan",
    count: 9,
    poster: "/food2biz/posters/18_sealect.webp",
    href: "/san-pham?q=Sealect",
  },
  {
    id: "19_thanh-binh",
    name: "Thanh Bình",
    origin: "Việt Nam",
    count: 10,
    poster: "/food2biz/posters/19_thanh-binh.webp",
    href: "/san-pham?q=Thanh%20B%C3%ACnh",
  },
  {
    id: "20_roi-thai",
    name: "Roi Thai",
    origin: "Thái Lan",
    count: 3,
    poster: "/food2biz/posters/20_roi-thai.webp",
    href: "/san-pham?q=Roi%20Thai",
  },
  {
    id: "21_ligo",
    name: "Ligo",
    origin: "Thái Lan",
    count: 2,
    poster: "/food2biz/posters/21_ligo.webp",
    href: "/san-pham?q=Ligo",
  },
] as const;

/**
 * Curated indices of brands showcased along the Left & Right corridor walls during 30–60% pan.
 */
export const LEFT_CORRIDOR_BRAND_INDICES = [0, 4, 10, 11, 12] as const; // Tulip, Malee, Monini, SPAM, Aroy-D
export const RIGHT_CORRIDOR_BRAND_INDICES = [5, 8, 9, 15, 17] as const; // Dr. Oetker, Hellmann's, Jif, Prego, Sealect

export interface TourPhaseInfo {
  id: number;
  min: number;
  max: number;
  label: string;
  caption: string;
}

export const TOUR_PHASES: readonly TourPhaseInfo[] = [
  {
    id: 1,
    min: 0,
    max: 0.15,
    label: "Mặt tiền Trung tâm Giao thương",
    caption: "FOOD2BIZ International Trade Center — kết nối nguồn hàng thực phẩm chính ngạch",
  },
  {
    id: 2,
    min: 0.15,
    max: 0.3,
    label: "Tiến vào đại sảnh",
    caption: "Không gian trưng bày kiến trúc đá tự nhiên và ánh sáng triển lãm",
  },
  {
    id: 3,
    min: 0.3,
    max: 0.45,
    label: "Hành lang trưng bày trái",
    caption: "Tulip · Malee · Monini · SPAM · Aroy-D — nhập khẩu chính ngạch",
  },
  {
    id: 4,
    min: 0.45,
    max: 0.6,
    label: "Hành lang trưng bày phải",
    caption: "Dr. Oetker · Hellmann's · Jif · Prego · Sealect — chuẩn bếp & bán lẻ",
  },
  {
    id: 5,
    min: 0.6,
    max: 0.75,
    label: "Tiến vào sảnh triển lãm chính",
    caption: "Quy tụ 21 thương hiệu thực phẩm uy tín từ 7 quốc gia",
  },
  {
    id: 6,
    min: 0.75,
    max: 0.9,
    label: "Bức tường Thương hiệu uy tín",
    caption: "Đầy đủ chứng từ nhập khẩu, hóa đơn VAT trực tiếp từ nhà phân phối",
  },
  {
    id: 7,
    min: 0.9,
    max: 1.01,
    label: "Focus Reel · 21 Thương hiệu",
    caption: "Kéo, dùng phím mũi tên hoặc nhấn trực tiếp vào tranh để xem danh mục sản phẩm",
  },
] as const;

export function getTourPhase(progress: number): TourPhaseInfo {
  const clamped = Math.max(0, Math.min(1, progress));
  for (const phase of TOUR_PHASES) {
    if (clamped >= phase.min && clamped < phase.max) return phase;
  }
  return TOUR_PHASES[TOUR_PHASES.length - 1];
}
