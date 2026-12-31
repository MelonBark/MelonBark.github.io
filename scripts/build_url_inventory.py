#!/usr/bin/env python3
"""Build the legacy URL inventory from repo files, sitemap, links, and Wayback."""
from __future__ import annotations

import json
import os
from pathlib import Path
from urllib.parse import unquote, urlparse
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "url-inventory.json"

# Snapshot of public files on main before the redesign, plus later additions
# that external listings already used.
ORIGINAL_REPO_PATHS = []


def add(paths: dict, path: str, source: str) -> None:
    path = path.split("#", 1)[0].split("?", 1)[0]
    if not path.startswith("/"):
        path = "/" + path
    paths.setdefault(path, set()).add(source)


def main() -> None:
    paths: dict[str, set[str]] = {}

    # Current files in this branch, excluding git and local tooling.
    skip_dirs = {".git", ".playwright-mcp", ".preview-before"}
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in skip_dirs]
        for name in filenames:
            rel = Path(dirpath, name).relative_to(ROOT).as_posix()
            if rel.startswith("docs/") or rel.startswith("scripts/") or rel.startswith(".github/"):
                continue
            add(paths, "/" + rel, "repo-file")
            if rel.endswith(".html"):
                pretty = "/" + rel[: -len(".html")]
                if pretty.endswith("/index"):
                    pretty = pretty[: -len("index")]
                    if not pretty.endswith("/"):
                        pretty += "/"
                add(paths, pretty if pretty != "/index" else "/", "pretty-url")

    sitemap = ET.parse(ROOT / "sitemap.xml")
    ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    for loc in sitemap.findall(".//sm:loc", ns):
        add(paths, urlparse(loc.text).path or "/", "sitemap")

    # Internal links from HTML, including every header nav and footer link.
    for html in ROOT.rglob("*.html"):
        if any(part in skip_dirs for part in html.parts):
            continue
        text = html.read_text(errors="ignore")
        for token in text.split('href="')[1:]:
            href = token.split('"', 1)[0]
            if href.startswith("/") and not href.startswith("//"):
                add(paths, href.split("#", 1)[0], "internal-link")
        for block_name, source in (("site-nav", "nav-link"), ("footer-links", "footer-link")):
            marker = f'class="{block_name}"' if block_name == "site-nav" else f'class="{block_name}"'
            if block_name == "site-nav":
                marker = 'id="site-nav"'
            start = text.find(marker)
            if start < 0:
                continue
            end = text.find("</nav>", start) if block_name == "site-nav" else text.find("</div>", start)
            chunk = text[start:end]
            for token in chunk.split('href="')[1:]:
                href = token.split('"', 1)[0]
                if href.startswith("/") and not href.startswith("//"):
                    add(paths, href.split("#", 1)[0], source)

    wayback = ROOT / "docs" / "wayback-cdx.json"
    if wayback.exists():
        data = json.loads(wayback.read_text())
        for row in data[1:]:
            parsed = urlparse(row[0])
            add(paths, unquote(parsed.path) or "/", "wayback")

    extras = [
        "/privacy-policy/privacy.html",
        "/terms-of-use/terms.html",
        "/cookie-policy/cookies.html",
        "/web-design/galena-ohio.html",
        "/products/submail.html",
        "/products/effimail.html",
        "/counter",
        "/fetchdata",
        "/index.html",
        "/404.html",
    ]
    for path in extras:
        add(paths, path, "store-or-legacy")

    inventory = [
        {"path": path, "sources": sorted(sources)}
        for path, sources in sorted(paths.items())
    ]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(inventory, indent=2) + "\n")
    print(f"wrote {OUT} ({len(inventory)} paths)")


if __name__ == "__main__":
    main()
