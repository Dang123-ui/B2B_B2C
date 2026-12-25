"""Quiesce writers and workers first. Restore requires an empty private bucket."""

import argparse
import hashlib
import json
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from app.modules.cms import storage


def run(path, bucket, restore):
    client = storage.client()
    if restore:
        entries = json.loads((path / "manifest.json").read_text(encoding="utf8"))
        if client.bucket_exists(bucket):
            if next(client.list_objects(bucket), None):
                raise ValueError("Restore requires an empty bucket")
        else:
            client.make_bucket(bucket)
    else:
        path.mkdir(mode=0o700, parents=True, exist_ok=False)
        entries = [
            {"key": o.object_name, "size": o.size}
            for o in client.list_objects(bucket, recursive=True)
            if o.object_name.startswith(("variants/", "original/", "public/"))
        ]

    def transfer(item):
        key = item["key"]
        if not re.fullmatch(
            r"(original/[0-9a-f]{64}|(public/[0-9a-f-]{36}|variants/[0-9a-f]{64})/([0-9]+\.(avif|webp)|file\.(mp4|pdf)))",
            key,
        ):
            raise ValueError("Unexpected key")
        local = path / hashlib.sha256(key.encode()).hexdigest()
        if restore:
            raw = local.read_bytes()
            if hashlib.sha256(raw).hexdigest() != item["sha256"]:
                raise ValueError("Backup checksum mismatch")
            import io

            client.put_object(bucket, key, io.BytesIO(raw), len(raw), content_type=item["mime"])
        stream = client.get_object(bucket, key)
        try:
            raw = stream.read()
            digest = hashlib.sha256(raw).hexdigest()
            if len(raw) != item["size"] or restore and digest != item["sha256"]:
                raise ValueError("Object mismatch")
            if not restore:
                item.update(sha256=digest, mime=stream.headers["Content-Type"])
                local.write_bytes(raw)
        finally:
            stream.close()
            stream.release_conn()

    with ThreadPoolExecutor(max_workers=6) as pool:
        list(pool.map(transfer, entries))
    if not restore:
        (path / "manifest.json").write_text(json.dumps(entries), encoding="utf8")
    print("Verified", len(entries), "objects")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("path", type=Path)
    parser.add_argument("--restore", action="store_true")
    parser.add_argument("--bucket", default=storage.BUCKET)
    args = parser.parse_args()
    run(args.path, args.bucket, args.restore)
