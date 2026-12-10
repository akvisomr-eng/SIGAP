#!/usr/bin/env python3
"""Bangun data kab/kota se-Jawa Timur (Mojokerto + Jember + Bangkalan + Sampang + Pamekasan + Sumenep).

Sumber Sampang: KPU via Wikipedia, 'Dewan Perwakilan Rakyat Daerah Kabupaten Sampang'
(tabel Hasil pemilihan umum 2024; sumber SK KPU Kab. Sampang No. 587/2024, 20 Mar 2024),
akses 2026-12-10 — Sainte-Laguë recompute = 45 kursi = infobox resmi.
Jember & Bangkalan & Pamekasan & Sumenep: pola yang sama (lihat data/jatim/*_2024.json).
Mojokerto: diambil dari data/targets_2029.json (MJ*/KM* saja; JTM10/JTRI8 tetap di level masing-masing).

Output:
  - data/jatim/sampang_2024.json      (baseline 2024 per dapil, 18 partai)
  - data/jatim/pamekasan_2024.json    (baseline 2024 per dapil, 18 partai)
  - data/jatim/sumenep_2024.json      (baseline 2024 per dapil, 18 partai)
  - data/targets_kabkota_2029.json    (gabungan MJ*/KM*/JE*/BK*/SG*/PM*/SM*, dipakai dashboard tab kab/kota)
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GROWTH, MARGIN = 0.05, 0.12
PARTIES = ["PKB","Gerindra","PDIP","Golkar","NasDem","Buruh","Gelora","PKS","PKN","Hanura","Garuda","PAN","PBB","Demokrat","PSI","Perindo","PPP","Ummat"]
# code, wilayah, kursi, votes (18 partai, urutan PARTIES)
JEMBER = {
 "JE1": ("Ajung, Kaliwates, Sumbersari, Pakusari", 7, [29284,53663,29621,16004,12746,933,1389,13414,380,516,441,8678,302,12672,5445,3534,10263,1375,200660]),
 "JE2": ("Rambipuji, Panti, Sukorambi, Patrang, Arjasa", 7, [30213,25217,36719,18644,23946,464,1585,10315,149,675,447,10062,367,3256,2459,4196,10975,764,180453]),
 "JE3": ("Jelbuk, Kalisat, Ledokombo, Sukowono, Sumberjambe", 6, [32958,32870,24571,9795,15424,530,668,22084,96,455,246,3141,385,3877,2097,8639,14219,611,172666]),
 "JE4": ("Tempurejo, Mumbulsari, Mayang, Silo", 6, [31175,28706,20889,18110,12435,911,618,17467,55,755,212,8307,353,5148,2023,4559,13711,459,165893]),
 "JE5": ("Balung, Wuluhan, Ambulu, Jenggawah", 8, [42584,44289,28989,23312,17116,720,744,18918,155,1202,277,16488,578,11387,2996,3131,9166,1018,223070]),
 "JE6": ("Jombang, Kencong, Gumukmas, Puger", 7, [28651,25520,23396,21489,34001,480,910,12642,59,289,286,3673,270,1843,2037,5268,13933,892,175639]),
 "JE7": ("Sumberbaru, Umbulsari, Tanggul, Semboro, Bangsalsari", 9, [41260,50785,31784,19263,30493,539,1444,16400,552,510,551,11551,517,3849,2974,8827,22852,421,244572]),
}
JMBER_SEATS_INFOBOX = {"PKB": 8, "Gerindra": 10, "PDIP": 8, "Golkar": 6, "NasDem": 6, "PKS": 6, "PPP": 5, "PAN": 1}  # 50 kursi resmi
# Bangkalan: KPU via Wikipedia (SK KPU Kab. Bangkalan 869/2024, diubah 1477/2024). 2024 dapil (PKPU 6/2023).
BANGKALAN = {
 "BK1": ("Bangkalan, Socah, Arosbaya", 9, [25305,12655,28737,15415,5111,163,76,3395,140,8715,25,9751,116,8824,316,91,10709,244,129788]),
 "BK2": ("Geger, Klampis, Sepulu", 9, [24208,12642,25983,13869,14218,86,38,845,183,5857,17,11294,72,4233,50,22,18570,32,132219]),
 "BK3": ("Tanjung Bumi, Kokop, Konang", 9, [34961,13121,5008,51,13218,8,9593,7989,18,12563,9,11261,4847,12074,38,15,12573,18,137365]),
 "BK4": ("Blega, Modung, Galis", 9, [22165,15902,12595,10716,11193,5,2,2484,492,4438,0,12384,1,12063,1251,11552,30968,2,148213]),
 "BK5": ("Burneh, Tanah Merah", 6, [13904,11334,9536,11066,12394,30,13,9636,13,271,6,10029,14,8042,4233,27,8537,34,99119]),
 "BK6": ("Kamal, Kwanyar, Labang, Tragah", 8, [28318,21030,22197,8241,2801,99,31,2263,15,6393,16,2370,35,12357,1684,27,10337,77,118291]),
}
BANGKALAN_SEATS_INFOBOX = {"PKB": 9, "PDIP": 7, "Gerindra": 6, "Golkar": 5, "PAN": 5, "PPP": 5, "NasDem": 4, "Demokrat": 4, "Hanura": 2, "Gelora": 1, "PKS": 1, "Perindo": 1}  # 50 kursi resmi

# Sampang: KPU via Wikipedia (SK KPU Kab. Sampang No. 587/2024). 2024 dapil (PKPU 6/2023).
SAMPANG = {
 "SG1": ("Pangarengan, Sampang, Torjun", 9, [20805,1151,15392,2422,54311,0,257,663,0,38,21,9883,17,4118,153,9,27911,0,137151]),
 "SG2": ("Jrengik, Sreseh, Tambelangan", 6, [11348,8888,12729,8505,20217,0,47,8957,0,13,41,436,15,9345,17,8,13752,0,94318]),
 "SG3": ("Banyuates, Ketapang", 8, [33095,308,13006,246,17602,0,4,15103,0,14602,5,17008,189,13029,0,1,12765,0,136963]),
 "SG4": ("Sokobanah, Karang Penang", 7, [11057,8735,159,7811,55914,0,114,10565,0,3,5,5770,9,4059,11,2,13637,0,117851]),
 "SG5": ("Camplong, Omben", 8, [8588,14626,82,8123,69389,0,470,762,0,5,7,11609,11203,50,17,11,7427,0,132369]),
 "SG6": ("Kedungdung, Robatal", 7, [5098,18011,14351,9955,41871,0,47,11850,0,6,15,4682,43,11,3,0,10097,0,116040]),
}
SAMPANG_SEATS_INFOBOX = {"NasDem": 15, "PPP": 6, "PKB": 5, "PDIP": 4, "PKS": 4, "PAN": 3, "Gerindra": 3, "Demokrat": 2, "Hanura": 1, "Golkar": 1, "PBB": 1}  # 45 kursi resmi

# Pamekasan: KPU via Wikipedia (SK KPU Kab. Pamekasan 602/2024, diubah 820/2024). 2019 == 2024 dapil.
PAMEKASAN = {
 "PM1": ("Pamekasan, Tlanakan", 8, [10717,6397,3711,11201,20942,68,67,11930,33,87,19,5899,9533,9530,77,2411,9075,385,102082]),
 "PM2": ("Palengaan, Proppo", 9, [18437,4344,16548,9307,1778,28,8166,9675,164,181,10,6515,16214,19755,8,31,17921,21,129103]),
 "PM3": ("Batu Marmar, Pasean, Waru", 10, [15394,13675,366,213,12682,22,11784,13593,13,348,11,3746,13575,25685,14,13,40580,42,151756]),
 "PM4": ("Kadur, Pakong, Pegantenan", 9, [22362,7423,10701,999,7095,24,571,6441,387,66,34,9310,9329,9864,19,96,31108,112,115941]),
 "PM5": ("Galis, Larangan, Pademawu", 9, [22216,3692,4828,16557,9387,47,40,7374,149,76,33,4163,28134,12236,66,107,10846,91,120042]),
}
PAMEKASAN_SEATS_INFOBOX = {"PPP": 7, "PKB": 7, "Demokrat": 7, "PBB": 6, "PKS": 4, "NasDem": 4, "Golkar": 3, "Gelora": 2, "Gerindra": 2, "PDIP": 2, "PAN": 1}  # 45 kursi resmi

# Sumenep: KPU via Wikipedia (SK KPU Kab. Sumenep No. 1105/2024, 20 Mar 2024). 2024 dapil (PKPU 6/2023), 8 dapil.
SUMENEP = {
 "SM1": ("Kota Sumenep, Kalianget, Talango, Batuan", 7, [12656,6847,30215,965,5480,272,464,10487,61,3575,45,15564,620,6270,279,25,7969,733,102527]),
 "SM2": ("Bluto, Saronggi, Lenteng, Giligenteng", 7, [18108,10527,36411,841,18529,56,709,669,148,63,11,8589,58,10522,116,19,6749,36,112161]),
 "SM3": ("Guluk-Guluk, Ganding, Pragaan", 7, [33345,1801,13209,5436,5382,121,281,362,5,14291,30,15836,88,9701,29,9,8146,46,108118]),
 "SM4": ("Ambunten, Pasongsongan, Rubaru", 6, [11921,882,24481,94,14564,183,4199,115,103,12,13,8835,36,10991,15,7,14544,26,91021]),
 "SM5": ("Manding, Dasuk, Batuputih", 5, [20038,5194,14735,3940,5899,40,72,156,10,3378,19,3195,28,9252,41,4,5738,73,71812]),
 "SM6": ("Batang Batang, Dungkek, Gapura", 6, [13192,6344,10205,230,6687,531,87,118,57,83,28,11690,67,22375,58,31,13092,133,85008]),
 "SM7": ("Gayam, Nonggunong, Raas, Masalembu", 5, [11000,549,28526,410,8804,83,49,52,49,3741,14,998,53,6925,29,7,6957,49,68295]),
 "SM8": ("Arjasa, Sapeken, Kangayan", 7, [22458,6070,15578,2352,18241,69,433,10405,69,158,51,6330,7818,8704,45,20,8752,722,108275]),
}
SUMENEP_SEATS_INFOBOX = {"PDIP": 11, "PKB": 10, "Demokrat": 7, "NasDem": 5, "PAN": 5, "PPP": 6, "Gerindra": 2, "Hanura": 1, "PBB": 1, "PKS": 2}  # 50 kursi resmi

def sl(votes, seats):
    won = {p: 0 for p in votes}
    for _ in range(seats):
        bp, bq = None, -1
        for p, v in votes.items():
            q = v / (2*won[p] + 1)
            if q > bq: bq, bp = q, p
        won[bp] += 1
    return won

def min_votes(votes, seats, want, party="PPP"):
    if sl(votes, seats).get(party, 0) >= want: return votes[party]
    lo, hi = votes[party], votes[party] * 4 + 30000
    while True:
        t = dict(votes); t[party] = hi
        if sl(t, seats).get(party, 0) >= want: break
        hi = int(hi * 1.4) + 5000
    while lo < hi:
        mid = (lo + hi) // 2
        t = dict(votes); t[party] = mid
        if sl(t, seats).get(party, 0) >= want: hi = mid
        else: lo = mid + 1
    return lo

# --- Baseline + validasi (pola sama per kabupaten) ---
def load_region(table, grand_total, seats_infobox):
    rows, tot = [], 0
    for code, (wilayah, seats, row) in table.items():
        votes = dict(zip(PARTIES, row[:-1]))
        s = sum(votes.values())
        assert s == row[-1], f"{code}: {s} != {row[-1]}"
        won = sl(votes, seats)
        tot += s
        rows.append({"code": code, "wilayah": wilayah, "seats": seats, "total_valid": row[-1],
                     "votes": votes, "seats_2024_recompute": won})
    assert tot == grand_total, f"{tot} != {grand_total}"
    recomp = {p: 0 for p in PARTIES}
    for r in rows:
        for p, n in r["seats_2024_recompute"].items(): recomp[p] += n
    assert {p: n for p, n in recomp.items() if n} == seats_infobox, f"Sainte-Laguë != infobox: { {p:n for p,n in recomp.items() if n} }"
    return rows

jember_rows = load_region(JEMBER, 1362953, JMBER_SEATS_INFOBOX)
print("validasi Sainte-Laguë Jember == infobox resmi (50 kursi) ✓")
bangkalan_rows = load_region(BANGKALAN, 764995, BANGKALAN_SEATS_INFOBOX)
print("validasi Sainte-Laguë Bangkalan == infobox resmi (50 kursi) ✓")
sampang_rows = load_region(SAMPANG, 734692, SAMPANG_SEATS_INFOBOX)
print("validasi Sainte-Laguë Sampang == infobox resmi (45 kursi) ✓")
pamekasan_rows = load_region(PAMEKASAN, 618924, PAMEKASAN_SEATS_INFOBOX)
print("validasi Sainte-Laguë Pamekasan == infobox resmi (45 kursi) ✓")
sumenep_rows = load_region(SUMENEP, 747217, SUMENEP_SEATS_INFOBOX)
print("validasi Sainte-Laguë Sumenep == infobox resmi (50 kursi) ✓")

(ROOT / "data/jatim/jember_2024.json").write_text(json.dumps(
    {"source": "KPU via Wikipedia (DPRD Kabupaten Jember, tabel Hasil pemilihan umum 2024; sumber SK KPU Kabupaten Jember 836/2024 & 914/2024), akses 2026-12-10",
     "election_id": 1, "body_level": "dprd_kabkota", "regency": "Kabupaten Jember", "regency_id": 3509,
     "dapil": [{**r, "name": f"Jember {r['code'][2:]}", "seats_2024_recompute": {p: n for p, n in r["seats_2024_recompute"].items() if n}} for r in jember_rows]},
    indent=2, ensure_ascii=False))
(ROOT / "data/jatim/sumenep_2024.json").write_text(json.dumps(
    {"source": "KPU via Wikipedia (DPRD Kabupaten Sumenep, tabel Hasil pemilihan umum 2024; sumber SK KPU Kab. Sumenep 1105/2024, 20 Mar 2024), akses 2026-12-10",
     "election_id": 1, "body_level": "dprd_kabkota", "regency": "Kabupaten Sumenep", "regency_id": 3529,
     "note": "Dapil 2024 (PKPU 6/2023): 8 dapil, SM5 = Manding/Dasuk/Batuputih (5 kursi), SM7 = Gayam/Nonggunong/Raas/Masalembu (5 kursi). Wakil Ketua II DPRD 2024-2029: M. Syukri (PPP).",
     "dapil": [{**r, "name": f"Sumenep {r['code'][2:]}", "seats_2024_recompute": {p: n for p, n in r["seats_2024_recompute"].items() if n}} for r in sumenep_rows]},
    indent=2, ensure_ascii=False))
(ROOT / "data/jatim/pamekasan_2024.json").write_text(json.dumps(
    {"source": "KPU via Wikipedia (DPRD Kabupaten Pamekasan, tabel Hasil pemilihan umum 2024; sumber SK KPU Kab. Pamekasan 602/2024, diubah 820/2024), akses 2026-12-10",
     "election_id": 1, "body_level": "dprd_kabkota", "regency": "Kabupaten Pamekasan", "regency_id": 3528,
     "note": "Dapil 2019 == 2024. PPP memegang Ketua DPRD Pamekasan 2024-2029 (Ali Masykur).",
     "dapil": [{**r, "name": f"Pamekasan {r['code'][2:]}", "seats_2024_recompute": {p: n for p, n in r["seats_2024_recompute"].items() if n}} for r in pamekasan_rows]},
    indent=2, ensure_ascii=False))
(ROOT / "data/jatim/sampang_2024.json").write_text(json.dumps(
    {"source": "KPU via Wikipedia (DPRD Kabupaten Sampang, tabel Hasil pemilihan umum 2024; sumber SK KPU Kab. Sampang 587/2024, 20 Mar 2024), akses 2026-12-10",
     "election_id": 1, "body_level": "dprd_kabkota", "regency": "Kabupaten Sampang", "regency_id": 3527,
     "note": "Dapil 2024 (PKPU 6/2023): SG3 = Banyuates/Ketapang, SG4 = Sokobanah/Karang Penang, SG5 = Camplong/Omben, SG6 = Kedungdung/Robatal — campur urutan berbeda dari dapil 2019.",
     "dapil": [{**r, "name": f"Sampang {r['code'][2:]}", "seats_2024_recompute": {p: n for p, n in r["seats_2024_recompute"].items() if n}} for r in sampang_rows]},
    indent=2, ensure_ascii=False))
(ROOT / "data/jatim/bangkalan_2024.json").write_text(json.dumps(
    {"source": "KPU via Wikipedia (DPRD Kabupaten Bangkalan, tabel Hasil pemilihan umum 2024; sumber SK KPU Kab. Bangkalan 869/2024, diubah 1477/2024), akses 2026-12-10",
     "election_id": 1, "body_level": "dprd_kabkota", "regency": "Kabupaten Bangkalan", "regency_id": 3526,
     "note": "Dapil 2024 (PKPU 6/2023): B5 = Burneh/Tanah Merah (6 kursi), B6 = Kamal/Kwanyar/Labang/Tragah (8 kursi) — berbeda dari dapil 2019.",
     "dapil": [{**r, "name": f"Bangkalan {r['code'][2:]}", "seats_2024_recompute": {p: n for p, n in r["seats_2024_recompute"].items() if n}} for r in bangkalan_rows]},
    indent=2, ensure_ascii=False))

# --- Targets 2029 ---
def target_row(code, name, regency, body_level, seats, total_valid, votes, ppp_seats_2024, target_seats=1, est_tps=None, extra=None):
    v29 = {p: round(v * (1 + GROWTH)) for p, v in votes.items()}
    total29 = round(total_valid * (1 + GROWTH))
    mv = min_votes(v29, seats, target_seats)
    tv = round(mv * (1 + MARGIN))
    ppp2024 = votes["PPP"]
    status = "PERTAHANKAN" if ppp_seats_2024 >= 1 and target_seats <= ppp_seats_2024 else ("NAIK" if ppp_seats_2024 >= 1 else "REBUT")
    row = {"code": code, "name": name, "regency": regency, "body_level": body_level,
           "seats": seats, "total_valid_2024": total_valid, "total_valid_2029_est": total29,
           "ppp_votes_2024": ppp2024, "ppp_share_2024_pct": round(ppp2024 / total_valid * 100, 2),
           "ppp_seats_2024": ppp_seats_2024, "target_seats_2029": target_seats,
           "min_votes_for_target_2029": mv, "target_votes_2029": tv,
           "target_share_2029_pct": round(tv / total29 * 100, 2),
           "gap_votes": tv - ppp2024, "status": status,
           "est_tps": est_tps, "votes_2024": votes}
    if extra: row.update(extra)
    return row

combined = []
mojo = json.loads((ROOT / "data/targets_2029.json").read_text())
for r in mojo["dapil"]:
    if r["code"].startswith("MJ"):
        r = {**r, "regency": "Kab. Mojokerto"}; combined.append(r)
    elif r["code"].startswith("KM"):
        r = {**r, "regency": "Kota Mojokerto"}; combined.append(r)
    # JTM10 & JTRI8 sengaja tidak digandakan — lihat tab Provinsi & DPR RI

for region_rows, label, prefix in ((jember_rows, "Jember", "Kab. Jember"), (bangkalan_rows, "Bangkalan", "Kab. Bangkalan"), (sampang_rows, "Sampang", "Kab. Sampang"), (pamekasan_rows, "Pamekasan", "Kab. Pamekasan"), (sumenep_rows, "Sumenep", "Kab. Sumenep")):
    for r in region_rows:
        code = r["code"]; votes = r["votes"]
        won = r["seats_2024_recompute"]
        ppp_cur = won.get("PPP", 0)
        # Sampang: SG1 pertahankan 2 kursi; Pamekasan: PM3 & PM4 pertahankan 2 kursi; sisanya 1 kursi per dapil
        tgt = {"SG1": 2, "PM3": 2, "PM4": 2}.get(code, 1)
        combined.append(target_row(code, f"{label} {code[2:]}", prefix, "dprd_kabkota", r["seats"],
                                   r["total_valid"], votes, ppp_cur, tgt, None,
                                   {"wilayah": r["wilayah"]}))

tot = {
 "ppp_votes_2024": sum(r["ppp_votes_2024"] for r in combined),
 "ppp_seats_2024": sum(r["ppp_seats_2024"] for r in combined),
 "target_votes_2029": sum(r["target_votes_2029"] for r in combined),
 "target_seats_2029": sum(r["target_seats_2029"] for r in combined),
 "gap_votes": sum(r["gap_votes"] for r in combined),
}
out = {"generated": "2026-12-10", "method": "Sainte-Lague (kab/kota: tanpa PT)",
       "assumptions": {"growth_total_valid": GROWTH, "safety_margin": MARGIN},
       "note": "Mojokerto (MJ*/KM*) dari data/targets_2029.json; Jember, Bangkalan, Sampang, Pamekasan & Sumenep dari data/jatim/*_2024.json. JTM10/JTRI8 tidak digandakan di sini.",
       "totals": tot, "dapil": combined}
(ROOT / "data/targets_kabkota_2029.json").write_text(json.dumps(out, indent=2, ensure_ascii=False))
print(json.dumps(tot, indent=2))
for r in combined:
    print(f"{r['code']:4} {r['regency']:15} 2024 {r['ppp_votes_2024']:>7,} ({r['ppp_share_2024_pct']:>5.2f}%, {r['ppp_seats_2024']} kursi) -> target {r['target_votes_2029']:>7,} ({r['target_seats_2029']} k) [{r['status']}]")
