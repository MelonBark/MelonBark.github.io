#!/usr/bin/env python3
"""Request every inventoried path and fail on 404 or other non-200 responses."""
from __future__ import annotations

import argparse
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
INVENTORY = ROOT / "docs" / "url-inventory.json"

# Policy paths that store listings already use. These must be 200 with no redirect.
NO_REDIRECT = {
    "/privacy-policy/privacy",
    "/privacy-policy/privacy.html",
    "/terms-of-use/terms",
    "/terms-of-use/terms.html",
    "/cookie-policy/cookies",
    "/cookie-policy/cookies.html",
}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def encode_path(path: str) -> str:
    # Keep slashes, encode the rest so odd Wayback paths survive.
    return quote(path, safe="/:@")


def check(base: str, path: str) -> tuple[int, str]:
    url = base.rstrip("/") + encode_path(path)
    req = urllib.request.Request(url, method="GET")
    opener = urllib.request.build_opener(NoRedirect)
    try:
        with opener.open(req, timeout=20) as resp:
            body = resp.read(200)
            return resp.status, body[:80].decode("utf-8", "replace")
    except urllib.error.HTTPError as err:
        return err.code, str(err.reason)
    except Exception as err:  # noqa: BLE001
        return 0, str(err)


def nav_footer_paths() -> list[str]:
    found: set[str] = set()
    skip = {".git", ".playwright-mcp", ".preview-before", "_framework", "_content"}
    for html in ROOT.rglob("*.html"):
        if any(part in skip for part in html.parts):
            continue
        text = html.read_text(errors="ignore")
        for marker, closer in (('id="site-nav"', "</nav>"), ('class="footer-links"', "</div>")):
            start = text.find(marker)
            if start < 0:
                continue
            end = text.find(closer, start)
            chunk = text[start:end]
            for token in chunk.split('href="')[1:]:
                href = token.split('"', 1)[0]
                if href.startswith("/") and not href.startswith("//"):
                    found.add(href.split("#", 1)[0].split("?", 1)[0])
    return sorted(found)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="http://127.0.0.1:4173")
    parser.add_argument(
        "--nav-only",
        action="store_true",
        help="Check only header nav and footer links. Use this on a plain static server.",
    )
    args = parser.parse_args()
    failures = []
    if args.nav_only:
        paths = nav_footer_paths()
        print(f"Checking {len(paths)} nav and footer links against {args.base}")
        for path in paths:
            status, detail = check(args.base, path)
            flag = "OK" if status == 200 else "FAIL"
            if status != 200:
                failures.append((path, status, detail))
            print(f"{flag:4} {status:3} {path}")
        if failures:
            print(f"\n{len(failures)} nav or footer link(s) failed:")
            for path, status, detail in failures:
                print(f"  {status} {path} ({detail})")
            return 1
        print(f"\nAll {len(paths)} nav and footer links returned HTTP 200.")
        return 0

    inventory = json.loads(INVENTORY.read_text())
    print(f"Checking {len(inventory)} paths against {args.base}")
    for item in inventory:
        path = item["path"].split("?", 1)[0]
        status, detail = check(args.base, path)
        flag = "OK"
        if status != 200:
            flag = "FAIL"
            failures.append((path, status, detail))
        elif path in NO_REDIRECT and status in {301, 302, 303, 307, 308}:
            flag = "FAIL"
            failures.append((path, status, "redirect not allowed"))
        print(f"{flag:4} {status:3} {path}")
    nav_paths = nav_footer_paths()
    print(f"\nChecking {len(nav_paths)} nav and footer links against {args.base}")
    for path in nav_paths:
        status, detail = check(args.base, path)
        flag = "OK" if status == 200 else "FAIL"
        if status != 200:
            failures.append((path, status, detail))
        print(f"{flag:4} {status:3} {path}")
    if failures:
        print(f"\n{len(failures)} path(s) failed:")
        for path, status, detail in failures:
            print(f"  {status} {path} ({detail})")
        return 1
    print(f"\nAll {len(inventory)} paths and {len(nav_paths)} nav and footer links returned HTTP 200.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
