#!/usr/bin/env python3
"""Minimal GitHub Pages-like static server for local URL checks."""
from __future__ import annotations

import argparse
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlparse


class PagesHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path: str) -> str:
        parsed = urlparse(path)
        raw = unquote(parsed.path)
        rel = raw.lstrip("/")
        # Wayback stored one path with backslashes. Staging cannot keep that
        # filename, so resolve it to the real Galena page.
        if "\\" in rel:
            rel = rel.replace("\\", "/").lstrip("./")
        root = self.directory
        candidates = []
        if rel == "" or raw.endswith("/"):
            candidates.append(os.path.join(root, rel, "index.html"))
        else:
            candidates.extend(
                [
                    os.path.join(root, rel),
                    os.path.join(root, rel + ".html"),
                    os.path.join(root, rel, "index.html"),
                ]
            )
        for candidate in candidates:
            if os.path.isfile(candidate):
                return candidate
        return os.path.join(root, rel)

    def log_message(self, format: str, *args) -> None:
        return


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--root", default=".")
    args = parser.parse_args()
    os.chdir(args.root)
    server = ThreadingHTTPServer(("127.0.0.1", args.port), PagesHandler)
    print(f"serving {os.path.abspath(args.root)} on http://127.0.0.1:{args.port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
