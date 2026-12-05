"""Nạp app/seed/reference_data.json (trích từ bản thiết kế FOOD2BIZ v17) vào database.
Chạy lại an toàn: cập nhật theo khóa (slug/mã), không xóa dữ liệu nhân viên đã sửa ở cột seo_*."""

import json
from pathlib import Path

from sqlalchemy.orm import Session

from app.core.text import normalize
from app.modules.catalog.models import Category, Company, Product
from app.modules.content.models import Article, Ecatalogue, KnowledgeHub, Recipe, Solution

DATA_FILE = Path(__file__).with_name("reference_data.json")
SOURCE_NOTE = "Bản thiết kế FOOD2BIZ v17 — cần doanh nghiệp xác nhận trước khi công bố"


def _upsert(db: Session, model, key: str, values: dict) -> None:
    row = db.get(model, values[key])
    if row is None:
        db.add(model(**values))
    else:
        for k, v in values.items():
            setattr(row, k, v)


def _text_of(blocks: list) -> str:
    parts = []
    for b in blocks:
        parts.extend(b[1] if isinstance(b[1], list) else [b[1]])
    return " ".join(str(p) for p in parts)


def load_reference(db: Session, path: Path = DATA_FILE) -> dict[str, int]:
    data = json.loads(path.read_text(encoding="utf-8"))
    cat_name = {c["slug"]: c["name"] for c in data["categories"]}
    slug_of = {p["code"]: p["slug"] for p in data["products"]}

    for c in data["companies"]:
        _upsert(db, Company, "code", c)
    for i, c in enumerate(data["categories"]):
        _upsert(db, Category, "slug", {
            "slug": c["slug"], "name": c["name"], "description": c["description"],
            "group_name": c["group"], "brands_summary": c["brands_summary"], "uses": c["uses"],
            "sort_order": i, "source_note": SOURCE_NOTE,
            "search_text": normalize(f"{c['name']} {c['description'] or ''}")[:4000],
        })  # fmt: skip
    db.flush()
    for p in data["products"]:
        _upsert(db, Product, "code", {
            "code": p["code"], "slug": p["slug"], "gtin": p["gtin"], "name": p["name"],
            "brand": p["brand"], "company_code": p["company"], "category_slug": p["category"],
            "unit": p["unit"], "pack_size": p["pack_size"], "origin": p["origin"],
            "shelf_life": p["shelf_life"], "purchase_url": p["purchase_url"], "image": p["image"],
            "ecatalogues": p["ecatalogues"], "source_note": SOURCE_NOTE,
            "search_text": normalize(
                f"{p['name']} {p['brand']} {cat_name.get(p['category'], '')} {p['origin'] or ''} {p['code']}"
            ),
        })  # fmt: skip
    for r in data["recipes"]:
        ingredients = [
            i | {"product_slug": slug_of.get(i["product_code"])} for i in r["ingredients"]
        ]
        _upsert(db, Recipe, "slug", r | {
            "ingredients": ingredients, "source_note": SOURCE_NOTE,
            "search_text": normalize(" ".join([r["title"], r["lead"] or "", r["cuisine"] or "",
                                               *[i["name"] for i in r["ingredients"]]]))[:4000],
        })  # fmt: skip
    for a in data["articles"]:
        first = next((b[1] for b in a["body"] if b[0] == "p"), None)
        _upsert(db, Article, "slug", {
            "slug": a["slug"], "title": a["title"], "summary": first, "image_url": a["image_url"],
            "read_minutes": a["read_minutes"], "body": a["body"],
            "product_slugs": [slug_of[c] for c in a["products"] if c in slug_of],
            "recipe_slugs": a["recipes"], "hub_slug": a["hub"], "topic_slug": a["topic"],
            "source_note": SOURCE_NOTE,
            "search_text": normalize(f"{a['title']} {_text_of(a['body'])}")[:4000],
        })  # fmt: skip
    for h in data["knowledge_hubs"]:
        _upsert(db, KnowledgeHub, "slug", h)
    for e in data["ecatalogues"]:
        _upsert(
            db,
            Ecatalogue,
            "slug",
            {k: v for k, v in e.items() if k != "colors"} | {"source_note": SOURCE_NOTE},
        )
    for s in data["solutions"]:
        _upsert(db, Solution, "segment", {
            "segment": s["segment"], "name": s["name"], "ecatalogue_brand": s["ecatalogue_brand"],
            "tagline": s["tagline"], "image_url": s["image_url"], "pains": s["pains"],
            "challenges": s["challenges"], "tool": s["tool"], "source_note": SOURCE_NOTE,
        })  # fmt: skip
    db.commit()
    return {
        k: len(data[k])
        for k in (
            "companies",
            "categories",
            "products",
            "recipes",
            "articles",
            "ecatalogues",
            "solutions",
        )
    }
