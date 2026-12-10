#!/usr/bin/env python3
"""
SIGAP 2029 — Hitung target suara PPP per dapil dengan Sainte-Lague.

Sumber baseline: ref.party_result Pemilu 2024 (election_id=1) di Supabase SIGAP 2029.
Metode: Sainte-Lague (divisor 1,3,5,7,9,...) seperti UU Pemilu Indonesia.

Output:
  - data/targets_2029.json  (dipakai dashboard + import DB)
  - docs/TARGET_2029.md     (ringkasan manusia)
  - supabase/migrations/20261210000000_dapil_target.sql (DDL, diisi manual via execute_query juga)

Asumsi 2029:
  - Total suara sah tumbuh +5% (DPT naik) per dapil.
  - Suara partai lain tumbuh proporsional +5% (statis relatif).
  - Target PPP = suara minimal untuk kursi target + margin aman 12%.
  - Kursi target: rebut 1 kursi pertama di MJ4/KM1/KM2, pertahankan 1 kursi di
    MJ1/MJ2/MJ3/MJ5/KM3, kejar kursi ke-2 di MJ5/KM3 (stretch), rebut 1 kursi
    JTM10, dan kejar 1 kursi JTRI8 (DPR RI, butuh lolos PT nasional).
"""
import json
from pathlib import Path

