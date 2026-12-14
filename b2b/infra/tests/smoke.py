"""Run python infra/tests/smoke.py from b2b/. Local Compose only, no host ports."""

import re
import subprocess
from pathlib import Path
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[2]
PROJECT = f"f2b-c1a-{uuid4().hex[:12]}"

# Run inside the ephemeral API container using only the project's own DNS.
CHECK = """
import json
from concurrent.futures import ThreadPoolExecutor
from time import monotonic
from urllib.request import urlopen

from app.worker.tasks import heartbeat, ping

assert ping.delay().get(timeout=10) == "pong"
heartbeat.delay().get(timeout=10)
for port in (8080, 8081, 8082):
    with urlopen(f"http://nginx:{port}/", timeout=10) as response:
        assert response.status == 200
with urlopen("http://nginx:8080/api/v1/health/ready", timeout=5) as response:
    assert all(value == "ok" for value in json.load(response)["checks"].values())
print("PASS three web origins, ping, heartbeat and readiness")

def read(_):
    start = monotonic()
    with urlopen("http://nginx:8080/api/v1/catalog/products?limit=2", timeout=5) as response:
        assert response.status == 200 and "items" in json.load(response)
    return monotonic() - start

with ThreadPoolExecutor(max_workers=4) as pool:
    times = list(pool.map(read, range(32)))
print(f"PASS {len(times)} local catalog reads, 4 threads, max {1000 * max(times):.0f} ms")
"""

# Never restore over the source. Both databases disappear with the test volume.
RESTORE = """
set -eu
export PGUSER="$POSTGRES_USER"
createdb c1a_copy
pg_dump -Fc "$POSTGRES_DB" -f /tmp/c1a.dump
pg_restore --exit-on-error --no-owner -d c1a_copy /tmp/c1a.dump
summary() {
    psql -XAt -v ON_ERROR_STOP=1 -d "$1" -c "select version_num from alembic_version;
        select count(*), md5(string_agg(code, ',' order by code)) from products"
}
source_summary=$(summary "$POSTGRES_DB")
copy_summary=$(summary c1a_copy)
test -n "$source_summary" && test "$source_summary" = "$copy_summary"
echo "PASS logical restore to fresh database, migration head and product keys match"
"""


def main():
    spec = (ROOT / "compose.yaml").read_text("utf-8")
    spec = spec.replace("env_file: .env", "env_file: .env.example")
    spec = re.sub(r"(?m)^    ports: .+$", "", spec)
    if "ports:" in spec or "env_file: .env\n" in spec:
        raise RuntimeError("Review Compose isolation before running")
    command = ["docker", "compose", "-p", PROJECT, "--env-file", ".env.example", "-f", "-"]

    def compose(*args):
        subprocess.run(command + list(args), cwd=ROOT, input=spec.encode(), check=True)

    print(f"Temporary project {PROJECT}", flush=True)
    compose("config", "--quiet")
    try:
        compose("up", "--build", "-d", "--wait", "--wait-timeout", "150")
        compose("exec", "-T", "nginx", "nginx", "-t")
        compose("exec", "-T", "api", "python", "-c", CHECK)
        compose("exec", "-T", "postgres", "sh", "-c", RESTORE)
    finally:
        compose("down", "-v")


if __name__ == "__main__":
    main()
