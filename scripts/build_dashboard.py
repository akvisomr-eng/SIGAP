#!/usr/bin/env python3
"""Bangun web/index.html dari web/template.html + data/targets_2029.json."""
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
data = json.loads((root / "data/targets_2029.json").read_text())
tpl = (root / "web/template.html").read_text()
marker = "/*__DATA__*/null"
assert marker in tpl, "marker not found in template"
out = tpl.replace(marker, json.dumps(data, ensure_ascii=False))
(root / "web/index.html").write_text(out)
print(f"web/index.html written ({len(out)} bytes, {len(data['dapil'])} dapil)")
