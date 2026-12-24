"""Exercise the Local launch profile on an empty checkout with Compose running."""

import html
import http.cookiejar
import json
import os
from pathlib import Path
import re
import sqlite3
import subprocess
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
def running_site():
    process = subprocess.Popen(
        ["dotnet", "run", "--no-build", "--project", "SgfDevs", "--launch-profile", "Local"],
        env={**os.environ, "CI": "true"},
    )
    try:
        deadline = time.monotonic() + 120
        while process.poll() is None and time.monotonic() < deadline:
            try:
                get("/health/ready")
                break
            except urllib.error.URLError:
                time.sleep(1)
        else:
            raise RuntimeError("Local site did not become ready")
        yield
    finally:
        if process.poll() is None:
            process.terminate()
            process.wait(timeout=30)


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

    with running_site():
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

    with running_site():
        assert versions() == before
        assert b"Sky Reed" in get("/")
        assert len(json.loads(get("/api/directory/search"))) == 3
