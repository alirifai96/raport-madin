/* =====================================================================
 * util.js — bantuan umum: escape, format tanggal, terbilang Indonesia,
 * angka & lafaz Arab, toast, modal, konfirmasi, bilah muat, salin, ikon.
 * ===================================================================== */
(function (g) {
  'use strict';
  var U = {};
  U.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  U.ikon = function (n, kls) { return '<svg class="i ' + (kls || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
  U.debounce = function (fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; };
  U.jeda = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
  U.inisial = function (n) { return String(n || '?').replace(/^(Ust\.?|Ustz\.?|Ustadz|Ustadzah|H\.|Hj\.|KH\.?)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase() || '?'; };
  U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  U.tanggal = function (s) {
    if (!s) return '';
    var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return String(s);
    return Number(m[3]) + ' ' + BULAN[Number(m[2]) - 1] + ' ' + m[1];
  };
  U.hariIni = function () { var d = new Date(), p = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  U.waktuRelatif = function (s) {
    if (!s) return '-';
    var d = new Date(String(s).replace(' ', 'T')); if (isNaN(d)) return s;
    var hari = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5), jam = String(s).slice(11, 16);
    return hari === 0 ? 'Hari ini, ' + jam : hari === 1 ? 'Kemarin, ' + jam : U.tanggal(s) + (jam ? ', ' + jam : '');
  };

  /* ---------- terbilang Indonesia */
  var SATUAN = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];
  function tb(n) {
    if (n < 12) return SATUAN[n];
    if (n < 20) return SATUAN[n - 10] + ' Belas';
    if (n < 100) return (SATUAN[Math.floor(n / 10)] + ' Puluh ' + SATUAN[n % 10]).trim();
    if (n < 200) return ('Seratus ' + tb(n - 100)).trim();
    if (n < 1000) return (SATUAN[Math.floor(n / 100)] + ' Ratus ' + tb(n % 100)).trim();
    if (n < 2000) return ('Seribu ' + tb(n - 1000)).trim();
    if (n < 1000000) return (tb(Math.floor(n / 1000)) + ' Ribu ' + tb(n % 1000)).trim();
    return String(n);
  }
  U.terbilang = function (n) { n = Number(n); if (!isFinite(n) || n < 0 || String(n) === '') return ''; return n === 0 ? 'Nol' : tb(Math.floor(n)); };

  /* ---------- angka & lafaz Arab */
  U.angkaArab = function (n) { return String(n == null ? '' : n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); };
  var A_SAT = ['صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
  var A_BELAS = ['عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
  var A_PULUH = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  var A_RATUS = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
  function ar99(n) {
    if (n < 10) return A_SAT[n];
    if (n < 20) return A_BELAS[n - 10];
    var s = n % 10, p = Math.floor(n / 10);
    return s ? A_SAT[s] + ' و ' + A_PULUH[p] : A_PULUH[p];
  }
  function ar999(n) {
    var r = Math.floor(n / 100), sisa = n % 100, bag = [];
    if (r) bag.push(A_RATUS[r]);
    if (sisa || !r) bag.push(ar99(sisa));
    return bag.join(' و ');
  }
  U.lafazArab = function (n) {
    n = Math.floor(Number(n));
    if (!isFinite(n) || n < 0) return '';
    if (n < 1000) return ar999(n);
    var rb = Math.floor(n / 1000), sisa = n % 1000, depan;
    depan = rb === 1 ? 'ألف' : rb === 2 ? 'ألفان' : rb <= 10 ? A_SAT[rb] + ' آلاف' : ar999(rb) + ' ألف';
    return sisa ? depan + ' و ' + ar999(sisa) : depan;
  };
  U.predikat = { A: 'Sangat Baik', B: 'Baik', C: 'Cukup', D: 'Kurang' };

  /* ---------- toast */
  U.toast = function (pesan, jenis) {
    jenis = jenis || 'success';
    var w = U.$('.toast-wadah'); if (!w) { w = document.createElement('div'); w.className = 'toast-wadah'; w.setAttribute('aria-live', 'polite'); document.body.appendChild(w); }
    var t = document.createElement('div'); t.className = 'toast ' + jenis;
    t.innerHTML = U.ikon({ success: 'sukses', error: 'peringatan', warning: 'peringatan', info: 'info' }[jenis] || 'info') + '<span></span>';
    t.querySelector('span').textContent = pesan;
    w.appendChild(t);
    setTimeout(function () { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(function () { t.remove(); }, 320); }, jenis === 'error' ? 5200 : 3000);
  };

  /* ---------- modal */
  U.modal = function (o) {
    var latar = document.createElement('div'); latar.className = 'modal-latar';
    latar.innerHTML = '<div class="modal ' + (o.lebar ? 'lebar' : '') + '" role="dialog" aria-modal="true"><div class="modal-kepala">' + (o.ikon ? '<div class="ikon-bulat ' + (o.warna || '') + '">' + U.ikon(o.ikon) + '</div>' : '') +
      '<h3></h3><button class="btn-ikon btn" data-tutup aria-label="Tutup">' + U.ikon('tutup') + '</button></div><div class="modal-isi"></div>' + (o.kaki === false ? '' : '<div class="modal-kaki"></div>') + '</div>';
    U.$('h3', latar).textContent = o.judul || '';
    U.$('.modal-isi', latar).innerHTML = o.isi || '';
    if (o.kaki !== false) U.$('.modal-kaki', latar).innerHTML = o.kaki || '<button class="btn" data-tutup>Tutup</button>';
    var fokusLama = document.activeElement;
    var tutup = function () { latar.remove(); document.removeEventListener('keydown', esc); if (fokusLama && fokusLama.focus) fokusLama.focus(); if (o.saatTutup) o.saatTutup(); };
    var esc = function (e) { if (e.key === 'Escape') tutup(); };
    latar.addEventListener('click', function (e) { if (e.target === latar || e.target.closest('[data-tutup]')) tutup(); });
    document.addEventListener('keydown', esc);
    document.body.appendChild(latar);
    var m = { el: latar, isi: U.$('.modal-isi', latar), kaki: U.$('.modal-kaki', latar), tutup: tutup };
    if (o.pasang) o.pasang(m);
    var f = U.$('[autofocus], input:not([readonly]), select, textarea', U.$('.modal-isi', latar)); if (f) setTimeout(function () { f.focus(); }, 30);
    return m;
  };
  U.konfirmasi = function (o) {
    return new Promise(function (ok) {
      var jawab = false;
      U.modal({ judul: o.judul, ikon: o.ikon || 'peringatan', warna: o.warna || 'kuning', isi: '<p style="margin:0">' + o.pesan + '</p>',
        kaki: '<button class="btn" data-tutup>Batal</button><button class="btn ' + (o.kelasTombol || 'btn-primer') + '" data-ya>' + U.esc(o.ya || 'Ya, lanjutkan') + '</button>',
        saatTutup: function () { ok(jawab); },
        pasang: function (m) { U.$('[data-ya]', m.el).addEventListener('click', function () { jawab = true; m.tutup(); }); setTimeout(function () { U.$('[data-ya]', m.el).focus(); }, 40); } });
    });
  };
  U.sibuk = function (btn, on) { if (!btn) return; btn.classList.toggle('memuat', !!on); btn.disabled = !!on; };

  /* ---------- bilah muat global */
  var nMuat = 0, bilah;
  U.Muat = {
    mulai: function () { if (!bilah) bilah = U.$('.bilah-muat'); if (!bilah) return; nMuat++; bilah.className = 'bilah-muat'; void bilah.offsetWidth; bilah.className = 'bilah-muat jalan'; },
    selesai: function () { if (!bilah) return; nMuat = Math.max(0, nMuat - 1); if (!nMuat) bilah.className = 'bilah-muat selesai'; }
  };

  /* ---------- salin & tempel tabel */
  U.salin = function (teks) {
    var cadangan = function () { var t = document.createElement('textarea'); t.value = teks; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) { } t.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(teks).then(function () { U.toast('Tersalin'); }, function () { cadangan(); U.toast('Tersalin'); });
    cadangan(); U.toast('Tersalin'); return Promise.resolve();
  };
  U.parseTabel = function (teks) {
    var baris = String(teks || '').replace(/\r/g, '').split('\n').filter(function (b) { return b.trim() !== ''; });
    if (!baris.length) return { header: [], rows: [] };
    var pisah = baris[0].indexOf('\t') > -1 ? '\t' : (baris[0].indexOf(';') > -1 ? ';' : ',');
    var sel = baris.map(function (b) { return b.split(pisah).map(function (x) { return x.trim().replace(/^"|"$/g, ''); }); });
    return { header: sel[0], rows: sel.slice(1) };
  };

  /* ---------- PIN 6 kotak */
  U.pinHtml = function (nama, kecil) { var s = ''; for (var i = 0; i < 6; i++) s += '<input inputmode="numeric" maxlength="1" autocomplete="off" aria-label="Digit PIN ' + (i + 1) + '">'; return '<div class="pin-kotak ' + (kecil ? 'kecil' : '') + '" data-pin="' + nama + '">' + s + '</div>'; };
  U.pasangPin = function (wadah, saatPenuh) {
    var kotak = U.$$('input', wadah);
    kotak.forEach(function (inp, i) {
      inp.addEventListener('input', function () {
        var v = inp.value.replace(/\D/g, '');
        if (v.length > 1) { v.split('').slice(0, 6 - i).forEach(function (d, j) { kotak[i + j].value = d; }); var n = Math.min(5, i + v.length); kotak[n].focus(); }
        else { inp.value = v; if (v && i < 5) kotak[i + 1].focus(); }
        if (saatPenuh && U.nilaiPin(wadah).length === 6) saatPenuh();
      });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Backspace' && !inp.value && i > 0) { kotak[i - 1].focus(); kotak[i - 1].value = ''; } });
      inp.addEventListener('paste', function (e) {
        var d = ((e.clipboardData || window.clipboardData).getData('text') || '').replace(/\D/g, '').slice(0, 6 - i); if (!d) return;
        e.preventDefault(); d.split('').forEach(function (c, j) { kotak[i + j].value = c; }); kotak[Math.min(5, i + d.length)].focus();
        if (saatPenuh && U.nilaiPin(wadah).length === 6) saatPenuh();
      });
    });
  };
  U.nilaiPin = function (wadah) { return U.$$('input', wadah).map(function (x) { return x.value; }).join(''); };
  U.kosongkanPin = function (wadah) { U.$$('input', wadah).forEach(function (x) { x.value = ''; }); var f = U.$('input', wadah); if (f) f.focus(); };

  g.U = U;
})(window);

/* ---------- Tabel → kartu di HP: beri label tiap sel dari judul kolom (sekali per baris, ringan) */
(function () {
  function labeli(tbl) {
    var th = tbl.tHead && tbl.tHead.rows[0] ? Array.prototype.slice.call(tbl.tHead.rows[0].cells) : [];
    var jKol = th.findIndex(function (h) { return h.classList.contains('hp-judul'); });
    Array.prototype.forEach.call(tbl.tBodies[0] ? tbl.tBodies[0].rows : [], function (tr) {
      if (tr.dataset.hp) return; tr.dataset.hp = '1';
      var sel = Array.prototype.slice.call(tr.cells), i = 0, judul = -1;
      sel.forEach(function (td) {
        var h = th[i]; i += td.colSpan || 1; if (!h) return;
        td.setAttribute('data-l', h.textContent.trim());
        if (h.classList.contains('hp-x')) td.classList.add('hp-x');
        if (td.querySelector('.aksi-baris') || (td.querySelector('button, a.btn') && !td.querySelector('select, input'))) td.classList.add('hp-aksi');
        else if (td.querySelector('select, input, .bilah')) td.classList.add('hp-penuh');
      });
      if (jKol > -1) judul = jKol;
      else { judul = sel.findIndex(function (td) { return td.classList.contains('nama-kuat'); }); if (judul < 0) judul = sel.findIndex(function (td) { return !td.classList.contains('hp-x') && !td.classList.contains('hp-aksi') && td.querySelector('b'); }); if (judul < 0) judul = sel.findIndex(function (td) { return !td.classList.contains('hp-x') && !td.classList.contains('hp-aksi'); }); }
      if (sel[judul]) { sel[judul].classList.add('hp-judul'); sel[judul].classList.remove('hp-penuh'); }
    });
  }
  var jadwal = 0;
  new MutationObserver(function () {
    if (jadwal) return;
    jadwal = requestAnimationFrame(function () { jadwal = 0; document.querySelectorAll('table.susun').forEach(labeli); });
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
