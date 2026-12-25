"""Import trusted #24 checkout as private revisions. Run as python -m scripts.import_cms WEB."""

import argparse
import hashlib
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5

from PIL import Image
from playwright.sync_api import sync_playwright
from sqlalchemy import select

import app.models  # noqa: F401
from app.core.db import SessionLocal
from app.modules.catalog.models import Brand, Category, Product
from app.modules.catalog.schemas import allowed_purchase_url
from app.modules.cms.models import CmsPage, MediaAsset, PartnerLogo
from app.modules.cms.schemas import CmsPageDraftIn
from app.modules.cms.storage import EXT, fetch, put, validate
from app.modules.cms.workflow import history, record, track_media
from app.modules.content.admin_service import _validate_references, studio_snapshot
from app.modules.content.revision_models import AuditLog, ContentItem, ContentRevision
from app.modules.content.revision_store import store_snapshot
from app.modules.content.snapshots import validate_snapshot


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def extract(web, chrome):
    defaults = json.loads(
        subprocess.check_output(["node", str(Path(__file__).with_name("read-cms.cjs")), str(web)])
    )
    public = web / "public"
    files = {}
    for folder in ("images", "food2biz"):
        for path in sorted((public / folder).rglob("*")):
            if path.is_file() and path.suffix.lower() in {
                ".webp",
                ".jpg",
                ".jpeg",
                ".png",
                ".avif",
                ".mp4",
                ".pdf",
            }:
                files["/" + path.relative_to(public).as_posix()] = path.read_bytes()
    solutions = json.loads(
        (web / "src/features/solutions/v39-solution-pages.json").read_text(encoding="utf8")
    )
    catalogues = {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome)
        page = browser.new_page(java_script_enabled=False, viewport={"width": 560, "height": 792})
        page.route(
            "**/*",
            lambda route: (
                route.continue_()
                if route.request.is_navigation_request() and route.request.url.startswith("file:")
                else route.abort()
            ),
        )
        for item in solutions.values():
            page.set_content(item["html"], wait_until="domcontentloaded")
            blocks = page.locator("section").evaluate_all("""nodes=>nodes.map((n,i)=>({
                id:"v39-"+i,order:i,type:i===0?"hero":"editorial",enabled:true,
                heading:n.querySelector("h1,h2,h3")?.textContent.trim()||"",
                richText:n.innerText,imageUrl:n.querySelector("img")?.getAttribute("src")||null,
                productSlugs:Array.from(new Set(Array.from(n.querySelectorAll('a[href^="/san-pham/"]'),a=>a.getAttribute("href").split("/")[2].split("?")[0]))),
                relatedSegments:[],description:""
            }))""")
            if not blocks:
                blocks = [
                    dict(id="v39", type="hero", order=0, richText=page.locator("body").inner_text())
                ]
            item["sections"] = blocks
        for path in sorted((public / "v39-ecat").glob("*.html")):
            print(path.name, flush=True)
            page.goto(path.resolve().as_uri(), wait_until="domcontentloaded", timeout=10000)

            count = page.evaluate("""() => {
                window.sheets=[...document.querySelectorAll('#static-pages .spg:not(.spg-skip)>.pg')];
                document.body.replaceChildren();
                return sheets.length;
            }""")
            page.evaluate("""() => {const style=document.createElement("style");style.textContent=`body>.pg{display:block!important;position:relative!important;transform:none!important;
                opacity:1!important;visibility:visible!important;width:560px!important;height:792px!important;inset:auto!important}
                body,html{height:auto!important;display:block!important;overflow:visible!important;margin:0!important;padding:0!important}`;document.head.appendChild(style)}""")
            print("pages", count, flush=True)
            pages = []
            for i in range(1, count + 1):
                key = f"/v39-ecat/{path.stem}/{i}.png"
                page.evaluate(
                    """i => {
                    document.body.replaceChildren(sheets[i]);
                    for(const img of document.images)img.loading="eager"
                }""",
                    i - 1,
                )
                page.wait_for_function(
                    "Array.from(document.images).every(el=>el.complete)", timeout=5000
                )
                if page.evaluate("Array.from(document.images).some(el=>!el.naturalWidth)"):
                    raise ValueError(f"Missing catalogue image: {key}")
                files[key] = page.screenshot(timeout=5000)
                pages.append(dict(pageNumber=i, imageUrl=key))
            if not pages:
                raise ValueError(f"No pages: {path.name}")
            catalogues[path.stem] = dict(
                name=page.title(), pages=pages, thumbnail_url=pages[0]["imageUrl"]
            )
        browser.close()
    return defaults, solutions, catalogues, files


