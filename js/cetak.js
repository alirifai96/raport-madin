/* =====================================================================
 * cetak.js — Pratinjau & cetak Raport (Laporan Hasil Belajar), Biodata
 * (Keterangan Tentang Diri Santri), Leger kelas; QR verifikasi keaslian;
 * halaman verifikasi publik (#/v/KODE).
 * Kertas selalu hitam-putih formal, tata letak mengikuti raport asli.
 * ===================================================================== */
(function () {
  'use strict';
  var $ = U.$, $$ = U.$$, esc = U.esc, ikon = U.ikon;
  var HST = window.HST = window.HST || {};

  function dash(v) { v = v == null ? '' : String(v).trim(); return v === '' ? '-' : esc(v); }
  function judulKapital(s) { return String(s || '').toLowerCase().replace(/(^|[\s\-'’(])\S/g, function (m) { return m.toUpperCase(); }).replace(/\bAn-nur\b/, 'An-Nur'); }
  function urlVerif(kode) { return location.href.split('#')[0] + '#/v/' + kode; }
  function qrSvg(teks) { try { var q = qrcode(0, 'M'); q.addData(teks); q.make(); return q.createSvgTag({ cellSize: 2, margin: 0, scalable: true }); } catch (e) { return ''; } }
  function logoKop(set) {
    var id = set.logo_id;
    if (id) return '<img class="logo" src="https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w400" alt="" referrerpolicy="no-referrer">';
    return '<div class="logo-ganti"><svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="#000" stroke-width="1.2"><path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/></svg></div>';
  }
  function kop(set) {
    return '<div class="kop serif">' + logoKop(set) + '<div class="teks"><div class="y">' + esc(set.nama_yayasan) + '</div><div class="m">' + esc(set.nama_madrasah) + '</div><div class="s">STATUS : ' + esc(set.status_madrasah) + '</div><div class="a">' + esc(set.alamat) + '</div></div><div></div></div>';
  }
  function tglRaport(set) { return U.tanggal(set.tanggal_raport || U.hariIni()); }

  /* ------------------------------------------------------------------ RAPORT */
  function raportHtml(d, s, kertas) {
    var set = d.pengaturan, r = d.rapor[s.nis] || { nilai: {} }, rk = d.rekap[s.nis] || {}, n = r.nilai || {}, items = d.items, genap = d.smt === '2';
    var grup = []; items.forEach(function (it) { var g = grup[grup.length - 1]; if (!g || g.k !== it.k) grup.push(g = { k: it.k, latin: it.kat_latin, arab: it.kat_arab, it: [] }); g.it.push(it); });
    var baris = items.length + grup.length * 2, anggaran = (kertas === 'F4' ? 136 : 103) - (genap ? 12 : 0);
    var rh = Math.max(4.1, Math.min(5.9, anggaran / Math.max(1, baris))), fs = rh >= 5.5 ? 10.5 : rh >= 4.8 ? 9.5 : 8.5;
    var tb = '';
    grup.forEach(function (g) {
      tb += '<tr><td class="t b">' + esc(g.k) + '</td><td class="b">' + esc(g.latin) + '</td><td></td><td></td><td class="jarak"></td><td></td><td></td><td colspan="2" class="ar b r">' + esc(g.arab) + '</td></tr>';
      g.it.forEach(function (it, i) {
        var v = n[it.key], ada = v !== undefined && v !== '' && v !== null;
        tb += '<tr><td class="t">' + (i + 1) + '</td><td>' + esc(it.latin) + '</td><td class="t b">' + (ada ? v : '') + '</td><td class="huruf">' + (ada ? U.terbilang(v) : '') + '</td><td class="jarak"></td>' +
          '<td class="ar kecil r">' + (ada ? U.lafazArab(v) : '') + '</td><td class="ar t">' + (ada ? U.angkaArab(v) : '') + '</td><td class="ar r">' + esc(it.arab) + '</td><td class="ar t">' + U.angkaArab(i + 1) + '</td></tr>';
      });
      tb += '<tr><td></td><td></td><td></td><td></td><td class="jarak"></td><td></td><td></td><td></td><td></td></tr>';
    });
    var rank = rk.ranking === '' || rk.ranking == null ? '' : rk.ranking;
    var abs = function (lbl, v, ar) { var x = String(v || '').trim(), nol = x === '' || x === '0'; return '<tr><td style="width:22%">' + lbl + '</td><td class="t" style="width:6%">:</td><td class="t" style="width:20%">' + (nol ? '-' : esc(x)) + '</td><td class="ar t" style="width:20%">' + U.angkaArab(nol ? 0 : x) + '</td><td class="t" style="width:6%">:</td><td class="ar r">' + ar + '</td></tr>'; };
    var kep = function (no, lbl, v) { v = String(v || ''); return '<tr><td class="t" style="width:9%">' + no + '</td><td>' + lbl + '</td><td class="t" style="width:12%">' + (v || '-') + '</td><td style="width:38%">' + (v ? U.predikat[v] || '' : '') + '</td></tr>'; };
    var wali = r.nama_wali_cetak || d.kelas.wali_nama || '';
    var ketNaik = '';
    if (genap) {
      var kp = r.keputusan, tuj = r.kelas_tujuan || (kp === 'TINGGAL' ? d.kelas.nama : '');
      var lat = kp === 'NAIK' ? esc(set.teks_naik).toUpperCase() + ' ' + esc(tuj).toUpperCase() : kp === 'TINGGAL' ? esc(set.teks_tinggal).toUpperCase() + ' ' + esc(tuj).toUpperCase() : kp === 'LULUS' ? esc(set.teks_lulus).toUpperCase() : '……………………………………';
      var bt = '<bdi dir="ltr">' + esc(tuj) + '</bdi>', ar = kp === 'NAIK' ? esc(set.teks_naik_ar) + ' ' + bt : kp === 'TINGGAL' ? esc(set.teks_tinggal_ar) + ' ' + bt : kp === 'LULUS' ? esc(set.teks_lulus_ar) : '';
      ketNaik = '<div class="ket-naik"><div><b>Keterangan:</b> Berdasarkan hasil belajar, santri ini dinyatakan <b style="text-decoration:underline">' + lat + '</b></div>' + (ar ? '<div class="ar">بناءً على نتائج التعلم، تقرّر أن هذا الطالب/ة ' + ar + '</div>' : '') + '</div>';
    }
    var qr = '';
    if (d.terkunci && r.kode_verif && set.tampilkan_qr !== 'tidak') qr = '<div class="qr-raport">' + qrSvg(urlVerif(r.kode_verif)) + '<div>Pindai untuk memeriksa<br>keaslian raport<br><b style="letter-spacing:.06em">' + esc(r.kode_verif) + '</b></div></div>';
    return '<div class="kertas' + (kertas === 'F4' ? ' f4' : '') + '" style="--rh:' + rh.toFixed(2) + 'mm;--fs:' + fs + 'pt">' + kop(set) +
      '<div class="judul-raport serif">LAPORAN HASIL BELAJAR</div>' +
      '<div class="identitas"><div><span>Nama Santri</span><span>:</span><b>' + esc(s.nama) + '</b></div><div><span>Kelas</span><span>:</span><span>' + esc(d.kelas.nama) + '</span></div>' +
      '<div><span>Nomor Induk</span><span>:</span><span>' + esc(s.nis) + '</span></div><div><span>Tahun Pelajaran</span><span>:</span><span>' + esc(d.kelas.ta) + '</span></div></div>' +
      '<table class="tnilai"><colgroup><col style="width:5.5%"><col style="width:19%"><col style="width:7%"><col style="width:19.5%"><col style="width:1.2%"><col style="width:16%"><col style="width:6.8%"><col style="width:19.5%"><col style="width:5.5%"></colgroup>' +
      '<thead><tr><th rowspan="2">No</th><th rowspan="2">Mata Pelajaran</th><th colspan="2">Hasil Tes</th><th class="jarak" rowspan="2"></th><th colspan="2" class="ar">' + esc(genap ? set.judul_smt2 : set.judul_smt1) + '</th><th rowspan="2" class="ar">الفنون</th><th rowspan="2" class="ar">الرقم</th></tr>' +
      '<tr><th>Angka</th><th>Huruf</th><th class="ar">اللفظ</th><th class="ar">الرقم</th></tr></thead><tbody>' + tb +
      '<tr class="total"><td colspan="2">JUMLAH</td><td class="t">' + (rk.jumlah || 0) + '</td><td></td><td class="jarak"></td><td></td><td class="ar t">' + U.angkaArab(rk.jumlah || 0) + '</td><td colspan="2" class="ar r">الجملة</td></tr>' +
      '<tr class="total"><td colspan="2">RANGKING</td><td class="t">' + (rank === '' ? '-' : rank) + '</td><td class="huruf">' + (rank === '' ? '' : U.terbilang(rank)) + '</td><td class="jarak"></td><td class="ar r">' + (rank === '' ? '' : U.lafazArab(rank)) + '</td><td class="ar t">' + (rank === '' ? '' : U.angkaArab(rank)) + '</td><td colspan="2" class="ar r">الفائز/ة</td></tr></tbody></table>' +
      '<div class="bawah-raport"><table class="tkecil"><tr><th colspan="4">KEPRIBADIAN</th></tr>' + kep(1, 'Sikap', r.sikap) + kep(2, 'Kerajinan', r.kerajinan) + kep(3, 'Kerapian', r.kerapian) + '</table>' +
      '<table class="tkecil"><tr><th colspan="3" style="text-align:left">Absensi</th><th colspan="3" class="ar" style="text-align:right">كشف الغياب</th></tr>' + abs('Sakit', r.sakit, 'مرض') + abs('Izin', r.izin, 'إذن') + abs('Alpa', r.alpa, 'غائب') + '</table></div>' +
      '<div class="catatan-raport"><b>Catatan Wali Kelas</b>' + dash(r.catatan) + '</div>' + ketNaik +
      '<div class="ttd"><div><span>&nbsp;</span><span>&nbsp;</span><span>Orang Tua/Wali</span><span class="ruang"></span><span>______________________</span></div>' +
      '<div style="align-items:center"><span>&nbsp;</span><span>&nbsp;</span><span>Wali Kelas</span><span class="ruang"></span><span class="nama">' + (wali ? esc(wali) : '______________________') + '</span></div>' +
      '<div style="padding-left:6mm"><span>Dikeluarkan di :</span><span>' + esc(set.tempat_raport) + ', ' + esc(tglRaport(set)) + '</span><span>Kepala Madrasah</span><span class="ruang"></span><span class="nama">' + esc(set.kepala_madrasah) + '</span></div></div>' + qr + '</div>';
  }

  /* ------------------------------------------------------------------ BIODATA */
  function biodataHtml(d, s, kertas) {
    var set = d.pengaturan, ttl = [s.tempat_lahir, U.tanggal(s.tanggal_lahir)].filter(Boolean).join(', ');
    var row = function (no, lbl, v, sub) { return '<tr><td class="no">' + (no || '') + '</td><td class="lbl' + (sub ? ' sub' : '') + '">' + lbl + '</td><td class="tk">' + (v === null ? '' : ':') + '</td><td>' + (v === null ? '' : v) + '</td></tr>'; };
    return '<div class="kertas biodata' + (kertas === 'F4' ? ' f4' : '') + '" style="padding:18mm 20mm">' +
      '<h2 class="serif">KETERANGAN TENTANG DIRI SANTRI</h2><table class="tbio serif">' +
      row(1, 'Nama Santri', '<b>' + esc(s.nama) + '</b>') + row(2, 'Nomor Induk Santri', dash(s.nis)) + row(3, 'Jenis Kelamin', dash(s.jenis_kelamin)) + row(4, 'Tempat &amp; Tanggal Lahir', dash(ttl)) +
      row(5, 'Agama', dash(s.agama)) + row(6, 'Anak Ke-', dash(s.anak_ke)) + row(7, 'Status dalam Keluarga', dash(s.status_keluarga)) + row(8, 'Alamat Santri', dash(s.alamat_santri)) +
      '<tr><td colspan="4" style="height:4mm"></td></tr>' +
      row(9, 'Diterima', null) + row('', 'a&nbsp;&nbsp;&nbsp;Di Kelas', dash(s.diterima_kelas), 1) + row('', 'b&nbsp;&nbsp;&nbsp;Pada Tanggal', dash(U.tanggal(s.diterima_tanggal)), 1) +
      row(10, 'Madrasah/Sekolah Asal', null) + row('', 'a&nbsp;&nbsp;&nbsp;Nama Madrasah/Sekolah', dash(s.asal_nama), 1) + row('', 'b&nbsp;&nbsp;&nbsp;Alamat', dash(s.asal_alamat), 1) +
      row(11, 'Nama Orang Tua', null) + row('', 'a&nbsp;&nbsp;&nbsp;Ayah', dash(s.nama_ayah), 1) + row('', 'b&nbsp;&nbsp;&nbsp;Ibu', dash(s.nama_ibu), 1) + row('', 'Alamat Orang Tua', dash(s.alamat_ortu), 1) + row('', 'No. Handphone', dash(s.hp_ortu), 1) +
      row(12, 'Pekerjaan Orang Tua', null) + row('', 'a&nbsp;&nbsp;&nbsp;Ayah', dash(s.pekerjaan_ayah), 1) + row('', 'b&nbsp;&nbsp;&nbsp;Ibu', dash(s.pekerjaan_ibu), 1) +
      '</table><div class="bio-kaki"><div class="foto">Foto 3×4</div><div class="ttd-bio serif"><div>' + esc(set.tempat_raport) + ', ' + esc(tglRaport(set)) + '</div><div>Kepala ' + esc(judulKapital(set.nama_madrasah)) + '</div><div style="height:22mm"></div><div style="font-weight:700;text-decoration:underline">' + esc(set.kepala_madrasah) + '</div></div></div></div>';
  }

  /* ------------------------------------------------------------------ LEGER (lanskap) */
  function legerHtml(d) {
    var set = Sesi.boot.pengaturan, items = d.items, rk = d.rekap;
    var list = d.santri.slice().sort(function (a, b) { return rk[a.nis].ranking - rk[b.nis].ranking || a.nama.localeCompare(b.nama); });
    var grup = []; items.forEach(function (it) { var g = grup[grup.length - 1]; if (!g || g.k !== it.k) grup.push(g = { k: it.k, latin: it.kat_latin, n: 0 }); g.n++; });
    var per = 22, hal = [];
    for (var i = 0; i < Math.max(1, list.length); i += per) hal.push(list.slice(i, i + per));
    return hal.map(function (bag, hi) {
      return '<div class="kertas lanskap" style="padding:10mm 12mm">' + (hi === 0 ? '<div style="text-align:center" class="serif"><div style="font-weight:700;font-size:12pt">' + esc(set.nama_madrasah) + '</div><div style="font-weight:700;font-size:14pt;margin:1mm 0">LEGER NILAI ' + esc(d.kelas.nama.toUpperCase()) + '</div><div style="font-size:10pt">Semester ' + d.smt + ' · Tahun Pelajaran ' + esc(d.kelas.ta) + ' · Wali Kelas: ' + esc(d.kelas.wali_nama) + '</div></div><div style="height:4mm"></div>' : '') +
        '<table class="tleger"><thead><tr><th rowspan="2">Rank</th><th rowspan="2">NIS</th><th rowspan="2">Nama Santri</th>' + grup.map(function (g) { return '<th colspan="' + g.n + '">' + esc(g.k + ' · ' + g.latin) + '</th>'; }).join('') + '<th rowspan="2">Jumlah</th><th rowspan="2">Rata²</th><th rowspan="2">S</th><th rowspan="2">I</th><th rowspan="2">A</th></tr><tr>' +
        items.map(function (it) { return '<th style="font-weight:600;font-size:7.5pt">' + esc(it.latin) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        bag.map(function (s) { var r = d.rapor[s.nis] || {}, n = r.nilai || {}; return '<tr><td>' + rk[s.nis].ranking + '</td><td>' + esc(s.nis) + '</td><td class="n">' + esc(s.nama) + '</td>' + items.map(function (it) { var v = n[it.key]; return '<td>' + (v === undefined ? '' : v) + '</td>'; }).join('') + '<td><b>' + rk[s.nis].jumlah + '</b></td><td>' + String(rk[s.nis].rata).replace('.', ',') + '</td><td>' + (r.sakit || '-') + '</td><td>' + (r.izin || '-') + '</td><td>' + (r.alpa || '-') + '</td></tr>'; }).join('') +
        '</tbody></table>' + (hi === hal.length - 1 ? '<div style="display:grid;grid-template-columns:1fr 1fr;margin-top:8mm;text-align:center;font-size:10pt" class="serif"><div>Wali Kelas<div style="height:16mm"></div><b><u>' + esc(d.kelas.wali_nama) + '</u></b></div><div>' + esc(set.tempat_raport) + ', ' + esc(tglRaport(set)) + '<br>Kepala Madrasah<div style="height:11mm"></div><b><u>' + esc(set.kepala_madrasah) + '</u></b></div></div>' : '') + '</div>';
    }).join('');
  }

  /* ------------------------------------------------------------------ mencetak */
  function cetak(html, ukuran) {
    var area = $('#areaCetak'); if (!area) { area = document.createElement('div'); area.id = 'areaCetak'; document.body.appendChild(area); }
    var gaya = $('#gayaKertas'); if (!gaya) { gaya = document.createElement('style'); gaya.id = 'gayaKertas'; document.head.appendChild(gaya); }
    gaya.textContent = '@page { size: ' + ukuran + '; margin: 0 }';
    area.innerHTML = html;
    var gambar = $$('img', area).map(function (im) { return im.complete ? Promise.resolve() : new Promise(function (ok) { im.onload = im.onerror = ok; setTimeout(ok, 4000); }); });
    U.toast('Menyiapkan dokumen… Pilih "Simpan sebagai PDF" untuk menyimpan.', 'info');
    Promise.all(gambar.concat([document.fonts ? document.fonts.ready : Promise.resolve()])).then(function () {
      setTimeout(function () { window.print(); }, 60);
    });
    window.addEventListener('afterprint', function bersih() { area.innerHTML = ''; window.removeEventListener('afterprint', bersih); });
  }

  window.Cetak = {
    raportHtml: raportHtml, biodataHtml: biodataHtml,
    leger: function (d) { cetak(legerHtml(d), 'A4 landscape'); }
  };

  /* ------------------------------------------------------------------ HALAMAN CETAK */
  Router.daftar('cetak', {
    judul: 'Cetak Raport & Biodata', kerangka: 'tabel',
    muat: function () { return Pil.kelas ? [['cetak.data', { kelas: Pil.kelas, smt: Pil.smt }]] : []; },
    render: function (ctx) {
      var h = HST.cetak = HST.cetak || { mode: 'kelas', raport: true, biodata: false, nis: '', hal: 0, kertas: '' };
      if (ctx.q.kelas) Pil.kelas = ctx.q.kelas;
      if (ctx.q.nis) { h.mode = 'satu'; h.nis = ctx.q.nis; h.hal = 0; }
      if (ctx.q.jenis === 'biodata') { h.raport = false; h.biodata = true; } else if (ctx.q.nis) { h.raport = true; }
      if (ctx.q.nis || ctx.q.kelas || ctx.q.jenis) history.replaceState(null, '', '#/cetak');
      Pil.pastikan();
      if (!Pil.kelas) { ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Cetak</h1></div></div>' + UI.kosong('kelas', 'Belum ada kelas', 'Tidak ada kelas pada TP ' + esc(Pil.ta) + '.'); return; }
      var kunciData = { kelas: Pil.kelas, smt: Pil.smt };
      return Q('cetak.data', kunciData).then(function (d) {
        if (h.mode === 'satu' && h.nis && !d.santri.some(function (s) { return s.nis === h.nis; }))
          return Q('cetak.data', { kelas: Pil.kelas, smt: Pil.smt, nis: h.nis }).then(function (d1) { return { utama: d, satu: d1 }; }, function () { return { utama: d }; });
        return { utama: d };
      }).then(function (pak) {
        if (ctx.basi()) return;
        var d = pak.utama, set = d.pengaturan, kertas = h.kertas || set.kertas || 'A4';
        var sumber = pak.satu || d;
        if (h.mode === 'satu' && !sumber.santri.some(function (s) { return s.nis === h.nis; })) h.nis = d.santri.length ? d.santri[0].nis : '';
        var daftar = h.mode === 'satu' ? sumber.santri.filter(function (s) { return s.nis === h.nis; }) : d.santri;
        var belum = d.santri.filter(function (s) { return !d.rekap[s.nis].lengkap; }).length;
        var tanpaKep = d.smt === '2' ? d.santri.filter(function (s) { return !(d.rapor[s.nis] || {}).keputusan; }).length : 0;
        var halaman = [];
        daftar.forEach(function (s) {
          if (h.biodata) halaman.push(function () { return biodataHtml(sumber, s, kertas); });
          if (h.raport) halaman.push(function () { return raportHtml(sumber, s, kertas); });
        });
        h.hal = Math.min(h.hal, Math.max(0, halaman.length - 1));
        var opsiSantri = (pak.satu ? pak.satu.santri.filter(function (s) { return !d.santri.some(function (x) { return x.nis === s.nis; }); }) : []).concat(d.santri);
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Cetak Raport & Biodata</h1><p>' + esc(d.kelas.nama) + ' · Semester ' + d.smt + ' · ' + esc(d.kelas.ta) + ' · ' + UI.lencanaKunci(d.terkunci) + '</p></div></div>' +
          '<div class="cetak-tata"><div class="panel-cetak"><div class="kartu kartu-isi" style="display:flex;flex-direction:column;gap:14px">' +
          '<div class="isian"><label>Kelas</label>' + App.pilihKelasHtml('pilKelas') + '</div>' +
          '<div class="isian"><label>Semester</label><select class="input" id="pilSmt"><option value="1"' + (Pil.smt === '1' ? ' selected' : '') + '>1 (Ganjil)</option><option value="2"' + (Pil.smt === '2' ? ' selected' : '') + '>2 (Genap)</option></select></div>' +
          '<div class="isian"><label>Mode cetak</label><div class="pilihan"><label><input type="radio" name="mode" value="satu"' + (h.mode === 'satu' ? ' checked' : '') + '> Satu santri</label><label><input type="radio" name="mode" value="kelas"' + (h.mode === 'kelas' ? ' checked' : '') + '> Satu kelas</label></div></div>' +
          (h.mode === 'satu' ? '<div class="isian"><label>Pilih santri</label><select class="input" id="pilSantri">' + opsiSantri.map(function (s) { return '<option value="' + esc(s.nis) + '"' + (s.nis === h.nis ? ' selected' : '') + '>' + esc(s.nama) + ' (' + esc(s.nis) + ')</option>'; }).join('') + '</select></div>' : '') +
          '<div class="isian"><label>Dokumen</label><div class="pilihan"><label><input type="checkbox" id="cekRaport"' + (h.raport ? ' checked' : '') + '> Raport</label><label><input type="checkbox" id="cekBio"' + (h.biodata ? ' checked' : '') + '> Biodata</label></div></div>' +
          '<div class="isian"><label>Ukuran kertas</label><div class="pilihan"><label><input type="radio" name="kertas" value="A4"' + (kertas === 'A4' ? ' checked' : '') + '> A4</label><label><input type="radio" name="kertas" value="F4"' + (kertas === 'F4' ? ' checked' : '') + '> F4 / Folio</label></div></div>' +
          (belum && h.raport ? '<div class="info kuning">' + ikon('peringatan') + '<span>' + belum + ' santri nilainya belum lengkap.</span></div>' : '') +
          (tanpaKep && h.raport ? '<div class="info merah">' + ikon('peringatan') + '<span>' + tanpaKep + ' santri belum ada keputusan kenaikan. Raport genap belum final.</span></div>' : '') +
          (!d.terkunci && h.raport ? '<div class="info">' + ikon('info') + '<span>Nilai belum dikunci: raport dicetak sebagai <b>draf</b> tanpa QR verifikasi. Admin mengunci nilai agar raport final.</span></div>' : '') +
          '<button class="btn btn-primer btn-lebar" id="btnCetak"' + (halaman.length ? '' : ' disabled') + '>' + ikon('cetak') + 'Cetak / Simpan PDF</button><p class="redup kecil" style="margin:-6px 0 0;text-align:center">' + halaman.length + ' halaman · pilih "Simpan sebagai PDF" di dialog cetak</p>' +
          '</div></div><div><div class="kanvas" id="kanvas">' + (halaman.length ? '<div class="bingkai" id="bingkai"></div>' : UI.kosong('cetak', 'Tidak ada yang dicetak', d.santri.length ? 'Centang Raport atau Biodata.' : 'Belum ada santri aktif di kelas ini.')) + '</div>' +
          (halaman.length > 1 ? '<div class="nav-hal" style="justify-content:center;margin-top:10px"><button class="btn btn-kecil" id="halSblm">' + ikon('kiri', 'k') + '</button><span class="ttb" id="teksHal"></span><button class="btn btn-kecil" id="halBrkt">' + ikon('kanan', 'k') + '</button></div>' : '') + '</div></div>';
        var skala = function () { var k = $('#kanvas', ctx.el), b = $('#bingkai', ctx.el); if (!k || !b || !b.firstChild) return; var w = b.firstChild.offsetWidth, s = Math.min(1, (k.clientWidth - 24) / w); b.style.transform = 'scale(' + s + ')'; b.style.height = (b.firstChild.offsetHeight * s) + 'px'; b.style.width = w + 'px'; b.style.marginBottom = '0'; };
        var tampil = function () { var b = $('#bingkai', ctx.el); if (!b) return; b.innerHTML = halaman[h.hal](); var t = $('#teksHal', ctx.el); if (t) t.textContent = 'Halaman ' + (h.hal + 1) + ' dari ' + halaman.length; skala(); };
        ctx.nanti(function () { tampil(); });
        window.onresize = U.debounce(skala, 100);
        App.pasangPilihKelas(ctx, 'pilKelas');
        ctx.on('change', '#pilSmt', function (e, t) { Pil.smt = t.value; Pil.simpan(); App.perbaruiPeriode(); Router.tampilkan({ redup: true }); });
        ctx.on('change', 'input[name=mode]', function (e, t) { h.mode = t.value; h.hal = 0; if (h.mode === 'satu' && !h.nis && d.santri[0]) h.nis = d.santri[0].nis; Router.tampilkan({ diam: true }); });
        ctx.on('change', '#pilSantri', function (e, t) { h.nis = t.value; h.hal = 0; Router.tampilkan({ diam: true }); });
        ctx.on('change', '#cekRaport', function (e, t) { h.raport = t.checked; h.hal = 0; Router.tampilkan({ diam: true }); });
        ctx.on('change', '#cekBio', function (e, t) { h.biodata = t.checked; h.hal = 0; Router.tampilkan({ diam: true }); });
        ctx.on('change', 'input[name=kertas]', function (e, t) { h.kertas = t.value; Router.tampilkan({ diam: true }); });
        ctx.on('click', '#halSblm', function () { if (h.hal > 0) { h.hal--; tampil(); } });
        ctx.on('click', '#halBrkt', function () { if (h.hal < halaman.length - 1) { h.hal++; tampil(); } });
        ctx.on('click', '#btnCetak', function () {
          if (tanpaKep && h.raport && !confirm(tanpaKep + ' santri belum ada keputusan kenaikan. Tetap cetak sebagai draf?')) return;
          cetak(halaman.map(function (f) { return f(); }).join(''), (kertas === 'F4' ? '215mm 330mm' : 'A4') + ' portrait');
        });
      });
    }
  });

  /* ------------------------------------------------------------------ VERIFIKASI PUBLIK */
  Router.daftar('v', {
    judul: 'Verifikasi Raport',
    render: function (ctx) {
      var kode = String((ctx.arg || [])[0] || '').toUpperCase();
      document.title = 'Verifikasi Raport · Madin An-Nur';
      ctx.el.innerHTML = '<div class="layar-verif"><div class="kartu-verif" id="kv"><div class="logo-bulat" style="margin:0 auto;width:56px;height:56px">' + ikon('perisai', 'b') + '</div><h2>Memeriksa raport…</h2><div class="kerangka" style="height:120px"></div></div></div>';
      if (!API.siap()) { $('#kv').innerHTML = '<h2>Aplikasi belum dikonfigurasi</h2>'; return; }
      T('verif.cek', { kode: kode }, { diam: true }).then(function (v) {
        var kv = $('#kv');
        if (!v.valid) { kv.innerHTML = '<div class="ikon-bulat merah" style="margin:0 auto;width:56px;height:56px">' + ikon('peringatan', 'b') + '</div><h2>Raport tidak terdaftar</h2><p class="redup" style="margin:0">Kode <b>' + esc(kode || '-') + '</b> tidak ditemukan. Raport ini mungkin bukan terbitan resmi atau kodenya salah ketik.</p>'; return; }
        kv.innerHTML = '<div class="ikon-bulat" style="margin:0 auto;width:56px;height:56px;background:var(--hijau-tipis);color:#166534">' + ikon('sukses', 'b') + '</div>' +
          '<h2>' + (v.terkunci ? 'Raport resmi & terdaftar' : 'Raport terdaftar · sedang direvisi') + '</h2><p class="redup" style="margin:0">' + esc(v.madrasah) + '</p>' +
          (v.terkunci ? '' : '<div class="info kuning">' + ikon('peringatan') + '<span>Nilai kelas ini sedang dibuka kembali oleh Admin. Data di bawah bisa berubah.</span></div>') +
          '<dl><dt>Nama</dt><dd>' + esc(v.nama) + '</dd><dt>NIS</dt><dd>' + esc(v.nis) + '</dd><dt>Kelas</dt><dd>' + esc(v.kelas) + '</dd><dt>Periode</dt><dd>Semester ' + esc(v.smt) + ' · ' + esc(v.ta) + '</dd><dt>Jumlah nilai</dt><dd>' + esc(v.jumlah) + '</dd><dt>Ranking</dt><dd>' + esc(v.ranking) + '</dd><dt>Wali kelas</dt><dd>' + esc(v.wali) + '</dd><dt>Kepala madrasah</dt><dd>' + esc(v.kepala) + '</dd><dt>Kode</dt><dd class="ttb">' + esc(kode) + '</dd></dl>' +
          '<p class="redup kecil" style="margin:0">Cocokkan data di atas dengan raport kertas. Bila berbeda, raport kertas tersebut tidak sah.</p>';
      }).catch(function (er) { $('#kv').innerHTML = '<h2>Gagal memeriksa</h2><p class="redup">' + esc(er.message) + '</p>'; });
    }
  });
})();
