/* Bersama PPP — interaksi situs publik (vanilla JS, tanpa dependency) */
(function () {
  'use strict';

  var tahunEl = document.getElementById('tahun');
  if (tahunEl) tahunEl.textContent = String(new Date().getFullYear());

  // --- Form Jadi Relawan → Supabase (insert-only; RLS tertutup baca)
  var SUPABASE_URL = 'https://tigjhztpyemihxqawatj.supabase.co';
  var SUPABASE_ANON_KEY = 'sb_publishable_ZXJuWNSkyHQ2iTdQNu_5ug_bX4IG7s2'; // publishable key — publik by design

  var form = document.getElementById('formRelawan');
  if (!form) return;

  var errorBox = document.getElementById('formError');
  var successBox = document.getElementById('formSuccess');
  var btnKirim = document.getElementById('btnKirim');

  function showError(msg) {
    if (!errorBox) return;
    errorBox.textContent = msg;
    errorBox.classList.remove('d-none');
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (errorBox) errorBox.classList.add('d-none');

    var nama = form.nama.value.trim();
    var wa = form.wa.value.trim();
    var kota = form.kota.value.trim();
    var minat = (form.minat && form.minat.value) ? form.minat.value : 'relawan';
    var pesan = form.pesan.value.trim();

    if (nama.length < 2) return showError('Nama minimal 2 karakter.');
    if (wa.length < 6) return showError('Nomor WhatsApp tidak valid.');

    btnKirim.disabled = true;
    btnKirim.textContent = 'Mengirim…';

    var pesanLengkap = '[minat: ' + minat + ']' + (pesan ? ' ' + pesan : '');

    fetch(SUPABASE_URL + '/rest/v1/volunteer_signup', {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      },
      body: JSON.stringify({ nama: nama, wa: wa, kota: kota || null, pesan: pesanLengkap, sumber: 'website-publik' })
    }).then(function (res) {
      if (res.ok || res.status === 201) {
        form.querySelectorAll('input, select, textarea').forEach(function (el) { el.disabled = true; });
        if (successBox) successBox.classList.remove('d-none');
        btnKirim.textContent = 'Terkirim ✓';
      } else {
        return res.text().then(function (t) { throw new Error(t || ('HTTP ' + res.status)); });
      }
    }).catch(function () {
      showError('Gagal mengirim. Periksa koneksi internet Anda, lalu coba lagi — atau hubungi kontak resmi DPW PPP Jatim.');
      btnKirim.disabled = false;
      btnKirim.textContent = 'Kirim Pendaftaran';
    });
  });
})();
