#!/usr/bin/env python3
"""
Pecah target dapil 2029 (field.dapil_target) menjadi target per TPS.

Input : data/tps_master.csv  — kolom: tps_id, dapil_code, dpt, baseline_votes
        (baseline_votes = suara PPP 2024 di TPS itu; boleh 0 jika belum ada)
Output: stdout (dry-run) berisi SQL INSERT ... ON CONFLICT untuk field.tps_target,
        atau --write-sql docs/TPS_TARGET_INSERT.sql

Aturan alokasi:
  - Target dapil (election_id=2) dibagi ke TPS secara proporsional terhadap DPT.
  - Dibatalkan rounding error: sisa suara dialokasikan ke TPS dengan DPT terbesar
    di dapil tersebut.
  - JTRI8/JTM10 (lintas wilayah) dilewati: pecah setelah data TPS Jombang masuk.
  - baseline_votes & notes diisi per TPS untuk pelacakan 2024→2029.

Contoh tps_master.csv:
  tps_id,dapil_code,dpt,baseline_votes
  910001,MJ4,410,142
  910002,MJ4,380,110
"""
import argparse
import csv
import json
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--master", default=str(ROOT / "data/tps_master.csv"))
    ap.add_argument("--targets", default=str(ROOT / "data/targets_2029.json"))
    ap.add_argument("--write-sql", default=None, help="tulis SQL ke file alih-alih stdout")
    args = ap.parse_args()

    targets = {r["code"]: r for r in json.loads(Path(args.targets).read_text())["dapil"]}
    rows = list(csv.DictReader(Path(args.master).open()))
    per_dapil = defaultdict(list)
    for r in rows:
        code = r["dapil_code"].strip().upper()
        if code not in targets:
            print(f"-- SKIP: dapil tidak dikenal: {code} (tps {r.get('tps_id')})", file=sys.stderr)
            continue
        if targets[code]["body_level"] != "dprd_kabkota":
            print(f"-- SKIP {code}: lintas wilayah, pecah setelah data Jombang masuk", file=sys.stderr)
            continue
        r["dpt"] = int(r["dpt"])
        r["baseline_votes"] = int(r.get("baseline_votes") or 0)
        per_dapil[code].append(r)

    sql = [
        "-- Alokasi target per TPS (field.tps_target, election_id=2)",
        "-- Dihasilkan oleh scripts/allocate_tps_targets.py — jangan diedit manual.",
    ]
    total_rows = 0
    for code, tps_list in sorted(per_dapil.items()):
        target = targets[code]["target_votes_2029"]
        total_dpt = sum(r["dpt"] for r in tps_list)
        if total_dpt <= 0:
            print(f"-- SKIP {code}: DPT total 0", file=sys.stderr)
            continue
        alloc = []
        acc = 0
        for r in tps_list:
            raw = target * r["dpt"] / total_dpt
            alloc.append([r, int(raw)])  # floor
            acc += int(raw)
        remainder = target - acc
        for r, _ in sorted(alloc, key=lambda x: -x[0]["dpt"])[:remainder]:
            r.setdefault("extra", 0)
            r["extra"] = 1
        values = []
        for r, base in alloc:
            t = base + (1 if r.get("extra") else 0)
            note = f"Alokasi Sainte-Lague {code}; baseline 2024 {r['baseline_votes']}; DPT riil"
            values.append(f"(2,{r['tps_id']},{t},{r['baseline_votes']},'{note}')")
            total_rows += 1
        sql.append(f"-- {code}: target {target} suara ke {len(values)} TPS (DPT {total_dpt})")
        sql.append(
            "INSERT INTO field.tps_target (election_id, tps_id, target_votes, baseline_votes, notes) VALUES\n  "
            + ",\n  ".join(values)
            + "\nON CONFLICT (election_id, tps_id) DO UPDATE SET target_votes=EXCLUDED.target_votes, baseline_votes=EXCLUDED.baseline_votes, notes=EXCLUDED.notes;"
        )
    if args.write_sql:
        Path(args.write_sql).write_text("\n\n".join(sql) + "\n")
        print(f"Menulis {total_rows} alokasi ke {args.write_sql}")
    else:
        print("\n\n".join(sql))
        print(f"\n-- total {total_rows} baris", file=sys.stderr)


if __name__ == "__main__":
    main()
