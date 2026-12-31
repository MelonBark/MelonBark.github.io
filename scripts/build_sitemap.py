#!/usr/bin/env python3
"""Build sitemap.xml from public HTML pages and their git last-modified dates."""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITEMAP = ROOT / "sitemap.xml"
SKIP_DIRS = {".git", ".playwright-mcp", "_framework", "_content", "docs", "scripts"}
ROBOTS_RE = re.compile(r"<meta\s+[^>]*name=[\"']robots[\"'][^>]*>", re.I)
CANONICAL_RE = re.compile(r"<link\s+[^>]*rel=[\"']canonical[\"'][^>]*>", re.I)
HREF_RE = re.compile(r"""href=["']([^"']+)["']""", re.I)
CONTENT_RE = re.compile(r"""content=["']([^"']+)["']""", re.I)


def robots_tag(html: str) -> str | None:
    match = ROBOTS_RE.search(html)
    return match.group(0) if match else None


def canonical_url(html: str) -> str | None:
    match = CANONICAL_RE.search(html)
    if not match:
        return None
    href = HREF_RE.search(match.group(0))
    return href.group(1) if href else None


def is_staging_noindex(tag: str) -> bool:
    return "data-staging" in tag.lower()


def is_noindex(tag: str | None) -> bool:
    if not tag:
        return False
    content = CONTENT_RE.search(tag)
    value = content.group(1).lower() if content else tag.lower()
    return "noindex" in value


def lastmod_for(path: Path) -> str:
    rel = path.relative_to(ROOT).as_posix()
    result = subprocess.run(
        ["git", "log", "-1", "--format=%cs", "--", rel],
        cwd=ROOT,
        check=True,
        capture_output=True,
        text=True,
    )
    date = result.stdout.strip()
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
        raise SystemExit(f"no git lastmod for {rel}")
    return date


def public_pages() -> list[tuple[str, str]]:
    pages: list[tuple[str, str]] = []
    for path in sorted(ROOT.rglob("*.html")):
        if any(part in SKIP_DIRS for part in path.parts):
            continue
        html = path.read_text(encoding="utf-8")
        tag = robots_tag(html)
        if is_noindex(tag) and not (tag and is_staging_noindex(tag)):
            continue
        url = canonical_url(html)
        if not url or not url.startswith("https://melonbark.com/"):
            continue
        if "space-stream" in url or "space stream" in html.lower():
            continue
        pages.append((url, lastmod_for(path)))
    pages.sort(key=lambda item: (item[0] != "https://melonbark.com/", item[0]))
    return pages


def render(pages: list[tuple[str, str]]) -> str:
    lines = [
        '<?xml version="1.0" encoding="utf-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for url, lastmod in pages:
        lines.append(f"  <url><loc>{url}</loc><lastmod>{lastmod}</lastmod></url>")
    lines.append("</urlset>")
    lines.append("")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true", help="Fail if sitemap.xml does not match the generated output.")
    args = parser.parse_args()
    rendered = render(public_pages())
    if args.check:
        current = SITEMAP.read_text(encoding="utf-8") if SITEMAP.exists() else ""
        if current != rendered:
            print("sitemap.xml is out of date. Run python3 scripts/build_sitemap.py")
            return 1
        print("sitemap.xml matches scripts/build_sitemap.py")
        return 0
    SITEMAP.write_text(rendered, encoding="utf-8")
    print(f"wrote {SITEMAP.relative_to(ROOT)} ({rendered.count('<url>')} URLs)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