# --- Data 2024 (dari Supabase, election_id=1) ---
# party_result per dapil: {abbreviation: votes}
DAPIL = {
    "MJ1": {"id": 1, "name": "Mojokerto 1", "body_level": "dprd_kabkota", "seats": 11, "total_valid": 149314,
            "votes": {"PKB": 24170, "Demokrat": 22762, "Golkar": 19794, "PKS": 16094, "NasDem": 15743,
                      "Gerindra": 15699, "PDIP": 9935, "PAN": 8963, "PPP": 8526, "Hanura": 2675,
                      "PSI": 1780, "Buruh": 1186, "Ummat": 688, "Gelora": 627, "Garuda": 198,
                      "Perindo": 195, "PBB": 161, "PKN": 118},
            "seats_won": {"PKB": 2, "Demokrat": 2, "Golkar": 1, "PKS": 1, "NasDem": 1, "Gerindra": 1,
                          "PDIP": 1, "PAN": 1, "PPP": 1}},
    "MJ2": {"id": 2, "name": "Mojokerto 2", "body_level": "dprd_kabkota", "seats": 8, "total_valid": 112758,
            "votes": {"NasDem": 22393, "PKB": 16268, "Golkar": 14135, "PDIP": 13569, "Gerindra": 12627,
                      "PPP": 10412, "Demokrat": 8512, "PKS": 6743, "PAN": 5810, "PSI": 620,
                      "Hanura": 449, "Gelora": 319, "Buruh": 274, "Ummat": 248, "Perindo": 106,
                      "PBB": 102, "Garuda": 97, "PKN": 74},
            "seats_won": {"NasDem": 2, "PKB": 1, "Golkar": 1, "PDIP": 1, "Gerindra": 1, "PPP": 1, "Demokrat": 1}},
    "MJ3": {"id": 3, "name": "Mojokerto 3", "body_level": "dprd_kabkota", "seats": 10, "total_valid": 138142,
            "votes": {"PKB": 25869, "NasDem": 18374, "Golkar": 15325, "Demokrat": 15249, "PDIP": 14272,
                      "Gerindra": 13562, "PPP": 8934, "PAN": 8032, "PKS": 7730, "Hanura": 6307,
                      "PSI": 2317, "Ummat": 712, "Gelora": 492, "Buruh": 425, "Perindo": 215,
                      "Garuda": 143, "PBB": 94, "PKN": 90},
            "seats_won": {"PKB": 2, "NasDem": 1, "Golkar": 1, "Demokrat": 1, "PDIP": 1, "Gerindra": 1,
                          "PPP": 1, "PAN": 1, "PKS": 1}},
    "MJ4": {"id": 4, "name": "Mojokerto 4", "body_level": "dprd_kabkota", "seats": 11, "total_valid": 160802,
            "votes": {"PKB": 34975, "NasDem": 34789, "PDIP": 20142, "Gerindra": 12590, "Golkar": 12280,
                      "PKS": 9273, "Perindo": 7706, "Demokrat": 6647, "PBB": 6364, "PPP": 5684,
                      "PAN": 5580, "Hanura": 1305, "PSI": 1074, "Gelora": 694, "Garuda": 691,
                      "Ummat": 513, "Buruh": 413, "PKN": 82},
            "seats_won": {"PKB": 3, "NasDem": 3, "PDIP": 1, "Gerindra": 1, "Golkar": 1, "PKS": 1, "Perindo": 1}},
    "MJ5": {"id": 5, "name": "Mojokerto 5", "body_level": "dprd_kabkota", "seats": 10, "total_valid": 141153,
            "votes": {"PKB": 23224, "PDIP": 20369, "NasDem": 19498, "PAN": 15547, "PPP": 13590,
                      "PKS": 13055, "Demokrat": 9197, "Golkar": 8165, "Hanura": 5956, "Gerindra": 5609,
                      "Perindo": 3842, "PSI": 856, "Gelora": 772, "Ummat": 570, "Buruh": 556,
                      "PBB": 168, "Garuda": 124, "PKN": 55},
            "seats_won": {"PKB": 2, "PDIP": 2, "NasDem": 1, "PAN": 1, "PPP": 1, "PKS": 1, "Demokrat": 1, "Golkar": 1}},
    "KM1": {"id": 6, "name": "Kota Mojokerto 1", "body_level": "dprd_kabkota", "seats": 11, "total_valid": 37508,
            "votes": {"PDIP": 10399, "PKB": 5442, "Golkar": 4550, "NasDem": 3386, "PKS": 2918,
                      "PAN": 2538, "Gerindra": 2364, "Demokrat": 2266, "PPP": 1139, "PSI": 906,
                      "Perindo": 841, "Ummat": 440, "Buruh": 85, "Hanura": 66, "PKN": 65,
                      "Gelora": 61, "Garuda": 27, "PBB": 15},
            "seats_won": {"PDIP": 3, "PKB": 2, "Golkar": 1, "NasDem": 1, "PKS": 1, "PAN": 1, "Gerindra": 1, "Demokrat": 1}},
    "KM2": {"id": 7, "name": "Kota Mojokerto 2", "body_level": "dprd_kabkota", "seats": 7, "total_valid": 23768,
            "votes": {"Golkar": 4294, "PKB": 3266, "Demokrat": 3220, "PDIP": 3106, "NasDem": 2870,
                      "PKS": 1999, "PAN": 1736, "Gerindra": 1557, "PSI": 639, "PPP": 364,
                      "Ummat": 300, "Gelora": 164, "Hanura": 89, "Perindo": 75, "Buruh": 39,
                      "Garuda": 29, "PBB": 12, "PKN": 9},
            "seats_won": {"Golkar": 1, "PKB": 1, "Demokrat": 1, "PDIP": 1, "NasDem": 1, "PKS": 1, "PAN": 1}},
    "KM3": {"id": 8, "name": "Kota Mojokerto 3", "body_level": "dprd_kabkota", "seats": 7, "total_valid": 26540,
            "votes": {"Demokrat": 4455, "NasDem": 4372, "PPP": 4182, "PKB": 3937, "PKS": 2387,
                      "Gerindra": 2057, "PDIP": 1550, "Golkar": 1508, "PAN": 1463, "PSI": 235,
                      "Perindo": 101, "Ummat": 91, "Gelora": 66, "Buruh": 51, "Garuda": 34,
                      "PKN": 21, "PBB": 16, "Hanura": 14},
            "seats_won": {"Demokrat": 1, "NasDem": 1, "PPP": 1, "PKB": 1, "PKS": 1, "Gerindra": 1, "PDIP": 1}},
    # JTRI8: data lengkap 18 partai (data/jatim/dpr_ri_2024.json). 2024 resmi: partai di bawah PT (termasuk PPP) dikecualikan.
    "JTRI8": {"id": 10, "name": "Jawa Timur VIII", "body_level": "dpr_ri", "seats": 10, "total_valid": 2633103,
             "votes": {"PKB": 522993, "Gerindra": 298012, "PDIP": 327921, "Golkar": 312571, "NasDem": 326578,
                       "Buruh": 12061, "Gelora": 13749, "PKS": 190067, "PKN": 4522, "Hanura": 22762,
                       "Garuda": 5625, "PAN": 178046, "PBB": 4126, "Demokrat": 183272, "PSI": 76788,
                       "Perindo": 30441, "PPP": 116554, "Ummat": 7015},
             "seats_won": {"PKB": 2, "PDIP": 2, "NasDem": 1, "Golkar": 1, "Gerindra": 1, "PKS": 1, "Demokrat": 1, "PAN": 1},
             "note": "Sumber KPU via Wikipedia (hasil 2024). 2024 resmi: partai di bawah PT 4% (termasuk PPP) tidak dialokasikan kursi. Kursi PPP 2024 hangus karena gagal PT nasional."},
    # JTM10: dari Wikipedia/KPU Jatim (18 partai)
    "JTM10": {"id": 9, "name": "Jawa Timur 10", "body_level": "dprd_provinsi", "seats": 8, "total_valid": 1469459,
              "votes": {"PKB": 277670, "Gerindra": 255755, "PDIP": 207216, "NasDem": 175445, "Demokrat": 147145,
                        "Golkar": 99817, "PAN": 82737, "PKS": 80817, "PPP": 69901, "PSI": 26646,
                        "Perindo": 10251, "Buruh": 7533, "Gelora": 7063, "Ummat": 6374, "Hanura": 5996,
                        "PBB": 4054, "Garuda": 3164, "PKN": 1875},
              "seats_won": {"PKB": 2, "Gerindra": 2, "NasDem": 1, "PDIP": 1, "Demokrat": 1, "Golkar": 1},
              "note": "Sumber: Wikipedia DPRD Jatim / Model D Hasil Provinsi Jatim. Wilayah: Kab. Mojokerto, Kab. Jombang, Kota Mojokerto."},
}

