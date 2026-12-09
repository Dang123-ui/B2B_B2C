"""Trích dữ liệu công khai từ bản thiết kế FOOD2BIZ v17 (references/landing/FOOD2BIZ_v17_Feedback_8-12.html).

Chạy lại khi file tham khảo đổi (trong thư mục b2b/backend):
    python scripts/extract_reference.py

Ghi:
  - app/seed/reference_data.json : sản phẩm, danh mục, công thức, bài viết, eCatalogue, giải pháp, công ty
  - ../apps/web-b2b/public/images/products/<mã>.webp : ảnh sản phẩm

KHÔNG trích: bảng giá sỉ (PR), thống kê nhập hàng (RANK), danh sách người/khu vực (NET, PROV),
chính sách hoa hồng CTV, dữ liệu đại lý, nhân vật trợ lý AI — đó là dữ liệu nội bộ/minh họa.
"""

import base64
import json
import re
import sys
from pathlib import Path

B2B = Path(__file__).resolve().parents[2]
SOURCE = B2B / "references/landing/FOOD2BIZ_v17_Feedback_8-12.html"
OUT_JSON = B2B / "backend/app/seed/reference_data.json"
OUT_IMG = B2B / "apps/web-b2b/public/images/products"


def load_vfs(html: str) -> dict[str, str]:
    tag = '<script id="vfs" type="application/json">'
    start = html.index(tag) + len(tag)
    return json.loads(html[start : html.index("</script>", start)])


def js_globals(js: str) -> dict:
    """Đọc các `window.X = {...}` (giá trị là JSON) mà không thực thi JavaScript."""
    found, decoder = {}, json.JSONDecoder()
    for m in re.finditer(r"window\.(\w+)\s*=\s*", js):
        value, _ = decoder.raw_decode(js, m.end())
        found[m.group(1)] = value
    return found


def valid_gtin(code: str) -> bool:
    if not code.isdigit() or len(code) not in (8, 12, 13, 14):
        return False
    digits = [int(c) for c in code]
    total = sum(d * (3 if i % 2 == 0 else 1) for i, d in enumerate(reversed(digits[:-1])))
    return (10 - total % 10) % 10 == digits[-1]


