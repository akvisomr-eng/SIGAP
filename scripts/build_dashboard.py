#!/usr/bin/env python3
"""Bangun web/index.html dari web/template.html + data targets (DPR RI, DPRD Provinsi, Kab/Kota)."""
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
kab = json.loads((root / "data/targets_kabkota_2029.json").read_text())
prov = json.loads((root / "data/targets_dprd_provinsi_2029.json").read_text())
dpri = json.loads((root / "data/targets_dpr_ri_2029.json").read_text())
tpl = (root / "web/template.html").read_text()
tpl = tpl.replace("/*__KABKOTA__*/null", json.dumps(kab, ensure_ascii=False))
tpl = tpl.replace("/*__PROV__*/null", json.dumps(prov, ensure_ascii=False))
tpl = tpl.replace("/*__DPRI__*/null", json.dumps(dpri, ensure_ascii=False))
assert "/*__" not in tpl, "unreplaced marker in template"
(root / "web/index.html").write_text(tpl)
print(f"web/index.html written ({len(tpl)} bytes)")
