#!/usr/bin/env python3
"""Build sitemap.xml from the nine indexable canonical pages."""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITEMAP = ROOT / "sitemap.xml"
SKIP_DIRS = {".git", ".playwright-mcp", "_framework", "_content", "docs", "scripts"}
EXPECTED_URLS = [
    "https://melonbark.com/",
    "https://melonbark.com/consulting",
    "https://melonbark.com/contact",
    "https://melonbark.com/cookie-policy/cookies",
    "https://melonbark.com/privacy-policy/privacy.html",
    "https://melonbark.com/products/submail",
    "https://melonbark.com/products/truth-toggle",
    "https://melonbark.com/terms-of-use/terms",
    "https://melonbark.com/web-design/galena-ohio",
]
ROBOTS_RE = re.compile(r"<meta\s+[^>]*name=[\"']robots[\"'][^>]*>", re.I)
CANONICAL_RE = re.compile(r"<link\s+[^>]*rel=[\"']canonical[\"'][^>]*>", re.I)
REFRESH_RE = re.compile(r"<meta\s+[^>]*http-equiv=[\"']refresh[\"'][^>]*>", re.I)
HREF_RE = re.compile(r"""href=["']([^"']+)["']""", re.I)
CONTENT_RE = re.compile(r"""content=["']([^"']+)["']""", re.I)
LOC_RE = re.compile(r"<loc>(.*?)</loc>")


def robots_tag(html: str) -> str | None:
    match = ROBOTS_RE.search(html)
    return match.group(0) if match else None


def canonical_url(html: str) -> str | None:
    match = CANONICAL_RE.search(html)
    if not match:
        return None
    href = HREF_RE.search(match.group(0))
    return href.group(1) if href else None


def is_noindex(tag: str | None) -> bool:
    if not tag:
        return False
    content = CONTENT_RE.search(tag)
    value = content.group(1).lower() if content else tag.lower()
    return "noindex" in value


def is_redirect(html: str) -> bool:
    return REFRESH_RE.search(html) is not None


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


def html_pages() -> list[tuple[Path, str]]:
    pages: list[tuple[Path, str]] = []
    for path in sorted(ROOT.rglob("*.html")):
        if any(part in SKIP_DIRS for part in path.parts):
            continue
        pages.append((path, path.read_text(encoding="utf-8")))
    return pages


def page_for_url(url: str) -> tuple[Path, str] | None:
    matches = []
    for path, html in html_pages():
        if canonical_url(html) == url and not is_redirect(html):
            matches.append((path, html))
    if len(matches) == 1:
        return matches[0]
    return None


def public_pages() -> list[tuple[str, str]]:
    pages: list[tuple[str, str]] = []
    seen: dict[str, str] = {}
    for path, html in html_pages():
        tag = robots_tag(html)
        if is_noindex(tag) or is_redirect(html):
            continue
        url = canonical_url(html)
        if not url or not url.startswith("https://melonbark.com/"):
            continue
        if "space-stream" in url or "space stream" in html.lower():
            continue
        rel = path.relative_to(ROOT).as_posix()
        if url in seen:
            raise SystemExit(f"duplicate sitemap URL {url} from {seen[url]} and {rel}")
        seen[url] = rel
        pages.append((url, lastmod_for(path)))
    pages.sort(key=lambda item: (item[0] != "https://melonbark.com/", item[0]))
    urls = [url for url, _ in pages]
    if urls != EXPECTED_URLS:
        raise SystemExit(
            "sitemap URLs must be exactly the nine canonical pages:\n"
            + "\n".join(f"  expected {url}" for url in EXPECTED_URLS)
            + "\n"
            + "\n".join(f"  got {url}" for url in urls)
        )
    return pages


def sitemap_problems(text: str) -> list[str]:
    problems: list[str] = []
    locs = LOC_RE.findall(text)
    if len(locs) != len(set(locs)):
        dupes = sorted({loc for loc in locs if locs.count(loc) > 1})
        problems.append("duplicate sitemap URLs: " + ", ".join(dupes))
    if locs != EXPECTED_URLS:
        problems.append("sitemap.xml must list exactly the nine canonical URLs")
    for loc in locs:
        found = page_for_url(loc)
        if found is None:
            problems.append(f"{loc} is not a unique indexable page")
            continue
        path, html = found
        rel = path.relative_to(ROOT).as_posix()
        if is_noindex(robots_tag(html)):
            problems.append(f"{loc} is noindex ({rel})")
        if is_redirect(html):
            problems.append(f"{loc} is a redirect stub ({rel})")
        if loc.endswith(".html") and loc != "https://melonbark.com/privacy-policy/privacy.html":
            problems.append(f"{loc} is an .html duplicate")
    return problems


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
    parser.add_argument("--check", action="store_true", help="Fail if sitemap.xml is stale, duplicated, or lists a noindex or redirect page.")
    args = parser.parse_args()
    rendered = render(public_pages())
    generated_problems = sitemap_problems(rendered)
    if generated_problems:
        print("generated sitemap failed validation:")
        for problem in generated_problems:
            print(f"  {problem}")
        return 1
    if args.check:
        current = SITEMAP.read_text(encoding="utf-8") if SITEMAP.exists() else ""
        problems = sitemap_problems(current)
        if current != rendered:
            problems.append("sitemap.xml is out of date. Run python3 scripts/build_sitemap.py")
        if problems:
            for problem in problems:
                print(problem)
            return 1
        print("sitemap.xml matches scripts/build_sitemap.py")
        return 0
    SITEMAP.write_text(rendered, encoding="utf-8")
    print(f"wrote {SITEMAP.relative_to(ROOT)} ({rendered.count('<url>')} URLs)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
