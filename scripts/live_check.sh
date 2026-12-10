#!/usr/bin/env bash
# Pemeriksaan mode LIVE tanpa login (hanya membuktikan data tertutup & API hidup).
# Login sebenarnya diuji manual lewat aplikasi: buka app, masukkan akun tim,
# pastikan badge berubah LIVE dan data wilayah tampil.
set -u
URL="https://tigjhztpyemihxqawatj.supabase.co"
KEY=$(grep '^VITE_SUPABASE_ANON_KEY=' "$(dirname "$0")/../app/.env" | cut -d= -f2-)
if [ -z "$KEY" ]; then echo "VITE_SUPABASE_ANON_KEY belum diisi di app/.env"; exit 1; fi
pass=0; fail=0
check() { # $1 label, $2 expected-regex, $3 actual
  if [ -z "$3" ]; then echo "⛔ $1 — TIDAK TERHUBUNG (sandbox ini tidak punya akses keluar ke Supabase; jalankan dari mesin Anda/CI)"; fail=$((fail+1)); return; fi
  if echo "$3" | grep -qE "$2"; then echo "✅ $1"; pass=$((pass+1)); else echo "⛔ $1 — dapat: ${3:0:160}"; fail=$((fail+1)); fi
}
echo "— REST health (apikey valid) —"
check "auth settings endpoint hidup" 'disable_signup.*true|external_email' "$(curl -s -m 10 "$URL/auth/v1/settings" -H "apikey: $KEY")"
echo "— Data TIDAK boleh bocor ke publik (anon) —"
for spec in "field tps_result" "ops incident" "service program_proposal" "ref dpt_tps" "ref regency"; do
  set -- $spec; schema=$1; table=$2
  out=$(curl -s -m 10 "$URL/rest/v1/$table?select=*&limit=5" -H "apikey: $KEY" -H "Accept-Profile: $schema")
  check "anon baca $schema.$table ditolak/kosong" '^\[\]$|row-level security|permission denied|JWT' "$out"
done
echo "— Anon TIDAK boleh menulis —"
out=$(curl -s -m 10 -X POST "$URL/rest/v1/incident" -H "apikey: $KEY" -H "Content-Type: application/json" -H "Accept-Profile: ops" -H "Prefer: return=minimal" -d '{"reported_by_name":"smoke","category":"lainnya","description":"smoke test"}')
check "anon insert ops.incident ditolak" 'row-level security|permission denied|JWT|401|403|42501' "$out"
echo
echo "Hasil: $pass lulus, $fail gagal"
[ "$fail" -eq 0 ]
