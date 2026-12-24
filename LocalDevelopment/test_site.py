"""Exercise the Local launch profile on an empty checkout with Compose running."""

import html
import http.cookiejar
import json
import os
from pathlib import Path
import re
import shutil
import sqlite3
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from contextlib import contextmanager

site = "http://127.0.0.1:" + os.getenv("SGF_SITE_PORT", "15084")
inbox = "http://127.0.0.1:" + os.getenv("SGF_INBOX_PORT", "18025")
database = Path("SgfDevs/umbraco/Data/sgf-local.db")


def get(path):
    with urllib.request.urlopen(site + path, timeout=10) as response:
        return response.read()


@contextmanager
def running_site(command, **options):
    process = subprocess.Popen(command, **options)
    try:
        deadline = time.monotonic() + 120
        while process.poll() is None and time.monotonic() < deadline:
            try:
                get("/health/ready")
                break
            except urllib.error.URLError:
                time.sleep(1)
        else:
            raise RuntimeError("The site did not become ready")
        yield
    finally:
        if process.poll() is None:
            process.terminate()
            process.wait(timeout=30)


def check_deployment(root):
    command = ["dotnet", str(Path("SgfDevs/bin/Debug/net10.0/SgfDevs.dll").resolve())]
    env = {
        "PATH": os.environ["PATH"],
        "HOME": str(root),
        "ASPNETCORE_ENVIRONMENT": "Production",
        "ASPNETCORE_URLS": site,
        "AWS_ACCESS_KEY_ID": "sgf-fixtures",
        "AWS_SECRET_ACCESS_KEY": "sgf-fixtures-local-only",
        "AWS_EC2_METADATA_DISABLED": "true",
        "AWS__ServiceURL": "http://127.0.0.1:" + os.getenv("SGF_MEDIA_PORT", "18333"),
    }
    schema = root / "uSync/v18"
    shutil.copytree("SgfDevs/uSync/v18", schema)
    config = json.loads(Path("LocalDevelopment/settings.json").read_text())
    config.pop("uSync")
    config["Sentry"] = {"Dsn": ""}
    config["SGFDevs"]["DeploySchema"] = True
    (root / "appsettings.json").write_text(json.dumps(config))
    (root / "Views").mkdir()

    with running_site(command, cwd=root, env=env):
        with sqlite3.connect(root / "umbraco/Data/sgf-local.db") as db:
            templates = list((schema / "Templates").glob("*.config"))
            assert db.execute("SELECT count(*) FROM cmsTemplate").fetchone()[0] == len(templates)
            assert db.execute("SELECT count(*) FROM umbracoDocument").fetchone()[0] == 0

    (schema / "ContentTypes/company.config").write_text("<broken>")
    result = subprocess.run(command, cwd=root, env=env, capture_output=True, timeout=45)
    assert result.returncode != 0 and b"Invalid ContentType schema" in result.stderr


def submit(path, **fields):
    client = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    page = client.open(site + path, timeout=10).read().decode()
    for name, value in re.findall(r'<input[^>]*name="(ufprt|__RequestVerificationToken)"[^>]*value="([^"]+)"', page):
        fields[name] = html.unescape(value)
    return client.open(site + path, urllib.parse.urlencode(fields).encode(), timeout=10).read()


def versions():
    with sqlite3.connect(f"file:{database}?mode=ro", uri=True) as db:
        return db.execute("SELECT count(*) FROM umbracoContentVersion").fetchone()[0]


if __name__ == "__main__":
    if database.exists():
        raise SystemExit("Use a clean checkout for this test.")

    local = ["dotnet", "run", "--no-build", "--project", "SgfDevs", "--launch-profile", "Local"]
    env = {**os.environ, "CI": "true"}
    with running_site(local, env=env):
        home = get("/")
        assert b"Reading a river with C#" in home and b"River Park" in home
        assert b"Sky Reed" in home and b"Ember Atlas" in home
        assert b"Trail Web Club" in get("/groups/")
        assert b"Offline trail maps" in get("/groups/trail-web-club/")
        assert b"Map Designer" in get("/jobs/")
        assert b"Help us keep Dev Night free" in get("/about/sponsorship/")
        assert b"River Park" in get("/member/river")
        assert b"Directory" in get("/directory/")
        assert len(json.loads(get("/api/directory/search"))) == 3
        skill = next(s for s in json.loads(get("/api/directory/filters/skills")) if s["name"] == "C#")
        matches = json.loads(get("/api/directory/search?skills=" + skill["key"]))
        assert [m["name"] for m in matches] == ["River Park"]
        assert matches[0]["image"].startswith("/media/")
        assert get(matches[0]["image"]).startswith(b"\x89PNG")
        for image in Path("LocalDevelopment/MediaFiles").glob("*/*.png"):
            assert get(f"/media/{image.parent.name}/{image.name}") == image.read_bytes()

        assert b'href="/account"' in submit("/login/", Username="river", Password="LocalMember!123")
        submit("/forgotten-password/", Email="river@example.test")
        with urllib.request.urlopen(inbox + "/api/v1/messages", timeout=10) as response:
            assert json.load(response)["total"] == 1
        before = versions()

    with running_site(local, env=env):
        assert versions() == before
        assert b"Sky Reed" in get("/")
        assert len(json.loads(get("/api/directory/search"))) == 3

    with tempfile.TemporaryDirectory() as deployment:
        check_deployment(Path(deployment))
