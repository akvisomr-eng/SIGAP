#!/usr/bin/env python3
"""Target PPP 2029 untuk DPRD Provinsi Jawa Timur (Sainte-Lague).
Input: data/jatim/dprd_provinsi_2024.json
Output: data/targets_dprd_provinsi_2029.json + docs/TARGET_DPRD_PROVINSI_2029.md + stdout SQL"""
import json, sys
from pathlib import Path

SRC = json.loads(Path("data/jatim/dprd_provinsi_2024.json").read_text())
GROWTH, MARGIN = 0.05, 0.12
# Target kursi 2029 provinsi (fokus kemenangan PPP):
# Basis 2024 resmi: 4 kursi. Per dapil: PPP peroleh kursi di JTM3 & JTM4?
# Hitung Sainte-Lague untuk verifikasi; target = pertahankan + rebut termurah.
TARGET = {f"JTM{i}": 1 for i in range(1, 15)}  # minimal 1 kursi per dapil terpilih dinilai dari Sainte-Lague
# Dapil prioritas: pertahankan yang dimenangkan 2024 + rebut area terkuat lainnya.

def sainte_lague(votes, seats):
    won = {p: 0 for p in votes}
    for _ in range(seats):
        best_p, best_q = None, -1
        for p, v in votes.items():
            q = v / (2 * won[p] + 1)
            if q > best_q:
                best_q, best_p = q, p
        won[best_p] += 1
    return won

def min_votes(votes, seats, want, party="PPP"):
    won = sainte_lague(votes, seats)
    if won.get(party, 0) >= want:
        return votes.get(party, 0)
    lo, hi = 0, int(votes.get(party, 0) * 4) + 500000
    while True:
        trial = dict(votes); trial[party] = hi
        if sainte_lague(trial, seats).get(party, 0) >= want: break
        hi = int(hi * 1.4) + 10000
    while lo < hi:
        mid = (lo + hi) // 2
        trial = dict(votes); trial[party] = mid
        if sainte_lague(trial, seats).get(party, 0) >= want: hi = mid
        else: lo = mid + 1
    return lo

results = []
for d in SRC["dapil"]:
    code = d["code"]; seats = d["seats"]; votes = d["votes"]
    won = sainte_lague(votes, seats)
    ppp24 = votes["PPP"]
    ppp_seats24 = won.get("PPP", 0)
    v29 = {p: round(v * (1 + GROWTH)) for p, v in votes.items()}
    total29 = round(d["total_valid"] * (1 + GROWTH))
    # minimal 1 kursi di SETIAP dapil -> hitung dulu, lalu tentukan target final
    mv1 = min_votes(v29, seats, 1)
    results.append({"code": code, "seats": seats, "total_valid_2024": d["total_valid"],
        "total_valid_2029_est": total29, "ppp_votes_2024": ppp24,
        "ppp_share_2024_pct": round(ppp24 / d["total_valid"] * 100, 2),
        "ppp_seats_2024_computed": ppp_seats24,
        "min_votes_1st_2029": mv1,
        "sainte_lague_seats_2024": won, "votes_2024": votes})

total_ppp24 = sum(r["ppp_votes_2024"] for r in results)
total_computed = sum(r["ppp_seats_2024_computed"] for r in results)
print("PPP 2024 provinsi: total", f"{total_ppp24:,}", "kursi (Sainte-Lague recompute):", total_computed)
for r in results:
    print(f"{r['code']:6} kursi {r['seats']:2}  PPP {r['ppp_votes_2024']:>7,} ({r['ppp_share_2024_pct']:>5.2f}%)  SL kursi 2024: {r['ppp_seats_2024_computed']}  min1st2029: {r['min_votes_1st_2029']:,}")