# Kursi target 2029 (ambisi pemenangan)
TARGET_SEATS = {
    "MJ1": 1, "MJ2": 1, "MJ3": 1, "MJ4": 1, "MJ5": 2,
    "KM1": 1, "KM2": 1, "KM3": 2, "JTRI8": 1, "JTM10": 1,
}
GROWTH = 0.05      # pertumbuhan total suara sah 2024->2029
MARGIN = 0.12      # margin aman di atas suara minimal

# Estimasi jumlah TPS per dapil (estimasi; TPS riil belum masuk DB).
# Sumber: Disway Mojokerto 20 Sep 2024 (Kab 845.926 pemilih / 1.618 TPS),
#         beritajatim.com 23 Nov 2024 (Kota 105.313 pemilih / 394 TPS, Pemilu 2024).
KAB_TOTAL_TPS = 1618
KOTA_TOTAL_TPS = 394
KAB_VALID_SUM = 149314 + 112758 + 138142 + 160802 + 141153   # 702.169
KOTA_VALID_SUM = 37508 + 23768 + 26540                       # 87.816

# Partai di bawah PT 4% nasional 2024 — untuk dapil dpr_ri kursi mereka (termasuk PPP) hangus di 2024.
PT_SUB_2024 = {"PPP", "PSI", "Buruh", "Gelora", "PKN", "Hanura", "Garuda", "PBB", "Perindo", "Ummat"}


def est_tps(code, total_valid):
    if code.startswith("MJ"):
        return round(total_valid / KAB_VALID_SUM * KAB_TOTAL_TPS)
    if code.startswith("KM"):
        return round(total_valid / KOTA_VALID_SUM * KOTA_TOTAL_TPS)
    return None  # JTRI8/JTM10 lintas kabupaten, tidak dipecah


def sainte_lague(votes: dict, seats: int):
    """Alokasi Sainte-Lague. Return (seats_won dict, quotients list terurut)."""
    won = {p: 0 for p in votes}
    quotients = []
    for _ in range(seats):
        best_p, best_q = None, -1
        for p, v in votes.items():
            q = v / (2 * won[p] + 1)
            if q > best_q:
                best_q, best_p = q, p
        won[best_p] += 1
        quotients.append((best_p, won[best_p], best_q))
    return won, quotients


