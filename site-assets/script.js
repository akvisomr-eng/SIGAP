/* Bersama PPP — interaksi situs publik (tanpa dependency) */
(function () {
  'use strict';

  // --- Tahun otomatis di footer
  var tahunEl = document.getElementById('tahun');
  if (tahunEl) tahunEl.textContent = String(new Date().getFullYear());

  // --- Menu mobile
  var hamburger = document.getElementById('hamburger');
  var navMobile = document.getElementById('navMobile');
  if (hamburger && navMobile) {
    hamburger.addEventListener('click', function () {
      var open = !navMobile.hidden;
      navMobile.hidden = open;
      hamburger.setAttribute('aria-expanded', String(!open));
    });
    navMobile.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') navMobile.hidden = true;
    });
  }

  // --- Modal form relawan
  var modal = document.getElementById('modalRelawan');
  var form = document.getElementById('formRelawan');
  var successBox = document.getElementById('formSuccess');
  var errorBox = document.getElementById('formError');
  var btnKirim = document.getElementById('btnKirim');
  var lastFocus = null;

  function openModal() {
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    var first = modal.querySelector('input[name="nama"]');
    if (first) first.focus();
  }
  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.querySelectorAll('[data-open-modal]').forEach(function (b) { b.addEventListener('click', openModal); });
  document.querySelectorAll('[data-close-modal]').forEach(function (b) { b.addEventListener('click', closeModal); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal && !modal.hidden) closeModal(); });

  // --- Kirim pendaftaran relawan ke Supabase (insert-only, RLS tertutup baca)
  var SUPABASE_URL = 'https://tigjhztpyemihxqawatj.supabase.co';
  var SUPABASE_ANON_KEY = 'sb_publishable_ZXJuWNSkyHQ2iTdQNu_5ug_bX4IG7s2'; // publishable key — publik by design

  function showError(msg) {
    if (!errorBox) return;
    errorBox.textContent = msg;
    errorBox.hidden = false;
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (errorBox) errorBox.hidden = true;

      var nama = form.nama.value.trim();
      var wa = form.wa.value.trim();
      var kota = form.kota.value.trim();
      var pesan = form.pesan.value.trim();

      if (nama.length < 2) return showError('Nama minimal 2 karakter.');
      if (wa.length < 6) return showError('Nomor WhatsApp tidak valid.');

      btnKirim.disabled = true;
      btnKirim.textContent = 'Mengirim…';

      fetch(SUPABASE_URL + '/rest/v1/volunteer_signup', {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal'
        },
        body: JSON.stringify({ nama: nama, wa: wa, kota: kota || null, pesan: pesan || null, sumber: 'website-publik' })
      }).then(function (res) {
        if (res.ok || res.status === 201) {
          form.hidden = true;
          if (successBox) {
            successBox.hidden = false;
            var s = document.getElementById('successNama');
            if (s) s.textContent = nama.split(' ')[0];
          }
          form.reset();
        } else {
          return res.text().then(function (t) {
            throw new Error(t || ('HTTP ' + res.status));
          });
        }
      }).catch(function () {
        showError('Gagal mengirim. Periksa koneksi internet Anda, lalu coba lagi — atau hubungi kontak resmi DPW PPP Jatim.');
      }).finally(function () {
        btnKirim.disabled = false;
        btnKirim.textContent = 'Kirim Pendaftaran';
      });
    });
  }
})();
