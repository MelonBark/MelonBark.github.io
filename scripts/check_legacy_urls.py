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


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="http://127.0.0.1:4173")
    args = parser.parse_args()
    inventory = json.loads(INVENTORY.read_text())
    failures = []
    print(f"Checking {len(inventory)} paths against {args.base}")
    for item in inventory:
        path = item["path"]
        status, detail = check(args.base, path)
        flag = "OK"
        if status != 200:
            flag = "FAIL"
            failures.append((path, status, detail))
        elif path in NO_REDIRECT and status in {301, 302, 303, 307, 308}:
            flag = "FAIL"
            failures.append((path, status, "redirect not allowed"))
        print(f"{flag:4} {status:3} {path}")
    if failures:
        print(f"\n{len(failures)} path(s) failed:")
        for path, status, detail in failures:
            print(f"  {status} {path} ({detail})")
        return 1
    print(f"\nAll {len(inventory)} paths returned HTTP 200.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