def main() -> int:
    vfs = load_vfs(SOURCE.read_text(encoding="utf-8"))
    g = {}
    for f in ("assets/data/catalog.js", "assets/data/tools.js", "assets/data/ai-data.js"):
        g |= js_globals(vfs[f])
    catalog, tools = g["FUDII"], g["FUDII_TOOLS"]
    ai_products = {p["id"]: p for p in g["FUDII_PRODUCTS"]}

    companies = [
        {
            "code": code,
            "name": c["n"],
            "full_name": c["full"],
            "website": c["web"],
            "hotline": c.get("hot"),
            "phone": c.get("tel"),
            "email": c.get("mail"),
            "address": c.get("addr"),
            "zalo": c.get("zalo"),
        }
        for code, c in catalog["CO"].items()
    ]
    group_of = {cid: grp["n"] for grp in g["FUDII_CAT_GROUPS"] for cid in grp["cats"]}
    categories = [
        {
            "slug": c["slug"],
            "name": c["n"],
            "brands_summary": c.get("s"),
            "uses": c.get("use", []),
            "description": c.get("d"),
            "group": group_of.get(c["id"]),
        }
        for c in g["FUDII_CATS"]
    ]

    OUT_IMG.mkdir(parents=True, exist_ok=True)
    products = []
    for p in catalog["P"]:
        extra = ai_products.get(p["id"], {})
        image_key = p.get("img") and f"assets/{p['img'].removeprefix('assets/')}"
        has_image = bool(image_key and image_key in vfs)
        if has_image:
            data = vfs[image_key].split(",", 1)[1]
            (OUT_IMG / f"{p['id']}.webp").write_bytes(base64.b64decode(data))
        products.append(
            {
                "code": p["id"],
                "gtin": p["id"] if valid_gtin(p["id"]) else None,
                "slug": p["slug"],
                "name": p["n"],
                "brand": p["b"],
                "company": p["co"],
                "category": p["c"],
                "unit": p.get("dvt"),
                "pack_size": p.get("qc"),
                "origin": p.get("xx"),
                "shelf_life": p.get("hsd"),
                "purchase_url": p.get("url"),
                "image": f"/images/products/{p['id']}.webp" if has_image else None,
                "ecatalogues": extra.get("ecat", []),
            }
        )

    recipes = [
        {
            "slug": r["id"],
            "title": r["t"],
            "cuisine": r.get("cu"),
            "dish_type": r.get("ty"),
            "station": r.get("st"),
            "segments": r.get("seg", []),
            "time_minutes": r.get("time"),
            "level": r.get("lv"),
            "servings": r["sv"],
            "image_url": r.get("img"),
            "lead": r.get("lead"),
            "ingredients": [
                {"name": i["n"], "quantity": i["q"], "unit": i["u"], "product_code": i.get("sku")}
                for i in r["ing"]
            ],
            "steps": r.get("steps", []),
            "tips": r.get("tips", []),
        }
        for r in g["FUDII_RECIPES"]
    ]
    topic_of = {
        art: (hub["id"], sub["id"])
        for hub in g["FUDII_CORNER"]
        for sub in hub["subs"]
        for art in sub["arts"]
    }
    articles = [
        {
            "slug": slug,
            "title": a["t"],
            "image_url": a.get("img"),
            "read_minutes": a.get("read"),
            "body": a["body"],
            "products": a.get("sku", []),
            "recipes": a.get("rec", []),
            "hub": topic_of.get(slug, (None, None))[0],
            "topic": topic_of.get(slug, (None, None))[1],
        }
        for slug, a in g["FUDII_ARTICLES"].items()
    ]
    hubs = [
        {
            "slug": h["id"],
            "name": h["n"],
            "description": h.get("d"),
            "image_url": h.get("img"),
            "topics": [{"slug": s["id"], "name": s["n"], "articles": s["arts"]} for s in h["subs"]],
        }
        for h in g["FUDII_CORNER"]
    ]
    ecatalogues = [
        {
            "slug": e["id"],
            "name": e["n"],
            "segment_label": e.get("seg"),
            "tagline": e.get("tag"),
            "audience": e.get("who", []),
            "benefits": e.get("why", []),
            "colors": e.get("col", []),
        }
        for e in g["FUDII_ECATS"]
    ]
    pillar = {k: v["sh"] for k, v in catalog["PIL"].items()}
    solutions = []
    for code in catalog["ORDER"]:
        seg, cfg, t4 = catalog["SEGS"][code], tools["CFG"].get(code, {}), tools["T4"].get(code)
        solutions.append(
            {
                "segment": code,
                "name": seg["nm"],
                "ecatalogue_brand": seg.get("brand"),
                "audience": seg.get("who"),
                "tagline": seg.get("tag"),
                "image_url": seg.get("img"),
                "pains": [
                    {"title": p[0], "pillar": pillar.get(p[1]), "text": p[2]}
                    for p in seg.get("pains", [])
                ],
                "challenges": [
                    {"title": c[0], "context": c[1], "pillar": pillar.get(c[3]), "text": c[4]}
                    for c in tools["CH"].get(code, [])
                ],
                "tool": {"name": t4[1], "description": t4[2]} if t4 else None,
                "tool_detail": cfg.get("toolnm"),
            }
        )

    data = {
        "source": "references/landing/FOOD2BIZ_v17_Feedback_8-12.html — FOOD2BIZ v17 (bản thiết kế); không gồm giá",
        "companies": companies,
        "category_groups": [g_["n"] for g_ in g["FUDII_CAT_GROUPS"]],
        "categories": categories,
        "products": products,
        "ecatalogues": ecatalogues,
        "recipes": recipes,
        "articles": articles,
        "knowledge_hubs": hubs,
        "solutions": solutions,
    }
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(
        f"{len(products)} sản phẩm ({sum(1 for p in products if p['image'])} ảnh), "
        f"{len(categories)} danh mục, {len(recipes)} công thức, {len(articles)} bài viết, "
        f"{len(ecatalogues)} eCatalogue, {len(solutions)} giải pháp, {len(companies)} công ty"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