def votes_needed_for_seats(votes: dict, seats: int, target_seats: int, party="PPP"):
    """Suara minimal PPP agar dapat >= target_seats (partai lain statis).

    Binary search: naikkan suara PPP sampai Sainte-Lague memberi target_seats.
    """
    base = votes.get(party, 0)
    if target_seats <= 0:
        return base
    # cek apakah sudah tercapai
    won, _ = sainte_lague(votes, seats)
    if won.get(party, 0) >= target_seats:
        return base
    lo, hi = base, base + max(200000, base * 3)
    # pastikan hi cukup
    for _ in range(60):
        trial = dict(votes)
        trial[party] = hi
        won, _ = sainte_lague(trial, seats)
        if won.get(party, 0) >= target_seats:
            break
        hi = int(hi * 1.5) + 1000
    while lo < hi:
        mid = (lo + hi) // 2
        trial = dict(votes)
        trial[party] = mid
        won, _ = sainte_lague(trial, seats)
        if won.get(party, 0) >= target_seats:
            hi = mid
        else:
            lo = mid + 1
    return lo


def main():
    results = []
    for code, d in DAPIL.items():
        votes = d["votes"]
        seats = d["seats"]
        ppp2024 = votes.get("PPP", 0)
        is_dpri = d["body_level"] == "dpr_ri"
        # 2024 resmi: untuk DPR RI, partai di bawah PT (termasuk PPP) tidak dialokasikan kursi
        alloc_votes_2024 = {p: v for p, v in votes.items() if p not in PT_SUB_2024} if is_dpri else votes
        won2024, quots = sainte_lague(alloc_votes_2024, seats)
        ppp_seats_2024 = won2024.get("PPP", 0)  # 0 untuk JTRI8 (PT gagal); dapil lain tidak terdampak
        # proyeksi 2029: semua suara tumbuh GROWTH
        votes29 = {p: round(v * (1 + GROWTH)) for p, v in votes.items()}
        # Skenario 2029 = PT lolos: PPP ikut dialokasikan; partai sub-PT lain tetap dikecualikan
        votes29_alloc = {p: v for p, v in votes29.items() if p not in PT_SUB_2024 or p == "PPP"} if is_dpri else votes29
        total29 = round(d["total_valid"] * (1 + GROWTH))
        target_seats = TARGET_SEATS[code]
        # suara minimal di skenario 2029 (partai lain tumbuh, PPP variabel)
        min_votes = votes_needed_for_seats(votes29_alloc, seats, target_seats)
        target_votes = round(min_votes * (1 + MARGIN))
        # suara minimal untuk mempertahankan kursi 2024 (jika target > kursi 2024, ini = min_votes)
        defend_min = votes_needed_for_seats(votes29_alloc, seats, ppp_seats_2024) if ppp_seats_2024 > 0 else 0
        gap = target_votes - ppp2024
        # kuotien PPP kursi berikutnya (2024)
        next_div = 2 * ppp_seats_2024 + 1
        next_quot = ppp2024 / next_div
        # partai penahan kursi terakhir (kuotien terendah yang dapat kursi)
        last_seat = quots[-1] if quots else None
        # peringkat PPP 2024
        rank = sorted(votes.items(), key=lambda x: -x[1])
        ppp_rank = [p for p, _ in rank].index("PPP") + 1
        share2024 = ppp2024 / d["total_valid"] * 100
        share_target = target_votes / total29 * 100
        # status
        if ppp_seats_2024 == 0 and target_seats >= 1:
            status = "REBUT"
        elif ppp_seats_2024 >= 1 and target_seats > ppp_seats_2024:
            status = "NAIK"
        elif ppp_seats_2024 >= 1 and gap <= ppp2024 * 0.08:
            status = "AMAN"
        elif ppp_seats_2024 >= 1:
            status = "PERTAHANKAN"
        else:
            status = "AMAN"
        results.append({
            "code": code, "id": d["id"], "name": d["name"], "body_level": d["body_level"],
            "seats": seats, "total_valid_2024": d["total_valid"], "total_valid_2029_est": total29,
            "ppp_votes_2024": ppp2024, "ppp_share_2024_pct": round(share2024, 2),
            "ppp_rank_2024": ppp_rank, "ppp_seats_2024": ppp_seats_2024,
            "target_seats_2029": target_seats,
            "min_votes_for_target_2029": min_votes,
            "target_votes_2029": target_votes,
            "target_share_2029_pct": round(share_target, 2),
            "gap_votes": gap,
            "defend_min_votes_2029": defend_min,
            "next_quotient_2024": round(next_quot, 1),
            "last_seat_2024": {"party": last_seat[0], "seat_no": last_seat[1], "quotient": round(last_seat[2], 1)} if last_seat else None,
            "status": status,
            "note": d.get("note", ""),
            "est_tps": est_tps(code, d["total_valid"]),
            "votes_2024": votes,
        })

    # urutan: DPRD kab/kota dulu, lalu provinsi, lalu DPR RI
    order = {"MJ1": 1, "MJ2": 2, "MJ3": 3, "MJ4": 4, "MJ5": 5, "KM1": 6, "KM2": 7, "KM3": 8, "JTM10": 9, "JTRI8": 10}
    results.sort(key=lambda r: order[r["code"]])

    out = {
        "generated": "2026-12-10",
        "method": "Sainte-Lague",
        "assumptions": {"growth_total_valid": GROWTH, "safety_margin": MARGIN},
        "dapil": results,
        "totals": {
            "ppp_votes_2024": sum(r["ppp_votes_2024"] for r in results),
            "ppp_seats_2024": sum(r["ppp_seats_2024"] for r in results),
            "target_votes_2029": sum(r["target_votes_2029"] for r in results),
            "target_seats_2029": sum(r["target_seats_2029"] for r in results),
            "gap_votes": sum(r["gap_votes"] for r in results),
        },
    }
    Path("data/targets_2029.json").write_text(json.dumps(out, indent=2, ensure_ascii=False))
    print(json.dumps(out["totals"], indent=2))
    for r in results:
        print(f"{r['code']:6} 2024: {r['ppp_votes_2024']:>7,} ({r['ppp_share_2024_pct']:>5.2f}%, {r['ppp_seats_2024']} kursi) -> "
              f"target 2029: {r['target_votes_2029']:>7,} ({r['target_share_2029_pct']:>5.2f}%, {r['target_seats_2029']} kursi) "
              f"gap {r['gap_votes']:+,} [{r['status']}]")

    # --- docs/TARGET_2029.md ---
    lines = []
    lines.append("# Target Pemenangan PPP 2029 — Mojokerto\n")
    lines.append("Metode Sainte-Lague. Asumsi: total suara sah +5%, margin aman +12%.\n")
    lines.append("| Dapil | Kursi | PPP 2024 | % | Kursi 2024 | Target 2029 | % target | Gap | Status |")
    lines.append("|---|---|---|---|---|---|---|---|---|")
    for r in results:
        lines.append(f"| {r['code']} {r['name']} | {r['seats']} | {r['ppp_votes_2024']:,} | {r['ppp_share_2024_pct']:.2f}% | {r['ppp_seats_2024']} | {r['target_votes_2029']:,} ({r['target_seats_2029']} kursi) | {r['target_share_2029_pct']:.2f}% | {r['gap_votes']:+,} | {r['status']} |")
    lines.append("")
    lines.append(f"Total: {out['totals']['ppp_votes_2024']:,} suara ({out['totals']['ppp_seats_2024']} kursi) → target {out['totals']['target_votes_2029']:,} suara ({out['totals']['target_seats_2029']} kursi), gap {out['totals']['gap_votes']:+,}.")
    lines.append("")
    lines.append("## Catatan per dapil")
    for r in results:
        lines.append(f"- **{r['code']}**: minimal {r['min_votes_for_target_2029']:,} suara untuk {r['target_seats_2029']} kursi (skenario 2029); kuotien kursi berikutnya 2024 = {r['next_quotient_2024']:,}; kursi terakhir 2024: {r['last_seat_2024']['party']} kuotien {r['last_seat_2024']['quotient']:,}. {r['note']}")
    Path("docs/TARGET_2029.md").write_text("\n".join(lines) + "\n")
    print("Wrote data/targets_2029.json + docs/TARGET_2029.md")


if __name__ == "__main__":
    main()
