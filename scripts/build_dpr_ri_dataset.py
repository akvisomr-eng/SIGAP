#!/usr/bin/env python3
"""Bangun data/jatim/dpr_ri_2024.json — DPR RI Jawa Timur 2024 (11 dapil, 18 partai).
Sumber: KPU via Wikipedia 'Daftar anggota DPR RI 2024-2029' (tabel Hasil pemilihan umum 2024).
Jumlah kursi per dapil: PKPU 6/2023 & beritajatim.com/idezia (jumlah 87)."""
import json
from pathlib import Path

PARTIES = ["PKB","Gerindra","PDIP","Golkar","NasDem","Buruh","Gelora","PKS","PKN","Hanura","Garuda","PAN","PBB","Demokrat","PSI","Perindo","PPP","Ummat"]
# code, wilayah, kursi, votes..., total_valid
ROWS = {
 "JTRI1":  ("Surabaya, Sidoarjo", 10, [295884,543677,411797,245453,184168,23082,12947,175596,3459,9124,5773,249335,5418,130189,162805,66060,37481,15012,2577260]),
 "JTRI2":  ("Kab/Kota Pasuruan, Kab/Kota Probolinggo", 7, [528885,330741,164196,170612,177079,16278,13358,82791,1919,10836,3872,123516,2620,46336,38807,25521,74397,3971,1815735]),
 "JTRI3":  ("Banyuwangi, Bondowoso, Situbondo", 7, [368535,271320,300958,274584,80634,7328,15920,47720,2496,7586,4678,35398,4247,107611,61802,15357,153261,6197,1765632]),
 "JTRI4":  ("Lumajang, Jember", 8, [364396,341929,287952,238548,167981,7051,9682,135342,1818,3428,5049,113162,3862,50548,43590,59464,110575,6260,1950637]),
 "JTRI5":  ("Kab. Malang, Kota Batu, Kota Malang", 8, [425332,349876,418293,261588,110992,10773,18651,191310,2160,5152,4472,58573,2918,87228,75347,13084,89288,5786,2130823]),
 "JTRI6":  ("Tulungagung, Kab/Kota Blitar, Kab/Kota Kediri", 9, [397582,329383,548721,382448,177389,8982,13197,67543,6869,9807,5901,173342,3175,122779,121252,24832,70669,8523,2472394]),
 "JTRI7":  ("Pacitan, Ponorogo, Trenggalek, Magetan, Ngawi", 8, [286975,233133,444112,217707,123060,6906,31878,143054,1726,10965,4800,117699,1970,476618,51892,16479,31418,5145,2205537]),
 "JTRI8":  ("Kab/Kota Mojokerto, Jombang, Nganjuk, Kab/Kota Madiun", 10, [522993,298012,327921,312571,326578,12061,13749,190067,4522,22762,5625,178046,4126,183272,76788,30441,116554,7015,2633103]),
 "JTRI9":  ("Bojonegoro, Tuban", 6, [376858,152430,151805,377188,109599,5182,6351,54041,2823,5360,4190,77148,7689,98095,23903,5208,25212,3000,1486082]),
 "JTRI10": ("Lamongan, Gresik", 6, [272154,158782,345576,241599,162320,10634,5182,25024,767,2237,2246,90173,1812,53738,44736,11003,86707,14052,1528742]),
 "JTRI11": ("Bangkalan, Sampang, Pamekasan, Sumenep", 8, [316380,247837,659980,509793,265822,935,941,17376,299,1274,457,269199,1079,265524,11672,287,408412,604,2977871]),
}
out, grand = [], 0
for code, (wilayah, seats, row) in ROWS.items():
    votes = dict(zip(PARTIES, row[:-1]))
    s = sum(votes.values())
    assert s == row[-1], f"{code}: sum {s} != {row[-1]}"
    grand += s
    out.append({"code": code, "name": f"Jawa Timur {code[4:]}", "wilayah": wilayah,
                "seats": seats, "total_valid": row[-1], "votes": votes})
assert sum(d["seats"] for d in out) == 87, "kursi harus 87"
print("grand total", f"{grand:,}")
Path("data/jatim").mkdir(exist_ok=True)
Path("data/jatim/dpr_ri_2024.json").write_text(json.dumps(
    {"source": "KPU via Wikipedia (Daftar anggota DPR RI 2024-2029, tabel Hasil pemilihan umum 2024), akses 2026-12-10",
     "election_id": 1, "body_level": "dpr_ri", "dapil": out}, indent=2, ensure_ascii=False))
print("ok data/jatim/dpr_ri_2024.json")
