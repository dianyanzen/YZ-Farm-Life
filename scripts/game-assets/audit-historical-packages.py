#!/usr/bin/env python3
"""Read-only historical package audit; run at the repository root with Python 3."""
import hashlib
import json
import re
import sqlite3
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

PACKS = ("aset", "bandung-151", "explore-bandung", "atlas-bandung")
BASE = Path("game-assets/yz-farm-life")


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []

    def handle_starttag(self, tag, attrs):
        self.refs.extend(v for k, v in attrs if k in ("src", "href", "poster") and v)


def audit(root):
    root = Path(root).resolve()
    tracked = set(subprocess.check_output(["git", "ls-files", "-z"], cwd=root).decode().split("\0"))
    report = {"scope": "static read-only; dynamic HTML/CSS/JS references and visual QA not covered", "packages": {}}
    for name in PACKS:
        prefix = BASE / name
        files = sorted(p for p in tracked if p.startswith(prefix.as_posix() + "/"))
        out = {"tracked_files": len(files), "issues": [], "references_checked": 0, "sqlite": {}}
        report["packages"][name] = out

        def issue(kind, path, detail):
            out["issues"].append({"kind": kind, "path": str(path), "detail": str(detail)})

        def check_ref(source, target, relative_to):
            if not isinstance(target, str) or not target.strip():
                return None
            try:
                u = urlsplit(target)
                if u.scheme or u.netloc or not u.path:
                    return None
                if u.path.startswith("/"):
                    issue("absolute_reference_unresolved", source, target)
                    return None
                resolved = (relative_to / unquote(u.path)).resolve()
                if not resolved.is_relative_to(root):
                    issue("outside_repository", source, target)
                    return None
                out["references_checked"] += 1
                rel = resolved.relative_to(root).as_posix()
                if rel not in tracked or not resolved.is_file():
                    issue("missing_tracked_reference", source, target)
                    return None
                return resolved
            except (ValueError, OSError) as exc:
                issue("reference_error", source, exc)
                return None

        for rel in files:
            file = root / rel
            try:
                if not file.is_file():
                    issue("missing_checkout_file", rel, "tracked path absent")
                    continue
                if file.suffix.lower() == ".html":
                    parser = Links()
                    parser.feed(file.read_text(encoding="utf-8-sig"))
                    for link in parser.refs:
                        check_ref(rel, link, file.parent)
                elif file.suffix.lower() in (".tmj", ".tsj"):
                    def walk(node):
                        if isinstance(node, dict):
                            for k, v in node.items():
                                if k in ("source", "image", "template") and isinstance(v, str):
                                    check_ref(rel, v, file.parent)
                                else:
                                    walk(v)
                        elif isinstance(node, list):
                            for child in node:
                                walk(child)
                    walk(json.loads(file.read_text(encoding="utf-8-sig")))
                elif file.suffix.lower() == ".sqlite":
                    db = {"tables": {}, "asset_rows": 0, "hashes_checked": 0}
                    out["sqlite"][rel] = db
                    with sqlite3.connect(file.as_uri() + "?mode=ro&immutable=1", uri=True) as conn:
                        conn.execute("PRAGMA query_only=ON")
                        db["integrity"] = [r[0] for r in conn.execute("PRAGMA integrity_check")]
                        db["foreign_key_violations"] = len(list(conn.execute("PRAGMA foreign_key_check")))
                        if db["integrity"] != ["ok"] or db["foreign_key_violations"]:
                            issue("sqlite_integrity_or_fk", rel, "inspect SQLite report")
                        for (table,) in conn.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"):
                            quoted = '"' + table.replace('"', '""') + '"'
                            db["tables"][table] = conn.execute("SELECT COUNT(*) FROM " + quoted).fetchone()[0]
                        columns = {r[1] for r in conn.execute("PRAGMA table_info(aset_berkas)")}
                        if not {"path", "sha256", "ukuran"} <= columns:
                            issue("sqlite_asset_schema_unverified", rel, "expected aset_berkas(path,sha256,ukuran)")
                        else:
                            for target, sha, size in conn.execute("SELECT path,sha256,ukuran FROM aset_berkas"):
                                db["asset_rows"] += 1
                                found = check_ref(rel, target, file.parent)
                                if found is None:
                                    continue
                                data = found.read_bytes()
                                if isinstance(size, int) and len(data) != size:
                                    issue("sqlite_size_mismatch", rel, target)
                                if isinstance(sha, str) and re.fullmatch(r"[0-9a-fA-F]{64}", sha):
                                    db["hashes_checked"] += 1
                                    if hashlib.sha256(data).hexdigest() != sha.lower():
                                        issue("sqlite_hash_mismatch", rel, target)
                                else:
                                    issue("sqlite_hash_unverified", rel, target)
            except (OSError, ValueError, sqlite3.Error) as exc:
                issue("read_error", rel, exc)
    return report


if __name__ == "__main__":
    print(json.dumps(audit(Path.cwd()), ensure_ascii=False, indent=2))
