/* =====================================================================
 * app.js — kerangka aplikasi: router instan, shell (sidebar/topbar/nav HP),
 * login PIN, boot 1 panggilan, F5 tanpa menunggu, prefetch niat, PWA.
 * ===================================================================== */
(function (g) {
  'use strict';
  var $ = U.$, $$ = U.$$, esc = U.esc, ikon = U.ikon;

  /* ---------------------------------------------------------------- pilihan global (TA, semester, kelas) */
  var Pil = {
    ta: '', smt: '1', kelas: '',
    muat: function () { try { var o = JSON.parse(sessionStorage.getItem('rm_pil') || '{}'); this.ta = o.ta || ''; this.smt = o.smt || ''; this.kelas = o.kelas || ''; } catch (e) { } },
    simpan: function () { try { sessionStorage.setItem('rm_pil', JSON.stringify({ ta: this.ta, smt: this.smt, kelas: this.kelas })); } catch (e) { } },
    pastikan: function () {
      var b = Sesi.boot; if (!b) return;
      if (!this.ta || b.daftarTA.indexOf(this.ta) === -1) this.ta = b.ta;
      if (this.smt !== '1' && this.smt !== '2') this.smt = b.smt;
      var ks = App.kelasTersedia();
      if (!ks.some(function (k) { return k.id === Pil.kelas; })) this.kelas = ks.length ? ks[0].id : '';
      this.simpan();
    },
    arsip: function () { var b = Sesi.boot; return b && (this.ta !== b.ta || this.smt !== b.smt); }
  };

  /* ---------------------------------------------------------------- router */
  var Halaman = {};
  var Router = {
    seq: 0, sekarang: null, penjaga: null,
    daftar: function (id, def) { Halaman[id] = def; },
    urai: function () {
      var h = location.hash.replace(/^#\/?/, ''), bag = h.split('?'), jalur = bag[0].split('/'), q = {};
      (bag[1] || '').split('&').forEach(function (x) { if (!x) return; var kv = x.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); });
      return { id: jalur[0] || 'beranda', arg: jalur.slice(1), q: q };
    },
    ke: function (hash) { if (location.hash === hash) Router.tampilkan(); else location.hash = hash; },
    tampilkan: function (opsi) {
      opsi = opsi || {};
      var r = this.urai(), def = Halaman[r.id];
      if (!def || (def.peran === 'ADMIN' && Sesi.me.peran !== 'ADMIN')) { location.replace('#/beranda'); return; }
      var isi = $('#isi'); if (!isi) return;
      var seq = ++this.seq, lama = isi.firstElementChild, self = this;
      this.penjaga = null; this.sekarang = r;
      App.tandaiMenu(r.id); App.judul(def.judul);
      var el = document.createElement('div'); el.className = 'isi-hal';
      var pend = [], ctx = {
        el: el, q: r.q, arg: r.arg, seq: seq,
        basi: function () { return seq !== self.seq; },
        on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn(e, t); }); },
        nanti: function (fn) { pend.push(fn); }
      };
      var tunda = null;
      if (opsi.diam && lama) { /* tanpa kerangka, posisi gulir tetap */ }
      else if (opsi.redup && lama) lama.classList.add('redup-muat');
      else tunda = setTimeout(function () { if (seq === self.seq) isi.innerHTML = '<div class="isi-hal">' + App.kerangka(def.kerangka) + '</div>'; }, 90);
      var gulir = window.scrollY;
      Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
        clearTimeout(tunda);
        if (seq !== self.seq) return;
        isi.innerHTML = ''; isi.appendChild(el);
        if (opsi.diam || opsi.redup) window.scrollTo(0, gulir); else window.scrollTo(0, 0);
        pend.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
      }, function (er) {
        clearTimeout(tunda);
        if (seq !== self.seq) return;
        isi.innerHTML = '<div class="isi-hal"><div class="kartu kosong"><div class="bulatan">' + ikon('peringatan', 'b') + '</div><h4>Gagal memuat</h4><p>' + esc(er.message) + '</p><button class="btn btn-primer" onclick="Router.tampilkan()">' + ikon('segar') + 'Coba lagi</button></div></div>';
      });
    },
    segarkanDiam: U.debounce(function () { if (Router.penjaga && Router.penjaga.kotor()) return; if (!$('#isi')) return; Router.tampilkan({ diam: true }); }, 120),
    muatUlang: function () { Router.tampilkan({ redup: true }); },
    bolehPergi: function () { return !(this.penjaga && this.penjaga.kotor()) || confirm('Ada perubahan yang belum disimpan. Tinggalkan halaman ini?'); }
  };
  var hashLama = location.hash;
  window.addEventListener('hashchange', function () {
    if (!$('#isi') || Router.urai().id === 'v') { Router.penjaga = null; App.mulai(); return; }
    if (Router.penjaga && Router.penjaga.kotor() && !confirm('Ada perubahan yang belum disimpan. Tinggalkan halaman ini?')) { history.replaceState(null, '', hashLama); return; }
    hashLama = location.hash;
    App.tutupLaci();
    Router.tampilkan();
  });
  window.addEventListener('beforeunload', function (e) { if (Router.penjaga && Router.penjaga.kotor()) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------------------------------------------------------------- aplikasi */
  var MENU_WALI = [['beranda', 'Beranda', 'beranda'], ['santri', 'Data Santri', 'santri'], ['nilai', 'Input Nilai', 'nilai'], ['absensi', 'Absensi & Kepribadian', 'absensi'], ['leger', 'Leger & Ranking', 'leger'], ['cetak', 'Cetak', 'cetak']];
  var MENU_ADMIN = [['kelas', 'Kelas & Tingkat', 'kelas'], ['mapel', 'Mapel & Kurikulum', 'mapel'], ['akun', 'Akun & PIN', 'akun'], ['kenaikan', 'Kenaikan Kelas', 'naik'], ['pengaturan', 'Pengaturan', 'atur'], ['log', 'Log Aktivitas', 'log']];
  var pasangPrompt = null;

  var App = {
    Pil: Pil,
    /* Logo aplikasi = logo kop. Unggahan admin disimpan sebagai data kecil di Pengaturan (logo_data);
       tanpa unggahan dipakai logo bawaan madrasah. Disalin ke localStorage agar layar login & ikon tab langsung tampil. */
    logoKustom: function () { var p = Sesi.boot && Sesi.boot.pengaturan; if (p) return p.logo_data || ''; try { return localStorage.getItem('rm_logo') || ''; } catch (e) { return ''; } },
    logoUrl: function () { return this.logoKustom() || './img/logo-kop.jpg'; },
    logoHtml: function () { var k = this.logoKustom(); return k ? '<img class="kustom" src="' + esc(k) + '" alt="Logo madrasah">' : '<img src="./img/logo-app.png" alt="Logo madrasah">'; },
    logoBulat: function (gaya) { return '<div class="logo-bulat ada-logo' + (this.logoKustom() ? '' : ' bawaan') + '"' + (gaya ? ' style="' + gaya + '"' : '') + '>' + this.logoHtml() + '</div>'; },
    segarkanLogo: function () { var h = this.logoBulat(); $$('.sidebar .logo-bulat, .logo-top .logo-bulat').forEach(function (e) { e.outerHTML = h; }); this.simpanLogo(); },
    simpanLogo: function () {
      var k = (Sesi.boot && Sesi.boot.pengaturan.logo_data) || '';
      try { if (k) localStorage.setItem('rm_logo', k); else localStorage.removeItem('rm_logo'); } catch (e) { }
      var ico = document.querySelector('link[rel=icon]'); if (ico) ico.href = k || './icons/favicon-48.png';
    },
    kerangka: function (jenis) {
      var k = function (w, h) { return '<div class="kerangka" style="width:' + w + ';height:' + h + 'px"></div>'; };
      var kepala = '<div style="display:flex;flex-direction:column;gap:8px">' + k('260px', 28) + k('200px', 14) + '</div>';
      if (jenis === 'stat') return kepala + '<div class="kisi-stat">' + [1, 2, 3, 4].map(function () { return k('100%', 84); }).join('') + '</div>' + k('100%', 220) + k('100%', 160);
      var baris = ''; for (var i = 0; i < 7; i++) baris += k('100%', 34);
      return kepala + '<div class="kartu kartu-isi" style="display:flex;flex-direction:column;gap:10px">' + baris + '</div>';
    },
    tingkat: function (id) { return (Sesi.boot.tingkat.filter(function (t) { return t.id === id; })[0]) || { nama: '-', urutan: 99 }; },
    kelas: function (id) { return Sesi.boot.kelas.filter(function (k) { return k.id === id; })[0] || null; },
    kelasTersedia: function (ta) {
      var b = Sesi.boot; if (!b) return [];
      ta = ta || Pil.ta || b.ta;
      return b.kelas.filter(function (k) { return k.ta === ta && k.aktif && b.kelasSaya.indexOf(k.id) > -1; })
        .sort(function (a, c) { return Number(App.tingkat(a.tingkat).urutan) - Number(App.tingkat(c.tingkat).urutan) || a.nama.localeCompare(c.nama); });
    },
    pilihKelasHtml: function (id) {
      var ks = this.kelasTersedia();
      if (!ks.length) return '<select class="input" id="' + id + '" disabled><option>Belum ada kelas di ' + esc(Pil.ta) + '</option></select>';
      return '<select class="input" id="' + id + '" aria-label="Pilih kelas">' + ks.map(function (k) { return '<option value="' + k.id + '"' + (k.id === Pil.kelas ? ' selected' : '') + '>' + esc(k.nama) + '</option>'; }).join('') + '</select>';
    },
    pasangPilihKelas: function (ctx, id) {
      ctx.on('change', '#' + id, function (e, t) { if (!Router.bolehPergi()) { t.value = Pil.kelas; return; } Pil.kelas = t.value; Pil.simpan(); Router.tampilkan({ redup: true }); });
    },
    judul: function (t) { var h = $('#judulTop'); if (h) h.textContent = t || ''; document.title = (t ? t + ' · ' : '') + 'Raport Madin An-Nur'; },
    tandaiMenu: function (id) { $$('.nav a[data-hal], .navbawah a[data-hal]').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-hal') === id); }); },
    badge: function (id, n) { var a = $('.nav a[data-hal="' + id + '"]'); if (!a) return; var b = $('.lencana-nav', a); if (n) { if (!b) { b = document.createElement('span'); b.className = 'lencana-nav'; a.appendChild(b); } b.textContent = n; } else if (b) b.remove(); },

    /* ---------- layar */
    layar: function (html) { $('#app').innerHTML = html; },
    tampilBoot: function () { this.layar('<div class="layar-boot">' + this.logoBulat() + '</div>'); },
    tampilConfig: function () {
      this.layar('<div class="layar-login"><div class="kartu-login"><div class="kepala"><div class="logo-bulat">' + ikon('atur', 'b') + '</div><h1>Konfigurasi belum lengkap</h1></div>' +
        '<div class="info kuning">' + ikon('peringatan') + '<span>Isi alamat server (URL <code>/exec</code> dari Google Apps Script) di berkas <b>js/config.js</b>, lalu unggah ulang ke GitHub.</span></div></div></div>');
    },

    tampilLogin: function (pesan) {
      Router.seq++;
      this.layar('<div class="layar-login"><form class="kartu-login" id="formLogin" autocomplete="off">' +
        '<div class="kepala">' + this.logoBulat() + '<span class="redup kecil">Madrasah Diniyah An-Nur</span><h1>Masuk Aplikasi Raport</h1></div>' +
        '<div class="isian"><label for="pilAkun">Nama Pengguna</label><select id="pilAkun" class="input" required><option value="">Memuat daftar…</option></select></div>' +
        '<div class="isian"><label>PIN</label>' + U.pinHtml('login') + '</div>' +
        '<button class="btn btn-primer btn-lebar" id="btnMasuk" type="submit">Masuk ' + ikon('panah', 'k') + '</button>' +
        '<div id="galatLogin"></div>' +
        '<div class="kaki">Lupa PIN? Hubungi Admin</div></form></div>');
      if (pesan) this.galatLogin(pesan);
      API.hangatkan();
      var pil = $('#pilAkun'), pin = $('[data-pin=login]');
      var terakhir = localStorage.getItem('rm_akun') || '';
      /* daftar nama: tampil seketika dari simpanan terakhir, lalu disegarkan diam-diam */
      var isiDaftar = function (d, fokus) {
        var dipilih = pil.value || terakhir;
        pil.innerHTML = '<option value="">— Pilih nama Anda —</option>' + d.map(function (u) { return '<option value="' + esc(u.id) + '"' + (u.id === dipilih ? ' selected' : '') + '>' + esc(u.nama) + ' (' + esc(u.ket) + ')</option>'; }).join('');
        if (fokus && pil.value) U.$('input', pin).focus();
      };
      var simpanan = null; try { simpanan = JSON.parse(localStorage.getItem('rm_daftar') || 'null'); } catch (e) { }
      if (simpanan && simpanan.length) isiDaftar(simpanan, true);
      T('auth.daftar', {}, { diam: true }).then(function (d) {
        try { localStorage.setItem('rm_daftar', JSON.stringify(d)); } catch (e) { }
        if (JSON.stringify(d) !== JSON.stringify(simpanan)) isiDaftar(d, !simpanan);
      }).catch(function (er) { if (!simpanan) { pil.innerHTML = '<option value="">Gagal memuat</option>'; App.galatLogin(er.message); } });
      U.pasangPin(pin, function () { if (pil.value) $('#formLogin').requestSubmit ? $('#formLogin').requestSubmit() : App.masuk(); });
      $('#formLogin').addEventListener('submit', function (e) { e.preventDefault(); App.masuk(); });
    },
    galatLogin: function (pesan, terkunci) {
      var w = $('#galatLogin'); if (!w) return;
      w.innerHTML = '<div class="info merah">' + ikon(terkunci ? 'kunci' : 'peringatan') + '<span></span></div>';
      $('span', w).textContent = pesan;
    },
    masuk: function () {
      var id = $('#pilAkun').value, pinW = $('[data-pin=login]'), pin = U.nilaiPin(pinW), btn = $('#btnMasuk');
      if (!id) { this.galatLogin('Pilih nama pengguna terlebih dahulu.'); return; }
      if (!/^\d{6}$/.test(pin)) { this.galatLogin('PIN harus 6 angka.'); return; }
      if (btn.disabled) return;
      U.sibuk(btn, true); $('#galatLogin').innerHTML = '';
      Data.hapusSemua();
      T('auth.login', { id: id, pin: pin }, { lengkap: true, sesudah: [['auth.boot', {}], ['beranda.data', {}]] }).then(function (res) {
        localStorage.setItem('rm_akun', id);
        Sesi.simpan(res.data.token, res.data.me);
        var boot = res.sesudah && res.sesudah[0];
        if (!boot || !boot.ok) return Q('auth.boot', {}, { paksa: true }).then(function (b) { Sesi.terapkanBoot(b); });
        Sesi.terapkanBoot(boot.data);
        if (res.sesudah[1] && res.sesudah[1].ok) Data.isi('beranda.data', {}, res.sesudah[1].data);
      }).then(function () {
        Pil.ta = ''; Pil.smt = ''; Pil.pastikan();
        if (!location.hash || location.hash === '#/' ) location.hash = '#/beranda';
        App.tampilApp();
      }).catch(function (er) {
        U.sibuk(btn, false);
        App.galatLogin(er.message, er.code === 'LOCKED');
        if (er.code === 'LOCKED') { btn.disabled = true; setTimeout(function () { btn.disabled = false; }, 60000); }
        U.kosongkanPin(pinW);
      });
    },

    tampilApp: function () {
      var b = Sesi.boot, me = b.me, admin = me.peran === 'ADMIN';
      var item = function (m) { return '<a href="#/' + m[0] + '" data-hal="' + m[0] + '">' + ikon(m[2]) + '<span>' + m[1] + '</span></a>'; };
      var kelasku = this.kelasTersedia(b.ta).map(function (k) { return k.nama; });
      this.layar('<div class="bilah-muat"></div>' +
        '<aside class="sidebar" id="sidebar"><div class="merek">' + this.logoBulat() + '<div style="min-width:0"><b>Raport Madin An-Nur</b><small>' + (admin ? 'Admin' : 'Wali Kelas') + '</small></div></div>' +
        '<nav class="nav" aria-label="Menu utama">' + MENU_WALI.map(item).join('') + (admin ? '<div class="pemisah">Master Data</div>' + MENU_ADMIN.map(item).join('') : '') + '</nav>' +
        '<div class="nav-kaki"><a id="btnPasang" hidden>' + ikon('hp') + '<span>Pasang Aplikasi</span></a><a id="btnKeluar">' + ikon('keluar') + '<span>Keluar</span></a></div></aside>' +
        '<div class="utama"><header class="topbar"><button class="btn btn-ikon" id="btnLaci" aria-label="Menu" style="display:none">' + ikon('menu') + '</button><span class="logo-top">' + this.logoBulat() + '</span><h2 id="judulTop"></h2>' +
        '<div class="kanan"><button class="pil-periode" id="pilPeriode">' + ikon('kalender', 'k') + '<span id="teksPeriode"></span>' + ikon('bawah', 'k') + '</button>' +
        '<button class="btn btn-hantu btn-kecil" id="btnGantiPin">' + ikon('pin', 'k') + '<span class="panjang">Ganti PIN</span></button>' +
        '<div class="pengguna-mini"><div class="avatar">' + esc(U.inisial(me.nama)) + '</div><div><b>' + esc(me.nama) + '</b><small>' + (admin ? 'Admin' : 'Wali Kelas ' + esc(kelasku.join(', '))) + '</small></div></div></div></header>' +
        '<main class="isi" id="isi"></main></div>' +
        '<nav class="navbawah" aria-label="Menu cepat">' + (admin ? [['beranda', 'Beranda', 'beranda'], ['kelas', 'Kelas', 'kelas'], ['santri', 'Santri', 'santri'], ['cetak', 'Cetak', 'cetak']] : [['beranda', 'Beranda', 'beranda'], ['santri', 'Santri', 'santri'], ['nilai', 'Nilai', 'nilai'], ['leger', 'Leger', 'leger']]).map(function (m) { return '<a href="#/' + m[0] + '" data-hal="' + m[0] + '">' + ikon(m[2]) + m[1] + '</a>'; }).join('') + '<a id="btnLainnya">' + ikon('lainnya') + 'Lainnya</a></nav>');
      this.simpanLogo();
      this.perbaruiPeriode();
      if (matchMedia('(max-width: 900px)').matches) $('#btnLaci').style.display = '';
      $('#btnLaci').onclick = $('#btnLainnya').onclick = function () { App.bukaLaci(); };
      $('#btnKeluar').onclick = function () { App.keluar(); };
      $('#btnGantiPin').onclick = function () { App.gantiPin(); };
      $('#pilPeriode').onclick = function (e) { e.stopPropagation(); App.popPeriode(); };
      if (pasangPrompt) $('#btnPasang').hidden = false;
      $('#btnPasang').onclick = function () { if (pasangPrompt) { pasangPrompt.prompt(); pasangPrompt.userChoice.then(function () { pasangPrompt = null; $('#btnPasang').hidden = true; }); } };
      if (!location.hash || location.hash === '#/') history.replaceState(null, '', '#/beranda');
      Router.tampilkan();
      /* ambil lebih dulu saat idle: halaman yang paling sering dibuka */
      this.prefetchPeran();
    },
    /* ambil lebih dulu saat idle: menu yang paling sering dibuka peran ini (1 batch) */
    prefetchPeran: function () {
      if (!Sesi.boot) return;
      var admin = Sesi.me.peran === 'ADMIN';
      Data.prefetch((admin ? ['santri', 'kelas', 'akun', 'cetak', 'nilai', 'log'] : ['santri', 'nilai', 'cetak']).reduce(function (a, id) { var d = Halaman[id]; return d && d.muat ? a.concat(d.muat({})) : a; }, []));
    },
    perbaruiPeriode: function () {
      var t = $('#teksPeriode'); if (!t) return;
      t.innerHTML = '<span class="panjang">TP </span>' + esc(Pil.ta) + ' · <span class="panjang">Semester </span>' + Pil.smt + '<span class="panjang"> (' + (Pil.smt === '2' ? 'Genap' : 'Ganjil') + ')</span>' + (Pil.arsip() ? ' · Arsip' : '');
      $('#pilPeriode').classList.toggle('arsip', Pil.arsip());
    },
    popPeriode: function () {
      var lama = $('.popover'); if (lama) { lama.remove(); return; }
      var b = Sesi.boot, tombol = $('#pilPeriode'), r = tombol.getBoundingClientRect();
      var p = document.createElement('div'); p.className = 'popover';
      p.style.top = (r.bottom + window.scrollY + 6) + 'px'; p.style.left = Math.max(8, Math.min(window.innerWidth - 290, r.left)) + 'px';
      p.innerHTML = '<div class="isian"><label>Tahun Pelajaran</label><select class="input" id="popTA">' + b.daftarTA.map(function (t) { return '<option' + (t === Pil.ta ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></div>' +
        '<div class="isian"><label>Semester</label><div class="pilihan"><label><input type="radio" name="popSmt" value="1"' + (Pil.smt === '1' ? ' checked' : '') + '> 1 (Ganjil)</label><label><input type="radio" name="popSmt" value="2"' + (Pil.smt === '2' ? ' checked' : '') + '> 2 (Genap)</label></div></div>' +
        '<div class="redup kecil">Periode aktif: ' + esc(b.ta) + ' · Semester ' + b.smt + '. Periode lain ditandai "Arsip".</div>' +
        (Sesi.me.peran === 'ADMIN' && window.AdminTA ? '<button class="btn btn-hantu btn-kecil" id="popTambahTA" style="justify-content:flex-start">' + ikon('tambah', 'k') + 'Tambah tahun pelajaran</button>' : '') +
        '<div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btn-kecil" id="popAktif">Kembali ke aktif</button><button class="btn btn-primer btn-kecil" id="popTerap">Terapkan</button></div>';
      document.body.appendChild(p);
      var tutup = function (e) { if (!p.contains(e.target)) { p.remove(); document.removeEventListener('click', tutup); } };
      setTimeout(function () { document.addEventListener('click', tutup); }, 0);
      var terap = function (ta, smt) {
        if (!Router.bolehPergi()) return;
        Pil.ta = ta; Pil.smt = smt; Pil.kelas = ''; Pil.pastikan(); App.perbaruiPeriode(); p.remove(); document.removeEventListener('click', tutup); Router.tampilkan({ redup: true });
      };
      $('#popTerap', p).onclick = function () { terap($('#popTA', p).value, ($('input[name=popSmt]:checked', p) || {}).value || '1'); };
      $('#popAktif', p).onclick = function () { terap(b.ta, b.smt); };
      var tbh = $('#popTambahTA', p); if (tbh) tbh.onclick = function () { p.remove(); document.removeEventListener('click', tutup); window.AdminTA.tambah(); };
    },
    bukaLaci: function () {
      $('#sidebar').classList.add('buka');
      if (!$('.tirai')) { var t = document.createElement('div'); t.className = 'tirai'; t.onclick = function () { App.tutupLaci(); }; document.body.appendChild(t); }
    },
    tutupLaci: function () { var s = $('#sidebar'); if (s) s.classList.remove('buka'); var t = $('.tirai'); if (t) t.remove(); },
    keluar: function () {
      if (!Router.bolehPergi()) return;
      U.konfirmasi({ judul: 'Keluar dari aplikasi?', pesan: 'Anda perlu memasukkan PIN lagi untuk masuk.', ya: 'Keluar', ikon: 'keluar' }).then(function (ya) {
        if (!ya) return; Router.penjaga = null; Sesi.hapus(); App.tampilLogin();
      });
    },
    gantiPin: function () {
      U.modal({ judul: 'Ganti PIN', ikon: 'pin', isi: '<div class="isian"><label>PIN Lama</label>' + U.pinHtml('lama', true) + '</div><div class="isian"><label>PIN Baru</label>' + U.pinHtml('baru', true) + '</div><div class="isian"><label>Ulangi PIN Baru</label>' + U.pinHtml('ulang', true) + '</div><div id="galatPin"></div>',
        kaki: '<button class="btn" data-tutup>Batal</button><button class="btn btn-primer" id="simpanPin">Simpan</button>',
        pasang: function (m) {
          ['lama', 'baru', 'ulang'].forEach(function (n) { U.pasangPin($('[data-pin=' + n + ']', m.el)); });
          $('#simpanPin', m.el).onclick = function () {
            var lama = U.nilaiPin($('[data-pin=lama]', m.el)), baru = U.nilaiPin($('[data-pin=baru]', m.el)), ulang = U.nilaiPin($('[data-pin=ulang]', m.el)), gl = $('#galatPin', m.el);
            if (baru !== ulang) { gl.innerHTML = '<div class="info merah">' + ikon('peringatan') + '<span>PIN baru dan ulangan tidak sama.</span></div>'; return; }
            U.sibuk(this, true); var btn = this;
            T('auth.gantiPin', { lama: lama, baru: baru }).then(function (d) { API.token = d.token; Sesi.simpanToken(d.token); m.tutup(); U.toast('PIN berhasil diganti.'); })
              .catch(function (er) { U.sibuk(btn, false); gl.innerHTML = '<div class="info merah">' + ikon('peringatan') + '<span>' + esc(er.message) + '</span></div>'; });
          };
        } });
    },

    /* ---------- titik mulai */
    mulai: function () {
      var r = Router.urai();
      if (r.id === 'v') { Halaman.v.render({ el: $('#app'), arg: r.arg }); return; }
      if (!API.siap()) { this.tampilConfig(); return; }
      Pil.muat();
      if (!Sesi.muat()) { this.tampilLogin(); return; }
      var bootLama = Sesi.bootTersimpan();
      if (bootLama) {                                       // F5: gambar dari boot tersimpan, segarkan diam-diam
        Sesi.terapkanBoot(bootLama); Data.pulihkanSesi(); Pil.pastikan(); this.tampilApp();
        API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
          if (hashData(b) !== hashData(bootLama)) { Sesi.terapkanBoot(b); Pil.pastikan(); App.perbaruiPeriode(); App.segarkanLogo(); Router.segarkanDiam(); }
        }).catch(function () { });
        return;
      }
      this.tampilBoot(); API.hangatkan();
      Q('auth.boot', {}, { paksa: true }).then(function (b) { Sesi.terapkanBoot(b); Data.pulihkanSesi(); Pil.pastikan(); App.tampilApp(); })
        .catch(function (er) { if (er.code === 'AUTH_REQUIRED') return; App.tampilLogin(er.message); });
    },
    segarkanBoot: function () {
      return API.panggil('auth.boot', { _fresh: true }, { diam: true }).then(function (b) { Sesi.terapkanBoot(b); Pil.pastikan(); App.perbaruiPeriode(); App.segarkanLogo(); return b; });
    }
  };

  /* prefetch niat: kursor mendekat / jari menyentuh menu → ambil data halaman itu segera */
  var niat = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.boot) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[id];
      if (!d || !d.muat || Date.now() - (niat[id] || 0) < 30000) return;
      niat[id] = Date.now(); Data.prefetch(d.muat({}), true);
    }, { passive: true });
  });

  /* PWA */
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); pasangPrompt = e; var b = $('#btnPasang'); if (b) b.hidden = false; });
  if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });

  g.App = App; g.Router = Router; g.Halaman = Halaman; g.Pil = Pil;
  document.addEventListener('DOMContentLoaded', function () { App.mulai(); });
})(window);