def run(web, chrome, apply):
    defaults, solutions, ecats, files = extract(web, chrome)
    media = {}
    urls = {}
    missing = set()
    corrected = 0
    for path, raw in files.items():
        sha = digest(raw)
        mime = next(
            k
            for k, v in EXT.items()
            if path.lower().endswith("." + v) or (v == "jpg" and path.lower().endswith(".jpeg"))
        )
        if mime.startswith("image/"):
            with Image.open(BytesIO(raw), formats=["JPEG", "PNG", "WEBP", "AVIF"]) as image:
                actual = Image.MIME[image.format]
                corrected += int(mime != actual)
                mime = actual
        validate(raw, mime)
        mid = uuid5(NAMESPACE_URL, "food2biz:" + sha)
        label = "1600.webp" if mime.startswith("image/") else "file." + EXT[mime]
        urls[path] = f"/media/{mid}/{label}"
        media[sha] = MediaAsset(
            id=mid,
            filename=path[1:],
            url=urls[path],
            alt=Path(path).stem,
            sha256=sha,
            object_key="original/" + sha,
            mime_type=mime,
            size_bytes=len(raw),
            state="queued",
        )

    def replace(obj):
        if isinstance(obj, list):
            return [replace(v) for v in obj]
        if isinstance(obj, dict):
            return {k: replace(v) for k, v in obj.items()}
        if isinstance(obj, str) and obj.startswith(("/images/", "/food2biz/", "/v39-ecat/")):
            if obj not in urls:
                missing.add(obj)
            return urls.get(obj, obj)
        return obj

    documents = []
    with SessionLocal() as db:
        products = db.scalars(select(Product)).all()
        product_images_missing = []
        if not products:
            raise RuntimeError("Run against a populated catalog")
        filtered = 0
        for product in sorted(products, key=lambda p: p.code):
            image = product.image
            if not image and (alt := "/images/v39/pc/" + product.code + ".webp") in urls:
                image = alt
            if not image:
                product_images_missing.append(product.code)
            if image and image.startswith(("/images/", "/food2biz/")):
                link = allowed_purchase_url(product.purchase_url)
                filtered += bool(product.purchase_url and not link)
                documents.append(
                    ("product", product.code, {"image": replace(image), "purchase_url": link})
                )
        posters = json.loads((web / "public/food2biz/brands.json").read_text(encoding="utf8"))
        for poster in posters:
            brand = db.get(Brand, poster["name"])
            if brand is None or not any(
                p.code == str(poster["sku"]) and p.brand == brand.name for p in products
            ):
                raise ValueError("Invalid poster relationship: " + poster["name"])
            documents.append(("brand", brand.slug, dict(image_url=replace(poster["poster"]))))
        for key, item in solutions.items():
            content = dict(
                name=item["title"], tagline=item["description"], sections=replace(item["sections"])
            )
            if key == "index":
                documents.append(("page", "solutions", content))
            else:
                content["image_url"] = content["sections"][0].get("imageUrl")
                documents.append(("solution", key, content))
        for key, cat in ecats.items():
            cat["related_product_slugs"] = sorted(p.slug for p in products if key in p.ecatalogues)
            documents.append(("ecatalogue", key, replace(cat)))
        home = replace(defaults["home"])
        logos = []
        for block in home["sections"]:
            data = block["content"]
            if block["type"] == "cl37":
                for field, group in [("row1Logos", "customer"), ("row2Logos", "retail_chain")]:
                    for order, logo in enumerate(data.pop(field)):
                        logos.append(
                            PartnerLogo(
                                id=f"{group}-{order}",
                                name=logo["name"],
                                image_url=logo["imageUrl"],
                                logo_group=group,
                                dark_bg=logo.get("darkBg", False),
                                sort_order=order,
                                rights_approved=False,
                            )
                        )
            for key in [
                "fallbackItems",
                "fallbackCategories",
                "fallbackBrands",
                "fallbackEcatalogues",
            ]:
                data.pop(key, None)
            if data.get("heroCategorySlug") and not db.get(Category, data["heroCategorySlug"]):
                missing.add(data["heroCategorySlug"])
        documents.extend(
            [("page", "home", home), ("site_settings", "default", replace(defaults["settings"]))]
        )
        report = dict(
            brands=len(posters),
            corrected_mime=corrected,
            filtered_purchase_urls=filtered,
            product_images_missing=sorted(product_images_missing),
            assets=len(files),
            unique=len(media),
            solutions=len(solutions),
            sections=len(home["sections"]),
            catalogues={k: len(c["pages"]) for k, c in ecats.items()},
            logos=len(logos),
            missing=sorted(missing),
            products=sum(k == "product" for k, _, _ in documents),
            dry_run=not apply,
            created=0,
            skipped=0,
        )
        checksum = digest(
            json.dumps([documents, sorted(media)], ensure_ascii=False, sort_keys=True).encode()
        )
        report["sha256"] = checksum
        existing = set(db.scalars(select(MediaAsset.id)))
        new = [a for a in media.values() if a.id not in existing]
        report["new_assets"] = len(new)
        db.add_all(new)
        db.flush()
        for logo in logos:
            if not db.get(PartnerLogo, logo.id):
                db.add(logo)
        for kind, key, data in documents:
            if db.scalar(history(kind, key).limit(1)):
                report["skipped"] += 1
                continue
            if kind in ("page", "site_settings"):
                if kind == "page":
                    if db.get(CmsPage, key):
                        raise ValueError("Unversioned page exists")
                    db.add(CmsPage(slug=key, draft_data=data, edit_version=1, published=False))
                CmsPageDraftIn(data=data)
                rev = record(db, kind, key, data, None, note=checksum)
            else:
                payload = studio_snapshot(db, kind, key, data)
                try:
                    snapshot = validate_snapshot(kind, payload)
                except ValueError as exc:
                    raise ValueError(f"Invalid {kind} {key}") from exc
                _validate_references(db, kind, snapshot, require_published=False)
                item = ContentItem(kind=kind, key=key, next_no=2)
                db.add(item)
                db.flush()
                rev = ContentRevision(
                    item_id=item.id, kind=kind, revision_no=1, status="draft", review_note=checksum
                )
                store_snapshot(db, rev, key, snapshot)
                track_media(db, rev, snapshot, False)
            db.add(
                AuditLog(
                    action="cms.import",
                    item_id=rev.item_id,
                    revision_id=rev.id,
                    outcome="success",
                    correlation_id=checksum,
                    details={"sha256": checksum},
                )
            )
            report["created"] += 1
        db.flush()
        print(json.dumps(report, ensure_ascii=False), flush=True)
        if missing:
            raise ValueError("Unresolved references")
        if apply:

            def upload(a):
                raw = files["/" + a.filename]
                put(a.object_key, raw, a.mime_type)
                if digest(fetch(a.object_key, len(raw))) != a.sha256:
                    raise ValueError("Object integrity error")

            with ThreadPoolExecutor(max_workers=4) as pool:
                list(pool.map(upload, new))
            db.commit()
            print("committed", flush=True)
        else:
            db.rollback()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("web", type=Path)
    parser.add_argument("--chromium")
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    run(args.web, args.chromium, args.apply)
